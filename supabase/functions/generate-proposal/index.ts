// AI Proposal Generator — creates structured agency proposal sections
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;

function json(body: any, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function extractJson(text: string): any {
  const s = (text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  const a = s.indexOf('{'); const b = s.lastIndexOf('}');
  if (a === -1 || b === -1) throw new Error('no JSON in response');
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
      client_name,
      client_company = '',
      service_type,
      scope = [],
      pricing = {},
      language = 'en',
      agency_name = 'AdliQ',
      extra_notes = '',
      template = 'modern',
    } = await req.json();

    if (!client_name || !service_type) return json({ error: 'client_name and service_type required' }, 400);

    const TEMPLATE_TONES: Record<string, { name: string; tone: string }> = {
      modern:    { name: 'Modern Agency',    tone: 'Confident, modern, data-forward. Short punchy sentences. Emphasize measurable outcomes.' },
      corporate: { name: 'Corporate Formal', tone: 'Formal, corporate, respectful. Long-form paragraphs. Emphasize compliance, process, and reliability.' },
      bold:      { name: 'Bold Creative',    tone: 'Bold, creative, brand-forward. Provocative headlines. Emphasize distinctiveness and creative craft.' },
      minimal:   { name: 'Minimal Freelance',tone: 'Personal, warm, concise. Freelance / small-team voice. Skip jargon.' },
    };
    const tpl = TEMPLATE_TONES[template] || TEMPLATE_TONES.modern;

    const langNote = language === 'bn'
      ? 'Write the entire proposal in natural, professional Bengali (Bangla script). Keep brand names in English.'
      : 'Write the entire proposal in clear, professional English.';

    const pricingStr = JSON.stringify(pricing || {});
    const scopeStr = Array.isArray(scope) && scope.length ? scope.join('\n- ') : '(agency to define)';

    const prompt = `You are a senior agency strategist writing a client-ready proposal. ${langNote}

TEMPLATE: ${tpl.name}
VOICE / TONE: ${tpl.tone}


CLIENT: ${client_name}${client_company ? ` (${client_company})` : ''}
SERVICE: ${service_type}
SCOPE HINTS:
- ${scopeStr}
PRICING: ${pricingStr}
AGENCY: ${agency_name}
EXTRA NOTES: ${extra_notes || '(none)'}

Write a persuasive, specific, no-fluff proposal. Numbers over adjectives. Avoid generic filler.

Return ONLY strict JSON in this exact shape:
{
  "title": "<Proposal title>",
  "executive_summary": "<2-3 short paragraphs>",
  "objectives": ["<goal 1>", "<goal 2>", "<goal 3>"],
  "scope_of_work": [
    { "phase": "<phase name>", "items": ["<deliverable 1>", "<deliverable 2>"] }
  ],
  "deliverables": ["<clear deliverable>", "..."],
  "timeline": [
    { "week": "Week 1", "milestone": "<milestone>" }
  ],
  "pricing_note": "<1-2 sentences explaining pricing>",
  "why_us": ["<reason 1>", "<reason 2>", "<reason 3>"],
  "terms": ["<term 1>", "<term 2>", "<term 3>"],
  "next_steps": "<one short paragraph>"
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

    return json({ ok: true, content: parsed });
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
