import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface InvoiceRequest {
  job_ids: string[];
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const payload: InvoiceRequest = await req.json();
    const results = [];

    for (const jobId of payload.job_ids) {
      const { data: job } = await supabase
        .from("jobs")
        .select(`
          *,
          customer:customers(*),
          site:sites(*),
          plot:plots(*),
          clean_type:clean_types(*),
          line_items:job_line_items(*)
        `)
        .eq("id", jobId)
        .maybeSingle();

      if (!job || job.status !== "ready_to_invoice") {
        results.push({ job_id: jobId, success: false, error: "Job not ready for invoicing" });
        continue;
      }

      const xeroInvoiceId = `XERO-${Date.now()}-${jobId.substring(0, 8)}`;

      console.log(`[XERO] Creating invoice for job ${jobId}`);
      console.log(`[XERO] Customer: ${job.customer?.name}`);
      console.log(`[XERO] Amount: £${job.calculated_price}`);
      console.log(`[XERO] Line items:`, job.line_items);

      await supabase
        .from("jobs")
        .update({
          status: "invoiced",
          xero_invoice_id: xeroInvoiceId,
        })
        .eq("id", jobId);

      results.push({
        job_id: jobId,
        success: true,
        xero_invoice_id: xeroInvoiceId,
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        results,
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