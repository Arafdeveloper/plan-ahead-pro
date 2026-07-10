import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return json({ error: 'Unauthorized' }, 401)
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )
    const { data: claims, error: cErr } = await supabase.auth.getClaims(authHeader.replace('Bearer ', ''))
    if (cErr || !claims?.claims) return json({ error: 'Unauthorized' }, 401)

    const { workspaceId, numOfDays = 1 } = await req.json().catch(() => ({}))
    if (!workspaceId) return json({ error: 'workspaceId required' }, 400)

    // Verify membership + fetch token
    const { data: ws, error: wErr } = await supabase
      .from('workspaces')
      .select('clarity_api_token')
      .eq('id', workspaceId)
      .maybeSingle()
    if (wErr || !ws) return json({ error: 'Workspace not accessible' }, 403)
    const token = (ws as any).clarity_api_token
    if (!token) return json({ error: 'No Clarity API token configured' }, 400)

    const days = Math.min(Math.max(Number(numOfDays) || 1, 1), 3)
    // Clarity accepts max 3 dimensions per call. Device/OS/Country give the most CRO signal.
    const dimensions = ['Device', 'OS', 'Country']
    const params = new URLSearchParams({ numOfDays: String(days) })
    dimensions.forEach((d, i) => params.append(`dimension${i + 1}`, d))

    const url = `https://www.clarity.ms/export-data/api/v1/project-live-insights?${params}`
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
    const text = await res.text()
    if (!res.ok) return json({ error: 'Clarity API error', status: res.status, detail: text.slice(0, 500) }, 502)

    let raw: any
    try { raw = JSON.parse(text) } catch { return json({ error: 'Invalid Clarity response' }, 502) }

    return json({ data: raw, days }, 200)
  } catch (e) {
    return json({ error: String(e?.message ?? e) }, 500)
  }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}
