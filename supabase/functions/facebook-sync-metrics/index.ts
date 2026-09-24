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

    // Slim field set for adset/ad level — Meta rejects the full 60+ field payload
    // at those levels with error code 1 / subcode 99 ("please reduce the amount of data").
    const slimFields = [
      'campaign_id','campaign_name','adset_id','adset_name','ad_id','ad_name',
      'spend','impressions','reach','frequency','cpm','cpc','ctr','clicks',
      'inline_link_clicks','actions','action_values',
      'purchase_roas','website_purchase_roas',
    ].join(',')

    const buildInsightsUrl = (
      winSince: string,
      winUntil: string,
      level: 'campaign' | 'adset' | 'ad' = 'campaign',
      limit = 200,
    ) =>
      `https://graph.facebook.com/v21.0/${accountId}/insights?` +
      `fields=${level === 'campaign' ? fields : slimFields}` +
      `&time_range={"since":"${winSince}","until":"${winUntil}"}` +
      `&time_increment=1` +
      `&level=${level}` +
      `&limit=${limit}` +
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

    // Run N async tasks with limited concurrency (avoid Meta rate limits).
    const runPool = async <T,>(items: T[], limit: number, worker: (item: T) => Promise<void>) => {
      let idx = 0
      const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
        while (idx < items.length) {
          const i = idx++
          await worker(items[i])
        }
      })
      await Promise.all(runners)
    }

    const isTooMuchData = (e: any) =>
      e && (e.code === 1 || e.error_subcode === 99 || /reduce the amount of data/i.test(e.message || ''))

    const splitWindow = (w: { since: string; until: string }) => {
      const s = new Date(w.since), u = new Date(w.until)
      const days = Math.round((u.getTime() - s.getTime()) / 86400000)
      if (days < 1) return null
      const mid = new Date(s); mid.setDate(mid.getDate() + Math.floor(days / 2))
      const mid2 = new Date(mid); mid2.setDate(mid2.getDate() + 1)
      const f = (d: Date) => d.toISOString().split('T')[0]
      return [{ since: w.since, until: f(mid) }, { since: f(mid2), until: w.until }]
    }

    // Adaptive: on "reduce the amount of data", split the date window, then shrink page size.
    const fetchWindowPages = async (
      w: { since: string; until: string },
      level: 'campaign' | 'adset' | 'ad',
      limit: number,
      sink: any[],
      label: string,
    ): Promise<any | null> => {
      const local: any[] = []
      let nextUrl: string | null = buildInsightsUrl(w.since, w.until, level, limit)
      while (nextUrl) {
        const page: any = await fetchWithRetry(nextUrl, `${label} ${w.since}..${w.until}`)
        if (page.error) {
          if (isTooMuchData(page.error)) {
            const halves = splitWindow(w)
            if (halves) {
              for (const h of halves) {
                const err = await fetchWindowPages(h, level, limit, sink, label)
                if (err) return err
              }
              return null
            }
            if (limit > 10) return fetchWindowPages(w, level, Math.max(10, Math.floor(limit / 3)), sink, label)
          }
          return page.error
        }
        local.push(...(page.data || []))
        nextUrl = page.paging?.next || null
      }
      sink.push(...local)
      return null
    }

    // Paginate insights per window in parallel, then merge
    const insightsRows: any[] = []
    let insightsErr: any = null
    const windows = buildWindows(since, until, 7)
    await runPool(windows, 4, async (w) => {
      if (insightsErr) return
      const err = await fetchWindowPages(w, 'campaign', 200, insightsRows, 'insights')
      if (err) insightsErr = err
    })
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

    // Fetch full campaign settings (status, objective, budget, bid strategy, schedule)
    const campaignStatusMap: Record<string, any> = {}
    const uniqueIds = Array.from(new Set(insightsRows.map((r: any) => r.campaign_id).filter(Boolean)))
    for (let i = 0; i < uniqueIds.length; i += 50) {
      const batch = uniqueIds.slice(i, i + 50)
      const url = `https://graph.facebook.com/v21.0/?ids=${batch.join(',')}` +
        `&fields=id,effective_status,status,objective,buying_type,bid_strategy,` +
        `daily_budget,lifetime_budget,start_time,stop_time` +
        `&access_token=${connection.access_token}`
      const res: any = await fetchWithRetry(url, 'campaign-status')
      if (res.error) continue
      for (const id of batch) {
        const c = res[id]
        if (c) campaignStatusMap[id] = {
          effective_status: c.effective_status || c.status || 'UNKNOWN',
          objective: c.objective || '',
          buying_type: c.buying_type || null,
          bid_strategy: c.bid_strategy || null,
          // Meta returns budgets in cents of account currency
          daily_budget: c.daily_budget ? parseFloat(c.daily_budget) / 100 : null,
          lifetime_budget: c.lifetime_budget ? parseFloat(c.lifetime_budget) / 100 : null,
          start_time: c.start_time || null,
          stop_time: c.stop_time || null,
        }
      }
    }

    // Exact Meta action type for the Ads Manager "Orders Created" metric.
    const ORDERS_CREATED_ACTION_TYPE = 'onsite_conversion.messaging_order_created_v2'

    const mapRow = (row: any, level: 'campaign' | 'adset' | 'ad') => {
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
        account_id: accountId,
        platform: 'facebook',
        level,
        campaign_id: row.campaign_id,
        campaign_name: row.campaign_name,
        adset_id: row.adset_id || null,
        adset_name: row.adset_name || null,
        ad_id: row.ad_id || null,
        ad_name: row.ad_name || null,
        date: row.date_start,
        spend,
        impressions: parseInt(row.impressions || '0'),
        clicks: parseInt(row.clicks || '0'),
        conversions,
        revenue,
        source: 'api',
        objective: campaignInfo.objective || row.objective || null,
        effective_status: campaignInfo.effective_status || null,
        bid_strategy: campaignInfo.bid_strategy || null,
        buying_type: campaignInfo.buying_type || null,
        daily_budget: level === 'campaign' ? campaignInfo.daily_budget : null,
        lifetime_budget: level === 'campaign' ? campaignInfo.lifetime_budget : null,
        start_time: level === 'campaign' ? campaignInfo.start_time : null,
        stop_time: level === 'campaign' ? campaignInfo.stop_time : null,
        meta_raw: { ...row, orders_created: ordersCreated },
      }
    }

    const rows = (insightsData.data || []).map((r: any) => mapRow(r, 'campaign'))

    // Fetch adset + ad insights in parallel windows
    const adsetWindows = buildWindows(since, until, 3)
    const adsetRows: any[] = []
    const adWindows = buildWindows(since, until, 3)
    const adRows: any[] = []

    await Promise.all([
      runPool(adsetWindows, 4, async (w) => {
        const err = await fetchWindowPages(w, 'adset', 100, adsetRows, 'adset')
        if (err) console.warn('adset error', err)
      }),
      runPool(adWindows, 4, async (w) => {
        const err = await fetchWindowPages(w, 'ad', 50, adRows, 'ad')
        if (err) console.warn('ad error', err)
      }),
    ])

    // Fetch creative thumbnails for ads in parallel batches
    const adIds = Array.from(new Set(adRows.map((r: any) => r.ad_id).filter(Boolean)))
    const thumbMap: Record<string, string> = {}
    const thumbBatches: string[][] = []
    for (let i = 0; i < adIds.length; i += 50) thumbBatches.push(adIds.slice(i, i + 50))
    await runPool(thumbBatches, 4, async (batch) => {
      const url = `https://graph.facebook.com/v21.0/?ids=${batch.join(',')}` +
        `&fields=id,creative{thumbnail_url}&access_token=${connection.access_token}`
      const res: any = await fetchWithRetry(url, 'ad-thumbs')
      if (res.error) return
      for (const id of batch) {
        const c = res[id]
        if (c?.creative?.thumbnail_url) thumbMap[id] = c.creative.thumbnail_url
      }
    })

    const adsetMapped = adsetRows.map((r: any) => mapRow(r, 'adset'))
    const adMapped = adRows.map((r: any) => ({
      ...mapRow(r, 'ad'),
      creative_thumb_url: thumbMap[r.ad_id] || null,
    }))

    const allRows = [...rows, ...adsetMapped, ...adMapped]

    if (allRows.length > 0) {
      await supabase
        .from('ad_metrics')
        .delete()
        .eq('workspace_id', workspace_id)
        .eq('platform', 'facebook')
        .eq('source', 'api')
        .gte('date', since)
        .lte('date', until)

      // Insert in chunks to avoid payload size limits
      for (let i = 0; i < allRows.length; i += 500) {
        const chunk = allRows.slice(i, i + 500)
        const { error: insertError } = await supabase.from('ad_metrics').insert(chunk)
        if (insertError) {
          console.error('Insert error:', insertError)
          return new Response(JSON.stringify({ error: 'Failed to save metrics' }), {
            status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          })
        }
      }
    }

    return new Response(JSON.stringify({ success: true, rows_synced: allRows.length, campaigns: rows.length, adsets: adsetMapped.length, ads: adMapped.length }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Sync error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
