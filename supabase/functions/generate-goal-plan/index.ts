import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!LOVABLE_API_KEY) throw new Error("Missing LOVABLE_API_KEY");
    const body = await req.json();
    const { title, goalType, targetValue, timeframe, baseline, freeHoursPerDay, currentTasks } = body;

    const system = `You are a senior performance-marketing coach. Given a user's goal, timeframe, current baseline, and available free time, produce a realistic, specific daily action plan. Be concrete with numbers (e.g. "10 cold emails", "2 LinkedIn posts"). Consider the user's current workload — the daily plan must fit in the available free time. Return STRICT JSON only.`;

    const prompt = `Goal: ${title}
Goal type: ${goalType}
Target: ${targetValue} in ${timeframe}
Baseline: ${JSON.stringify(baseline ?? {})}
Free time per day: ${freeHoursPerDay} hours
Current recurring tasks: ${JSON.stringify(currentTasks ?? [])}

Return JSON with this exact shape:
{
  "feasibilityScore": number (0-100),
  "reasoning": "1-2 sentence realistic assessment",
  "dailyActions": [
    {"task": "string", "count": number, "estMinutes": number, "category": "outreach|content|branding|learning|admin"}
  ],
  "weeklyMilestones": ["string", ...],
  "contentIdeas": [
    {"topic": "string", "platform": "linkedin|facebook|instagram|youtube|twitter", "contentType": "post|video|email|dm", "hook": "string"}
  ]
}
Keep dailyActions to 4-8 items summing to <= free time. contentIdeas: 15-25 items suitable for a 30-day plan.`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Lovable-API-Key": LOVABLE_API_KEY },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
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
    let plan;
    try { plan = JSON.parse(content); }
    catch { plan = { feasibilityScore: 50, reasoning: "Plan parsing failed", dailyActions: [], weeklyMilestones: [], contentIdeas: [] }; }

    return Response.json({ plan }, { headers: corsHeaders });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
