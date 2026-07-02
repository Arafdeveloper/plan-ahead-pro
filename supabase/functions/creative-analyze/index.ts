// AI Creative Analyzer — analyze an ad image and score hook/CTA/improvements
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;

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

    const { image_data_url, image_url, notes } = await req.json();
    const imageRef = image_data_url || image_url;
    if (!imageRef || typeof imageRef !== 'string') {
      return json({ error: 'image_data_url or image_url required' }, 400);
    }

    const prompt = `You are a senior direct-response ad creative strategist. Analyze this ad creative (image or video thumbnail) and return STRICT JSON only:
{
  "overall_score": 0-100,
  "hook_score": 0-100,
  "hook_analysis": "1-2 sentence critique of the visual hook / first 3s stopping power",
  "cta_present": true/false,
  "cta_text": "the CTA seen, or null",
  "cta_score": 0-100,
  "clarity_score": 0-100,
  "design_score": 0-100,
  "strengths": ["...", "..."],
  "improvements": ["specific actionable fix", "..."],
  "verdict": "one-line summary"
}
Score honestly. 90+ = world-class, 70-89 = strong, 50-69 = average, <50 = weak.
${notes ? `Context from user: ${notes}` : ''}`;

    const res = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Lovable-API-Key': LOVABLE_API_KEY,
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: image_data_url } },
          ],
        }],
        response_format: { type: 'json_object' },
      }),
    });

    if (!res.ok) {
      const txt = await res.text();
      if (res.status === 429) return json({ error: 'Rate limited, try again shortly' }, 429);
      if (res.status === 402) return json({ error: 'AI credits exhausted' }, 402);
      return json({ error: `AI error: ${txt.slice(0, 300)}` }, 502);
    }
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) return json({ error: 'Empty AI response' }, 502);
    const parsed = JSON.parse(content);
    return json({ ok: true, result: parsed });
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
