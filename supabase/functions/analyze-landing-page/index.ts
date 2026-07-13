import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

interface Report {
  overall_score: number;
  above_the_fold: {
    verdict: string;
    headline_clarity: string;
    value_prop_present: boolean;
    hero_cta_visible: boolean;
    issues: string[];
    suggestions: string[];
  };
  cta: {
    primary_cta_text: string;
    placement_score: number;
    count: number;
    issues: string[];
    suggestions: string[];
  };
  speed: {
    score: number;
    lcp_verdict: string;
    cls_verdict: string;
    biggest_bottleneck: string;
    suggestions: string[];
  };
  conversion_killers: Array<{ severity: 'critical' | 'warning'; title: string; why: string; fix: string }>;
  quick_wins: string[];
}

const PAGESPEED_API_KEY = Deno.env.get('GOOGLE_PAGESPEED_API_KEY');

async function runPageSpeed(url: string, strategy: 'mobile' | 'desktop' = 'mobile') {
  try {
    const keyParam = PAGESPEED_API_KEY ? `&key=${PAGESPEED_API_KEY}` : '';
    const r = await fetch(
      `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(url)}&strategy=${strategy}&category=performance${keyParam}`,
      { signal: AbortSignal.timeout(45000) },
    );
    if (!r.ok) {
      console.log('PageSpeed non-ok', strategy, r.status);
      return null;
    }
    const j = await r.json();
    const audits = j.lighthouseResult?.audits ?? {};
    return {
      performance_score: Math.round((j.lighthouseResult?.categories?.performance?.score ?? 0) * 100),
      lcp_ms: audits['largest-contentful-paint']?.numericValue ?? null,
      fcp_ms: audits['first-contentful-paint']?.numericValue ?? null,
      cls: audits['cumulative-layout-shift']?.numericValue ?? null,
      tbt_ms: audits['total-blocking-time']?.numericValue ?? null,
    };
  } catch (e) {
    console.log('PageSpeed error', strategy, (e as Error).message);
    return null;
  }
}

async function fetchHtml(url: string) {
  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 AdliqBot/1.0' },
      signal: AbortSignal.timeout(15000),
    });
    const html = await r.text();
    return html.slice(0, 200_000);
  } catch {
    return '';
  }
}

