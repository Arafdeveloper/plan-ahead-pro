import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!LOVABLE_API_KEY) throw new Error("Missing LOVABLE_API_KEY");
    const { platform, contentType, topic, tone, audience } = await req.json();

    const system = `You are an expert ad copywriter. Return STRICT JSON only.`;
    const prompt = `Write ${contentType} ad copy for ${platform}.
Product/Topic: ${topic}
Tone: ${tone}
Audience: ${audience ?? "general"}

Return JSON:
{
  "primaryText": "string",
  "headline": "string",
  "description": "string",
  "cta": "string",
  "hook": "string",
  "variations": [
    {"angle": "Pain Point", "copy": "string"},
    {"angle": "Social Proof", "copy": "string"},
    {"angle": "FOMO", "copy": "string"},
    {"angle": "Curiosity", "copy": "string"},
    {"angle": "Direct", "copy": "string"}
  ],
  "hashtags": ["string"],
  "emojiSuggestions": "string"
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
