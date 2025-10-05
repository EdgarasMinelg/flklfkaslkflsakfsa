import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface PriceCalculationRequest {
  job_id?: string;
  customer_id: string;
  clean_type_id: string;
  job_date: string;
  plot_id?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const payload: PriceCalculationRequest = await req.json();

    const { customer_id, clean_type_id, job_date } = payload;

    const effectiveDate = new Date(job_date);
    const { data: priceVersion } = await supabase
      .from("price_matrix_versions")
      .select("*")
      .lte("effective_from", effectiveDate.toISOString())
      .or(`effective_to.is.null,effective_to.gte.${effectiveDate.toISOString()}`)
      .order("effective_from", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!priceVersion) {
      return new Response(
        JSON.stringify({ error: "No active price matrix found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: matrixItem } = await supabase
      .from("price_matrix_items")
      .select("*")
      .eq("version_id", priceVersion.id)
      .eq("clean_type_id", clean_type_id)
      .maybeSingle();

    if (!matrixItem) {
      return new Response(
        JSON.stringify({ error: "No price found for clean type" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let finalPrice = matrixItem.base_price;
    let source = "matrix";

    const { data: override } = await supabase
      .from("customer_matrix_overrides")
      .select("*")
      .eq("customer_id", customer_id)
      .eq("version_id", priceVersion.id)
      .maybeSingle();

    if (override && override.override_rules) {
      const rules = override.override_rules as any;
      if (rules[clean_type_id]) {
        finalPrice = rules[clean_type_id];
        source = "override";
      }
    }

    const lineItems = [{
      description: `${matrixItem.unit} - ${clean_type_id}`,
      qty: 1,
      unit_price: finalPrice,
      total: finalPrice,
      source,
    }];

    if (payload.job_id) {
      await supabase.from("job_line_items").delete().eq("job_id", payload.job_id);
      
      for (const item of lineItems) {
        await supabase.from("job_line_items").insert({
          job_id: payload.job_id,
          ...item,
        });
      }

      await supabase
        .from("jobs")
        .update({
          calculated_price: finalPrice,
          pricing_version_id: priceVersion.id,
        })
        .eq("id", payload.job_id);
    }

    return new Response(
      JSON.stringify({
        pricing_version_id: priceVersion.id,
        calculated_price: finalPrice,
        line_items: lineItems,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});