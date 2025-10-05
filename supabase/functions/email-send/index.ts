import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface EmailRequest {
  to: string;
  template_key: string;
  variables: Record<string, string>;
  attachments?: Array<{ name: string; url: string }>;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const payload: EmailRequest = await req.json();

    const { data: template } = await supabase
      .from("standard_emails")
      .select("*")
      .eq("key", payload.template_key)
      .maybeSingle();

    if (!template) {
      return new Response(
        JSON.stringify({ error: "Email template not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let subject = template.subject;
    let body = template.body;

    for (const [key, value] of Object.entries(payload.variables)) {
      const regex = new RegExp(`{{${key}}}`, "g");
      subject = subject.replace(regex, value);
      body = body.replace(regex, value);
    }

    console.log(`[EMAIL] To: ${payload.to}`);
    console.log(`[EMAIL] Subject: ${subject}`);
    console.log(`[EMAIL] Body: ${body}`);
    if (payload.attachments) {
      console.log(`[EMAIL] Attachments: ${payload.attachments.length}`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Email sent successfully (mock)",
        to: payload.to,
        subject,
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