// Aggregate competitor ads → strategic pattern breakdown via Lovable AI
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
  if (!text) throw new Error('empty response');
  let s = text.trim();
  // strip ```json fences
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('no JSON object found');
  return JSON.parse(s.slice(start, end + 1));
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

    const { advertiser_id } = await req.json();
    if (!advertiser_id) return json({ error: 'advertiser_id required' }, 400);

    const admin = createClient(SUPABASE_URL, SERVICE_KEY);

    const { data: advertiser, error: advErr } = await admin
      .from('competitor_advertisers').select('*').eq('id', advertiser_id).single();
    if (advErr || !advertiser) return json({ error: 'Advertiser not found' }, 404);

    const { data: ads } = await admin.from('competitor_ads')
      .select('ad_archive_id, days_running, is_winner, creative_type, headline, body_text, cta_text, landing_url, ai_angle, ai_hook, ai_emotion, ai_summary')
      .eq('advertiser_id', advertiser_id)
      .order('days_running', { ascending: false })
      .limit(60);

    if (!ads?.length) return json({ error: 'No ads to analyze. Sync ads first.' }, 400);

    // Compact ad payload to save tokens
    const compact = ads.map((a, i) => ({
      i,
      d: a.days_running,
      w: a.is_winner,
      t: a.creative_type,
      h: (a.headline || '').slice(0, 140),
      b: (a.body_text || '').slice(0, 320),
      c: a.cta_text || '',
      ang: a.ai_angle || '',
      hk: a.ai_hook || '',
      em: a.ai_emotion || '',
    }));

    const prompt = `You are a senior performance marketing strategist. Analyze this competitor's Facebook ads library and decode their marketing strategy. Return ONLY strict JSON matching this exact schema:

{
  "brand": "${advertiser.page_name}",
  "total_ads_analyzed": <number>,
  "winning_ads_count": <number>,
  "dominant_angles": [{"angle":"<name>","percentage":<0-100>,"example_hook":"<short>"}],
  "hook_patterns": [{"pattern":"<name>","frequency":<count>,"examples":["<h1>","<h2>"]}],
  "emotion_mix": [{"emotion":"<name>","percentage":<0-100>}],
  "creative_mix": {"video":<%>,"image":<%>,"carousel":<%>},
  "winning_formula": {"description":"<what makes their winners work>","common_traits":["<trait1>","<trait2>","<trait3>"]},
  "funnel_focus": {"tof_pct":<%>,"mof_pct":<%>,"bof_pct":<%>,"note":"<one line>"},
  "offer_signals": ["<discount/free trial/bundle notes>"],
  "audience_hints": ["<inferred pain point or demo>"],
  "strategic_summary": "<one paragraph: what this brand is playing>",
  "takeaways": ["<actionable takeaway 1>","<actionable takeaway 2>","<actionable takeaway 3>"]
}

Percentages should sum to ~100 within each group. Base analysis strictly on the data below.

ADS DATA (${compact.length} ads):
${JSON.stringify(compact)}`;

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

    if (res.status === 429) return json({ error: 'Rate limited. Try again in a moment.' }, 429);
    if (res.status === 402) return json({ error: 'AI credits exhausted. Add credits to continue.' }, 402);
    if (!res.ok) {
      const errText = await res.text();
      return json({ error: `AI error ${res.status}: ${errText.slice(0, 300)}` }, 502);
    }

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) return json({ error: 'Empty AI response' }, 502);

    let strategy: any;
    try { strategy = extractJson(content); }
    catch (e) { return json({ error: `Parse failed: ${(e as Error).message}` }, 502); }

    const decodedAt = new Date().toISOString();
    await admin.from('competitor_advertisers')
      .update({ strategy_json: strategy, decoded_at: decodedAt })
      .eq('id', advertiser_id);

    return json({ ok: true, strategy, decoded_at: decodedAt });
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
