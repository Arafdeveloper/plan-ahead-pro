import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const apiKey = Deno.env.get('LOVABLE_API_KEY')
    if (!apiKey) return json({ error: 'LOVABLE_API_KEY not configured' }, 500)

    const { summary } = await req.json().catch(() => ({}))
    if (!summary) return json({ error: 'summary required' }, 400)

    const system = `You are a senior CRO analyst. Given aggregated Microsoft Clarity metrics, return concise, prioritized fixes. Base every recommendation on the numbers provided. If data is sparse, say so. Respond in strict JSON only.`

    const user = `Analyze this Clarity data and return CRO issues + fixes.

Data:
${JSON.stringify(summary, null, 2)}

Return JSON matching:
{
  "issues": [
    { "severity": "high" | "medium" | "low", "title": string, "evidence": string, "fix": string, "expectedImpact": string }
  ],
  "priority": [string]  // ordered checklist of the top 3-5 actions
}`

    const res = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        response_format: { type: 'json_object' },
      }),
    })

    if (res.status === 429) return json({ error: 'Rate limit exceeded. Please retry shortly.' }, 429)
    if (res.status === 402) return json({ error: 'AI credits exhausted. Add credits in workspace billing.' }, 402)
    if (!res.ok) return json({ error: 'AI gateway error', detail: (await res.text()).slice(0, 400) }, 502)

    const data = await res.json()
    const content = data?.choices?.[0]?.message?.content ?? '{}'
    let parsed: any
    try { parsed = JSON.parse(content) } catch { parsed = { issues: [], priority: [], raw: content } }

    return json(parsed, 200)
  } catch (e) {
    return json({ error: String((e as any)?.message ?? e) }, 500)
  }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}
