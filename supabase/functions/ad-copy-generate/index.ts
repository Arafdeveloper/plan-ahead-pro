// AI Ad Copy Generator — Cialdini cues psychology + optional Hormozi style + optional competitor context
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

function json(body: any, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function extractJson(text: string): any {
  let s = (text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  const a = s.indexOf('{'); const b = s.lastIndexOf('}');
  if (a === -1 || b === -1) throw new Error('no JSON');
  return JSON.parse(s.slice(a, b + 1));
}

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

    const {
      product_name,
      description = '',
      audience = '',
      offer = '',
      style = 'cialdini', // 'cialdini' | 'hormozi'
      language = 'en',    // 'en' | 'bn'
      use_competitor = false,
      advertiser_id,
    } = await req.json();

    if (!product_name) return json({ error: 'product_name required' }, 400);

    let competitorContext = '';
    if (use_competitor && advertiser_id) {
      const admin = createClient(SUPABASE_URL, SERVICE_KEY);
      const { data: ads } = await admin.from('competitor_ads')
        .select('headline, body_text, cta_text, ai_angle, ai_hook, ai_emotion, days_running, is_winner')
        .eq('advertiser_id', advertiser_id)
        .order('days_running', { ascending: false })
        .limit(25);
      if (ads?.length) {
        const compact = ads.map((a) => ({
          d: a.days_running, w: a.is_winner,
          h: (a.headline || '').slice(0, 120),
          b: (a.body_text || '').slice(0, 240),
          c: a.cta_text || '', ang: a.ai_angle || '', hk: a.ai_hook || '', em: a.ai_emotion || '',
        }));
        competitorContext = `\n\nCOMPETITOR WINNING ADS (analyze patterns, then out-write them — do NOT copy verbatim):\n${JSON.stringify(compact)}`;
      }
    }

    const styleBlock = style === 'hormozi'
      ? `WRITING STYLE — Alex Hormozi:
- Grand Slam Offer thinking: dream outcome × perceived likelihood ÷ (time delay × effort).
- Short punchy sentences. Direct. No fluff. Value stack. Risk reversal / guarantee. Urgency & scarcity when honest.
- Callouts to the exact avatar's pain. Specific numbers. Concrete promises.
- Structure: Big claim → proof → offer stack → guarantee → CTA.`
      : `WRITING STYLE — Cialdini's 7 psychology cues (weave naturally, don't list them):
1) Reciprocity  2) Commitment/Consistency  3) Social Proof  4) Authority
5) Liking  6) Scarcity  7) Unity.
Each variation should lean on 1-2 different cues so all 5 feel distinct.`;

    const langNote = language === 'bn'
      ? 'Write copy in natural Bengali (Bangla script). Keep brand/product names in English if that is how the brand writes them.'
      : 'Write copy in clear, conversational English.';

    const prompt = `You are a world-class direct-response copywriter. Write 5 distinct Facebook/Instagram ad copy variations for the product below. ${langNote}

${styleBlock}

FACEBOOK AD LIMITS (respect strictly):
- primary_text: <= 400 chars, hooks in first 125 chars
- headline: <= 40 chars
- description: <= 30 chars

PRODUCT: ${product_name}
DESCRIPTION: ${description || '(none)'}
TARGET AUDIENCE: ${audience || '(general)'}
OFFER: ${offer || '(none)'}${competitorContext}

Return ONLY strict JSON:
{
  "variations": [
    {
      "id": 1,
      "angle": "<short label>",
      "psychology_cue": "<which cue/principle used>",
      "primary_text": "<...>",
      "headline": "<...>",
      "description": "<...>",
      "cta": "<Shop Now | Learn More | Sign Up | Get Offer | Book Now>",
      "why_it_works": "<one sentence>"
    }
    // ... 5 total, each with a different angle
  ]
}`;

    const res = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Lovable-API-Key': LOVABLE_API_KEY },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
      }),
    });

    if (res.status === 429) return json({ error: 'Rate limited. Try again shortly.' }, 429);
    if (res.status === 402) return json({ error: 'AI credits exhausted. Add credits to continue.' }, 402);
    if (!res.ok) {
      const t = await res.text();
      return json({ error: `AI error ${res.status}: ${t.slice(0, 300)}` }, 502);
    }
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) return json({ error: 'Empty AI response' }, 502);
    let parsed: any;
    try { parsed = extractJson(content); } catch (e) { return json({ error: `Parse failed: ${(e as Error).message}` }, 502); }

    return json({ ok: true, ...parsed });
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
