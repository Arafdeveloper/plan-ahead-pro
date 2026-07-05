import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

async function chat(prompt: string, system?: string) {
  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Lovable-API-Key": LOVABLE_API_KEY ?? "",
    },
    body: JSON.stringify({
      model: "google/gemini-3-flash-preview",
      messages: [
        ...(system ? [{ role: "system", content: system }] : []),
        { role: "user", content: prompt },
      ],
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Gateway ${res.status}: ${t.slice(0, 200)}`);
  }
  const j = await res.json();
  return (j.choices?.[0]?.message?.content ?? "").toString().trim();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!LOVABLE_API_KEY) throw new Error("Missing LOVABLE_API_KEY");
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "");

    if (action === "caption") {
      const topic = String(body?.topic ?? "").slice(0, 1000);
      const platform = String(body?.platform ?? "facebook");
      const text = await chat(
        `Write one engaging ${platform} post about: ${topic}. Include relevant emojis and 3-5 hashtags. Keep it natural, no preamble.`,
        "You are a senior social media copywriter."
      );
      return Response.json({ text }, { headers: corsHeaders });
    }

    if (action === "hashtags") {
      const content = String(body?.content ?? "").slice(0, 2000);
      const raw = await chat(
        `Generate 10 relevant hashtags for this post. Return only hashtags separated by spaces, no numbering.\n\n${content}`
      );
      const hashtags = Array.from(new Set(raw.match(/#[\p{L}0-9_]+/gu) ?? [])).slice(0, 10);
      return Response.json({ hashtags }, { headers: corsHeaders });
    }

    if (action === "best_time") {
      const platform = String(body?.platform ?? "facebook");
      const text = await chat(
        `In one short sentence, suggest the best time to post on ${platform} for a Bangladesh audience. Include the day and time.`
      );
      return Response.json({ text }, { headers: corsHeaders });
    }

    if (action === "reply") {
      const message = String(body?.message ?? "").slice(0, 2000);
      const platform = String(body?.platform ?? "facebook");
      const text = await chat(
        `Write a short, professional, friendly reply for ${platform} to this comment/message. No preamble, reply only.\n\nMessage: ${message}`
      );
      return Response.json({ text }, { headers: corsHeaders });
    }

    return new Response(JSON.stringify({ error: "unknown_action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
