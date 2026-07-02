// AI-analyze competitor ads: extract angle, hook, emotion, summary
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    if (!LOVABLE_API_KEY) return json({ error: 'LOVABLE_API_KEY missing' }, 500);
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401);

    const anon = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: claims } = await anon.auth.getClaims(authHeader.replace('Bearer ', ''));
    if (!claims?.claims?.sub) return json({ error: 'Unauthorized' }, 401);

    const { advertiser_id, limit = 20 } = await req.json();
    if (!advertiser_id) return json({ error: 'advertiser_id required' }, 400);

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);
    const { data: ads } = await admin.from('competitor_ads')
      .select('id, headline, body_text, cta_text')
      .eq('advertiser_id', advertiser_id)
      .is('ai_angle', null)
      .limit(limit);

    if (!ads?.length) return json({ ok: true, analyzed: 0 });

    let analyzed = 0;
    for (const ad of ads) {
      const prompt = `Analyze this Facebook ad and respond ONLY with strict JSON: {"angle":"...","hook":"...","emotion":"...","summary":"..."}
- angle: marketing angle (e.g. "problem-solution", "social proof", "scarcity", "transformation")
- hook: the opening hook in 6 words max
- emotion: primary emotion (fear, desire, curiosity, trust, urgency, aspiration)
- summary: one sentence what makes this ad effective

AD HEADLINE: ${ad.headline || '(none)'}
AD BODY: ${(ad.body_text || '').slice(0, 800)}
CTA: ${ad.cta_text || '(none)'}`;

      try {
        const res = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Lovable-API-Key': LOVABLE_API_KEY,
          },
          body: JSON.stringify({
            model: 'google/gemini-3-flash-preview',
            messages: [{ role: 'user', content: prompt }],
            response_format: { type: 'json_object' },
          }),
        });
        if (!res.ok) continue;
        const data = await res.json();
        const content = data.choices?.[0]?.message?.content;
        if (!content) continue;
        const parsed = JSON.parse(content);
        await admin.from('competitor_ads').update({
          ai_angle: parsed.angle,
          ai_hook: parsed.hook,
          ai_emotion: parsed.emotion,
          ai_summary: parsed.summary,
        }).eq('id', ad.id);
        analyzed++;
      } catch { /* skip */ }
    }

    return json({ ok: true, analyzed });
  } catch (e) {
    return json({ error: String(e?.message || e) }, 500);
  }
});

function json(body: any, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
