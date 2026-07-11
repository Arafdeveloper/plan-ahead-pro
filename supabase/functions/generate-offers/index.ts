import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!LOVABLE_API_KEY) throw new Error("Missing LOVABLE_API_KEY");
    const { product, audience, price, benefit, language = "en" } = await req.json();
    const langNote = language === "bn"
      ? "IMPORTANT: All string values (headline, structure, hook, cta, bestFor) MUST be in natural Bengali (Bangla script). Keep enums (type, conversionPotential) in English."
      : "Write all string values in clear English.";

    const system = `You are a world-class direct response copywriter (Hormozi + Cialdini). Return STRICT JSON only. ${langNote}`;
    const prompt = `Create 5 irresistible offer structures.
Product: ${product}
Audience: ${audience}
Price: ${price}
Main benefit: ${benefit}

Return JSON:
{
  "offers": [
    {
      "type": "Risk Reversal | Bonus Stack | Scarcity | Social Proof | Value Bundle",
      "headline": "string",
      "structure": "string",
      "hook": "string",
      "cta": "string",
      "bestFor": "string",
      "conversionPotential": "High" | "Medium" | "Low"
    }
  ]
}`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Lovable-API-Key": LOVABLE_API_KEY },
      body: JSON.stringify({
        model: "openai/gpt-5.5",
        messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
        response_format: { type: "json_object" },
      }),
    });

    if (!res.ok) {
      const t = await res.text();
      return new Response(JSON.stringify({ error: "AI gateway failed", status: res.status, details: t }), {
        status: res.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const j = await res.json();
    const parsed = JSON.parse(j.choices?.[0]?.message?.content ?? "{}");
    return Response.json(parsed, { headers: corsHeaders });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
