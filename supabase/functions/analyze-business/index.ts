import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!LOVABLE_API_KEY) throw new Error("Missing LOVABLE_API_KEY");
    const { businessData, language = "en" } = await req.json();
    const langNote = language === "bn"
      ? "IMPORTANT: All string values in the JSON (strengths, weaknesses, insights, recommendations, outlook, etc.) MUST be written in natural Bengali (Bangla script). Keep JSON keys and enum values (Beginner/Intermediate/Advanced, High/Medium/Low) in English."
      : "Write all string values in clear English.";

    const system = `You are an expert performance marketer and business strategist with 15 years experience. Analyze the business and provide a comprehensive marketing strategy. Return STRICT JSON only, no prose. ${langNote}`;

    const prompt = `Business Data: ${JSON.stringify(businessData)}

Return JSON with this exact shape:
{
  "businessScore": number (0-100),
  "marketingMaturity": "Beginner" | "Intermediate" | "Advanced",
  "topStrengths": [string, string, string],
  "topWeaknesses": [string, string],
  "marketOpportunity": "High" | "Medium" | "Low",
  "recommendedFocus": string,
  "audienceInsight": string,
  "competitiveLandscape": string,
  "quickWins": [string, string, string],
  "sixMonthOutlook": string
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
      const errText = await res.text();
      return new Response(JSON.stringify({ error: "AI gateway failed", status: res.status, details: errText }), {
        status: res.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const j = await res.json();
    const content = j.choices?.[0]?.message?.content ?? "{}";
    let analysis;
    try { analysis = JSON.parse(content); }
    catch { analysis = null; }

    return Response.json({ analysis }, { headers: corsHeaders });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