function extractSignals(html: string) {
  const pick = (re: RegExp) => (html.match(re)?.[1] ?? '').trim();
  const count = (re: RegExp) => (html.match(re) ?? []).length;
  const title = pick(/<title[^>]*>([^<]*)<\/title>/i);
  const description = pick(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i);
  const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
  const bodyText = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 6000);
  return {
    title,
    description,
    h1_count: h1s.length,
    h1_text: h1s.slice(0, 3),
    form_count: count(/<form\b/gi),
    button_count: count(/<button\b/gi),
    img_count: count(/<img\b/gi),
    img_missing_alt: count(/<img\b(?![^>]*\balt=)[^>]*>/gi),
    has_viewport: /<meta[^>]+name=["']viewport["']/i.test(html),
    body_snippet: bodyText,
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: 'LOVABLE_API_KEY not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    const token = authHeader.replace(/^Bearer\s+/i, '');
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData?.user) {
      console.error('Auth failed', userErr?.message);
      return new Response(JSON.stringify({ error: 'Unauthorized: ' + (userErr?.message ?? 'no user') }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const url: string = body?.url ?? '';
    const workspace_id: string = body?.workspace_id ?? '';
    const language: 'en' | 'bn' = body?.language === 'bn' ? 'bn' : 'en';
    if (!/^https?:\/\/.+/i.test(url) || !workspace_id) {
      return new Response(JSON.stringify({ error: 'Invalid url or workspace_id' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log('Analyzing', url, 'for ws', workspace_id);

    // Parallel fetch (mobile + desktop PageSpeed + HTML)
    const [speed, speedDesktop, html] = await Promise.all([
      runPageSpeed(url, 'mobile'),
      runPageSpeed(url, 'desktop'),
      fetchHtml(url),
    ]);
    console.log('speed mobile:', speed ? 'ok' : 'null', 'desktop:', speedDesktop ? 'ok' : 'null', 'html len:', html.length);
    const signals = extractSignals(html);

    const prompt = `You are a senior CRO expert. Analyze this landing page and return a strict JSON object matching the schema.

URL: ${url}

PAGE SIGNALS:
- Title: ${signals.title}
- Meta description: ${signals.description}
- H1 count: ${signals.h1_count} | H1 text: ${JSON.stringify(signals.h1_text)}
- Forms: ${signals.form_count} | Buttons: ${signals.button_count}
- Images: ${signals.img_count} (missing alt: ${signals.img_missing_alt})
- Viewport meta: ${signals.has_viewport}

PAGESPEED (mobile):
${speed ? JSON.stringify(speed) : 'unavailable'}
PAGESPEED (desktop):
${speedDesktop ? JSON.stringify(speedDesktop) : 'unavailable'}

PAGE BODY TEXT (truncated):
"""${signals.body_snippet}"""

Return ONLY JSON with this exact shape:
{
  "overall_score": number 0-100,
  "above_the_fold": {"verdict": string, "headline_clarity": string, "value_prop_present": boolean, "hero_cta_visible": boolean, "issues": string[], "suggestions": string[]},
  "cta": {"primary_cta_text": string, "placement_score": number, "count": number, "issues": string[], "suggestions": string[]},
  "speed": {"score": number, "lcp_verdict": string, "cls_verdict": string, "biggest_bottleneck": string, "suggestions": string[]},
  "conversion_killers": [{"severity": "critical"|"warning", "title": string, "why": string, "fix": string}],
  "quick_wins": string[]
}`;

    const aiRes = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Lovable-API-Key': LOVABLE_API_KEY,
      },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: [
          { role: 'system', content: `You are a CRO expert. Always respond with valid minified JSON only, no markdown. ${language === 'bn' ? 'IMPORTANT: All human-readable string values (verdict, headline_clarity, issues, suggestions, lcp_verdict, cls_verdict, biggest_bottleneck, title, why, fix, quick_wins, primary_cta_text) MUST be written in natural Bengali (Bangla script). Keep enum values ("critical", "warning") and numeric/boolean fields in English.' : 'Write all string values in clear English.'}` },
          { role: 'user', content: prompt },
        ],
        response_format: { type: 'json_object' },
      }),
    });

    if (!aiRes.ok) {
      const errText = await aiRes.text();
      console.error('AI error', aiRes.status, errText);
      const status = aiRes.status === 429 ? 429 : aiRes.status === 402 ? 402 : 500;
      return new Response(JSON.stringify({ error: `AI gateway error (${aiRes.status}): ${errText}` }), {
        status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const aiJson = await aiRes.json();
    const content = aiJson?.choices?.[0]?.message?.content ?? '{}';
    console.log('AI response length:', content.length);
    let report: Report;
    try {
      report = JSON.parse(content);
    } catch {
      const m = content.match(/\{[\s\S]*\}/);
      report = m ? JSON.parse(m[0]) : ({} as Report);
    }

    // Attach both mobile & desktop metrics into the report so the client can toggle
    (report as unknown as { speed_metrics?: unknown }).speed_metrics = {
      mobile: speed ?? null,
      desktop: speedDesktop ?? null,
    };


    // Persist with service role (RLS bypass; we've already authenticated the user)
    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const { data: inserted, error: insErr } = await admin
      .from('landing_page_audits')
      .insert({
        workspace_id,
        url,
        performance_score: speed?.performance_score ?? null,
        lcp_ms: speed?.lcp_ms ?? null,
        fcp_ms: speed?.fcp_ms ?? null,
        cls: speed?.cls ?? null,
        tbt_ms: speed?.tbt_ms ?? null,
        screenshot_url: null,
        report,
        created_by: userData.user.id,
      })
      .select()
      .single();

    if (insErr) {
      console.error('Insert failed:', insErr.message, insErr);
      return new Response(JSON.stringify({ error: 'DB insert failed: ' + insErr.message, report, speed }), {
        status: 200, // return 200 so client can still show the report
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    console.log('Inserted audit', inserted?.id);

    return new Response(JSON.stringify({ audit: inserted }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
