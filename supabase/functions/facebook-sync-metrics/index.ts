import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Not authenticated' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabaseUser = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )

    const { data: { user }, error: userError } = await supabaseUser.auth.getUser()
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const { workspace_id } = await req.json()
    if (!workspace_id) {
      return new Response(JSON.stringify({ error: 'workspace_id required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const { data: membership } = await supabase
      .from('workspace_members')
      .select('id')
      .eq('workspace_id', workspace_id)
      .eq('user_id', user.id)
      .maybeSingle()

    if (!membership) {
      return new Response(JSON.stringify({ error: 'Not a workspace member' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const { data: connection } = await supabase
      .from('ad_connections')
      .select('*')
      .eq('workspace_id', workspace_id)
      .eq('platform', 'facebook')
      .maybeSingle()

    if (!connection?.access_token) {
      return new Response(JSON.stringify({ error: 'No Facebook connection found' }), {
        status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const today = new Date()
    const thirtyDaysAgo = new Date(today)
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const since = thirtyDaysAgo.toISOString().split('T')[0]
    const until = today.toISOString().split('T')[0]

    const accountId = connection.account_id?.startsWith('act_')
      ? connection.account_id
      : `act_${connection.account_id}`

    // Full Ads Manager-grade field list.
    const fields = [
      // Identity
      'campaign_id', 'campaign_name', 'objective', 'account_currency',
      // Performance & delivery
      'spend', 'impressions', 'reach', 'frequency', 'cpm', 'cpc', 'cpp', 'ctr',
      // Clicks
      'clicks', 'unique_clicks', 'unique_ctr',
      'inline_link_clicks', 'inline_link_click_ctr', 'cost_per_inline_link_click',
      'unique_inline_link_clicks', 'unique_inline_link_click_ctr',
      'inline_post_engagement', 'cost_per_inline_post_engagement',
      'outbound_clicks', 'outbound_clicks_ctr', 'cost_per_outbound_click',
      'unique_outbound_clicks', 'unique_outbound_clicks_ctr',
      // Actions & values
      'actions', 'action_values', 'cost_per_action_type',
      'unique_actions', 'cost_per_unique_action_type',
      'conversions', 'conversion_values',
      'cost_per_conversion', 'cost_per_unique_conversion',
      'website_ctr', 'website_purchase_roas', 'purchase_roas', 'mobile_app_purchase_roas',
      'catalog_segment_value',
      'attribution_setting',
      // Video
      'video_play_actions', 'video_thruplay_watched_actions',
      'video_continuous_2_sec_watched_actions',
      'video_15_sec_watched_actions', 'video_30_sec_watched_actions',
      'video_p25_watched_actions', 'video_p50_watched_actions',
      'video_p75_watched_actions', 'video_p95_watched_actions', 'video_p100_watched_actions',
      'video_avg_time_watched_actions', 'video_play_curve_actions',
      // Quality
      'quality_ranking', 'engagement_rate_ranking', 'conversion_rate_ranking',
      'estimated_ad_recallers', 'estimated_ad_recall_rate',
      'cost_per_estimated_ad_recallers',
    ].join(',')

    // Build chunked date windows (7 days each) to stay under Meta's payload cap.
    // Fetching 30 days × all fields × all campaigns in one call triggers
    // "Please reduce the amount of data you're asking for".
    const buildWindows = (sinceStr: string, untilStr: string, chunkDays = 7) => {
      const out: Array<{ since: string; until: string }> = []
      const start = new Date(sinceStr)
      const end = new Date(untilStr)
      let cur = new Date(start)
      while (cur <= end) {
        const winEnd = new Date(cur)
        winEnd.setDate(winEnd.getDate() + chunkDays - 1)
        if (winEnd > end) winEnd.setTime(end.getTime())
        out.push({
          since: cur.toISOString().split('T')[0],
          until: winEnd.toISOString().split('T')[0],
        })
        cur = new Date(winEnd)
        cur.setDate(cur.getDate() + 1)
      }
      return out
    }

    const buildInsightsUrl = (winSince: string, winUntil: string) =>
      `https://graph.facebook.com/v21.0/${accountId}/insights?` +
      `fields=${fields}` +
      `&time_range={"since":"${winSince}","until":"${winUntil}"}` +
      `&time_increment=1` +
      `&level=campaign` +
      `&limit=200` +
      `&access_token=${connection.access_token}`

    // Fetch with exponential backoff to handle Meta rate limits (code 4, 17, 32, 613)
    const fetchWithRetry = async (url: string, label: string): Promise<any> => {
      const RATE_LIMIT_CODES = new Set([4, 17, 32, 613])
      let lastErr: any = null
      for (let attempt = 0; attempt < 4; attempt++) {
        const res = await fetch(url)
        const json = await res.json()
        if (!json.error) return json
        lastErr = json.error
        const isRateLimit = RATE_LIMIT_CODES.has(json.error.code) || json.error.is_transient
        if (!isRateLimit) return json
        const delay = Math.min(30000, 2000 * Math.pow(2, attempt)) + Math.floor(Math.random() * 500)
        console.warn(`${label} rate limited (code ${json.error.code}), retry ${attempt + 1} in ${delay}ms`)
        await new Promise(r => setTimeout(r, delay))
      }
      return { error: lastErr }
    }

    // Paginate insights per window, then merge
    const insightsRows: any[] = []
    let insightsErr: any = null
    const windows = buildWindows(since, until, 7)
    for (const w of windows) {
      let nextUrl: string | null = buildInsightsUrl(w.since, w.until)
      while (nextUrl) {
        const page: any = await fetchWithRetry(nextUrl, `insights ${w.since}..${w.until}`)
        if (page.error) { insightsErr = page.error; break }
        insightsRows.push(...(page.data || []))
        nextUrl = page.paging?.next || null
      }
      if (insightsErr) break
    }
    const insightsData = insightsErr ? { error: insightsErr } : { data: insightsRows }


    if (insightsData.error) {
      console.error('Facebook API error:', insightsData.error)
      const isRateLimit = [4, 17, 32, 613].includes(insightsData.error.code) || insightsData.error.is_transient
      const userMsg = isRateLimit
        ? 'Meta API rate limit reached. Please wait a few minutes and try syncing again.'
        : insightsData.error.message
      return new Response(JSON.stringify({ error: userMsg }), {
        status: isRateLimit ? 429 : 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Fetch statuses ONLY for the campaigns that appear in insights (batched by IDs)
    const campaignStatusMap: Record<string, { effective_status: string; objective: string }> = {}
    const uniqueIds = Array.from(new Set(insightsRows.map((r: any) => r.campaign_id).filter(Boolean)))
    for (let i = 0; i < uniqueIds.length; i += 50) {
      const batch = uniqueIds.slice(i, i + 50)
      const url = `https://graph.facebook.com/v21.0/?ids=${batch.join(',')}` +
        `&fields=id,effective_status,status,objective` +
        `&access_token=${connection.access_token}`
      const res: any = await fetchWithRetry(url, 'campaign-status')
      if (res.error) continue
      for (const id of batch) {
        const c = res[id]
        if (c) campaignStatusMap[id] = {
          effective_status: c.effective_status || c.status || 'UNKNOWN',
          objective: c.objective || '',
        }
      }
    }

    // Exact Meta action type for the Ads Manager "Orders Created" metric.
    const ORDERS_CREATED_ACTION_TYPE = 'onsite_conversion.messaging_order_created_v2'

    const rows = (insightsData.data || [])
      .map((row: any) => {
      const purchases = row.actions?.find((a: any) => a.action_type === 'purchase')
      const purchaseValue = row.action_values?.find((a: any) => a.action_type === 'purchase')
      const conversions = parseInt(purchases?.value || '0')
      const revenue = parseFloat(purchaseValue?.value || '0')
      const spend = parseFloat(row.spend || '0')
      const campaignInfo = campaignStatusMap[row.campaign_id] || {}

      const findAction = (type: string) =>
        parseInt(row.actions?.find((a: any) => a.action_type === type)?.value || '0')
      const ordersCreated = findAction(ORDERS_CREATED_ACTION_TYPE)

      return {
        workspace_id,
        platform: 'facebook',
        campaign_id: row.campaign_id,
        campaign_name: row.campaign_name,
        date: row.date_start,
        spend,
        impressions: parseInt(row.impressions || '0'),
        clicks: parseInt(row.clicks || '0'),
        conversions,
        revenue,
        source: 'api',
        objective: campaignInfo.objective || row.objective || null,
        effective_status: campaignInfo.effective_status || null,
        meta_raw: {
          orders_created: ordersCreated,
          reach: parseInt(row.reach || '0'),
          frequency: parseFloat(row.frequency || '0'),
          unique_clicks: parseInt(row.unique_clicks || '0'),
          ctr: parseFloat(row.ctr || '0'),
          unique_ctr: parseFloat(row.unique_ctr || '0'),
          cpc: parseFloat(row.cpc || '0'),
          cpm: parseFloat(row.cpm || '0'),
          cpp: parseFloat(row.cpp || '0'),
          actions: row.actions || [],
          action_values: row.action_values || [],
          cost_per_action_type: row.cost_per_action_type || [],
          unique_actions: row.unique_actions || [],
          cost_per_unique_action_type: row.cost_per_unique_action_type || [],
          website_purchase_roas: row.website_purchase_roas || [],
          purchase_roas: row.purchase_roas || [],
          inline_link_clicks: parseInt(row.inline_link_clicks || '0'),
          inline_link_click_ctr: parseFloat(row.inline_link_click_ctr || '0'),
          cost_per_inline_link_click: parseFloat(row.cost_per_inline_link_click || '0'),
          outbound_clicks: row.outbound_clicks || [],
          outbound_clicks_ctr: row.outbound_clicks_ctr || [],
          cost_per_outbound_click: row.cost_per_outbound_click || [],
          video_play_actions: row.video_play_actions || [],
          video_3_sec_watched_actions: row.video_play_actions || [],
          video_thruplay_watched_actions: row.video_thruplay_watched_actions || [],
          video_p25_watched_actions: row.video_p25_watched_actions || [],
          video_p50_watched_actions: row.video_p50_watched_actions || [],
          video_p75_watched_actions: row.video_p75_watched_actions || [],
          video_p100_watched_actions: row.video_p100_watched_actions || [],
          video_avg_time_watched_actions: row.video_avg_time_watched_actions || [],
          quality_ranking: row.quality_ranking || null,
          engagement_rate_ranking: row.engagement_rate_ranking || null,
          conversion_rate_ranking: row.conversion_rate_ranking || null,
        },
      }
    })

    if (rows.length > 0) {
      await supabase
        .from('ad_metrics')
        .delete()
        .eq('workspace_id', workspace_id)
        .eq('platform', 'facebook')
        .eq('source', 'api')
        .gte('date', since)
        .lte('date', until)

      const { error: insertError } = await supabase
        .from('ad_metrics')
        .insert(rows)

      if (insertError) {
        console.error('Insert error:', insertError)
        return new Response(JSON.stringify({ error: 'Failed to save metrics' }), {
          status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
    }

    return new Response(JSON.stringify({ success: true, rows_synced: rows.length }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Sync error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
