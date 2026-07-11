import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!LOVABLE_API_KEY) throw new Error("Missing LOVABLE_API_KEY");
    const { businessData, language = "en" } = await req.json();
    const langNote = language === "bn"
      ? "IMPORTANT: All string values (reasoning, expectedROAS, timeToResults, bestFor, contentType, keyMetrics, pros, cons, quickStartTip) MUST be written in natural Bengali (Bangla script). Keep channel `name`, `icon` values, and enums (Easy/Medium/Hard) in English."
      : "Write all string values in clear English.";

    const system = `You are an expert media buyer and channel strategist. Rank marketing channels for this business by priority. Return STRICT JSON only. ${langNote}`;

    const prompt = `Business: ${JSON.stringify(businessData)}

Rank ALL of these channels 1-15 by priority for this business:
Facebook/Instagram Ads, Google Search Ads, Google Display Ads, YouTube Ads, TikTok Ads, LinkedIn Ads, Email Marketing, SMS Marketing, WhatsApp Marketing, Influencer Marketing, Affiliate Marketing, SEO/Content Marketing, Pinterest Ads, Twitter/X Ads, Podcast Ads.

Return JSON with this exact shape:
{
  "channels": [
    {
      "name": string,
      "icon": "facebook" | "google" | "youtube" | "tiktok" | "linkedin" | "mail" | "message" | "whatsapp" | "users" | "share" | "search" | "pinterest" | "twitter" | "mic",
      "priority": number (1-15),
      "fitScore": number (0-100),
      "reasoning": string,
      "expectedROAS": string,
      "timeToResults": string,
      "difficulty": "Easy" | "Medium" | "Hard",
      "monthlyBudgetMin": number,
      "bestFor": string,
      "contentType": string,
      "keyMetrics": [string, ...],
      "pros": [string, string],
      "cons": [string],
      "quickStartTip": string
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
      const errText = await res.text();
      return new Response(JSON.stringify({ error: "AI gateway failed", status: res.status, details: errText }), {
        status: res.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const j = await res.json();
    const content = j.choices?.[0]?.message?.content ?? "{}";
    let data;
    try { data = JSON.parse(content); } catch { data = { channels: [] }; }

    return Response.json(data, { headers: corsHeaders });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
