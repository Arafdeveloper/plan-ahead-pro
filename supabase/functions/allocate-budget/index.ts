import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!LOVABLE_API_KEY) throw new Error("Missing LOVABLE_API_KEY");
    const { budget, goal, risk, businessType, channels, roasData, language = "en" } = await req.json();
    const langNote = language === "bn"
      ? "IMPORTANT: All string values (reasoning, recommendation, phaseStrategy texts, kpis, phase-related descriptions, breakEvenPoint, overallROAS text) MUST be in natural Bengali (Bangla script). Keep channel names, numeric values, and enums (Testing/Scaling/Awareness) in English."
      : "Write all string values in clear English.";

    const system = `You are an expert media buyer. Allocate this marketing budget across channels to maximize results. Return STRICT JSON only. ${langNote}`;

    const prompt = `Total Budget: $${budget}
Goal: ${goal}
Risk Tolerance: ${risk}
Business Type: ${businessType}
Selected Channels: ${JSON.stringify(channels)}
Expected ROAS per channel: ${JSON.stringify(roasData ?? {})}

Return JSON with this exact shape:
{
  "totalBudget": ${budget},
  "allocations": [
    {
      "channel": string,
      "amount": number,
      "percentage": number,
      "reasoning": string,
      "expectedReturn": number,
      "expectedROAS": string,
      "dailyBudget": number,
      "phase": "Testing" | "Scaling" | "Awareness",
      "kpis": [string, string]
    }
  ],
  "totalExpectedReturn": number,
  "overallROAS": string,
  "breakEvenPoint": string,
  "recommendation": string,
  "phaseStrategy": {
    "week1_2": string,
    "week3_4": string,
    "month2": string
  },
  "confidenceScore": number (0-100)
}
Ensure allocation amounts sum to totalBudget and percentages sum to 100.`;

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
    let data;
    try { data = JSON.parse(content); } catch { data = null; }

    return Response.json({ allocation: data }, { headers: corsHeaders });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
