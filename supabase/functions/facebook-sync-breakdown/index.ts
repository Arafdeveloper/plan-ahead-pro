// On-demand Meta insights fetch for a single breakdown dimension. Stores
// results in `ad_breakdown_metrics` so the UI can pivot without re-hitting
// the API on every render.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3.23.8'

const BodySchema = z.object({
  workspace_id: z.string().uuid(),
  breakdown_key: z.string().min(1).max(80),
  since: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time_increment: z.number().int().positive().optional(),
})

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const parsed = BodySchema.safeParse(await req.json())
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: parsed.error.flatten().fieldErrors }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    const { workspace_id, breakdown_key, since, until, time_increment } = parsed.data

    // Verify membership
    const { data: member } = await supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('workspace_id', workspace_id)
      .eq('user_id', user.id)
      .maybeSingle()
    if (!member) {
      return new Response(JSON.stringify({ error: 'Not a workspace member' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Active Facebook connection for this workspace
    const { data: connection } = await supabase
      .from('ad_connections')
      .select('account_id, access_token')
      .eq('workspace_id', workspace_id)
      .eq('platform', 'facebook')
      .maybeSingle()

    if (!connection?.access_token) {
      return new Response(JSON.stringify({ error: 'No Facebook connection found' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const accountId = connection.account_id?.startsWith('act_')
      ? connection.account_id : `act_${connection.account_id}`

    const fields = [
      'campaign_id', 'campaign_name', 'spend', 'impressions', 'reach',
      'frequency', 'clicks', 'ctr', 'cpc', 'cpm', 'actions', 'action_values',
      'cost_per_action_type', 'website_purchase_roas', 'purchase_roas',
    ].join(',')

    // time_increment-based breakdowns (day/week/month) bypass `breakdowns=`.
    const params = new URLSearchParams({
      fields,
      time_range: JSON.stringify({ since, until }),
      level: 'campaign',
      limit: '500',
      access_token: connection.access_token,
    })
    if (time_increment) params.set('time_increment', String(time_increment))
    else params.set('breakdowns', breakdown_key)

    const url = `https://graph.facebook.com/v21.0/${accountId}/insights?${params.toString()}`

    const rows: any[] = []
    let next: string | null = url
    while (next) {
      const res = await fetch(next)
      const json = await res.json()
      if (json.error) {
        return new Response(JSON.stringify({ error: json.error.message || 'Meta API error' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
      rows.push(...(json.data || []))
      next = json.paging?.next || null
    }

    // Persist (delete + insert per date range + breakdown key).
    await supabase
      .from('ad_breakdown_metrics')
      .delete()
      .eq('workspace_id', workspace_id)
      .eq('breakdown_key', breakdown_key)
      .eq('date_from', since)
      .eq('date_to', until)

    if (rows.length > 0) {
      const dimensionKeys = time_increment
        ? ['date_start', 'date_stop']
        : breakdown_key.split(',')

      const records = rows.map((r: any) => {
        const breakdownValue: Record<string, any> = {}
        for (const k of dimensionKeys) if (r[k] !== undefined) breakdownValue[k] = r[k]
        return {
          workspace_id,
          account_id: accountId,
          campaign_id: r.campaign_id || 'account',
          date_from: since,
          date_to: until,
          breakdown_key,
          breakdown_value: breakdownValue,
          meta_raw: r,
        }
      })
      await supabase.from('ad_breakdown_metrics').insert(records)
    }

    return new Response(JSON.stringify({ success: true, rows: rows.length }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (e) {
    console.error('breakdown sync error', e)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
