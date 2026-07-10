import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!LOVABLE_API_KEY) throw new Error("Missing LOVABLE_API_KEY");
    const { goal, weeklyLogs } = await req.json();

    const prompt = `Goal: ${goal?.title} — target ${goal?.target_value} in ${goal?.timeframe}.
Last 7 days completion logs (task -> done/target):
${JSON.stringify(weeklyLogs)}

Give a short weekly review in JSON:
{
  "status": "ahead|on-pace|behind",
  "completionPct": number,
  "wins": ["..."],
  "gaps": ["..."],
  "nextWeekFocus": "1-2 sentence advice"
}`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Lovable-API-Key": LOVABLE_API_KEY },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "You are a strict but encouraging performance coach. Return STRICT JSON only." },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return new Response(JSON.stringify({ error: "AI gateway failed", details: errText }), {
        status: res.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const j = await res.json();
    const review = JSON.parse(j.choices?.[0]?.message?.content ?? "{}");
    return Response.json({ review }, { headers: corsHeaders });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
