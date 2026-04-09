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
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabaseUser = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_PUBLISHABLE_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )

    const { data: { user }, error: userError } = await supabaseUser.auth.getUser()
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const { workspace_id } = await req.json()
    if (!workspace_id) {
      return new Response(JSON.stringify({ error: 'workspace_id required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Use service role to read connection (has access_token)
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Verify user is workspace member
    const { data: membership } = await supabase
      .from('workspace_members')
      .select('id')
      .eq('workspace_id', workspace_id)
      .eq('user_id', user.id)
      .maybeSingle()

    if (!membership) {
      return new Response(JSON.stringify({ error: 'Not a workspace member' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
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
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Fetch campaigns from last 30 days
    const today = new Date()
    const thirtyDaysAgo = new Date(today)
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const since = thirtyDaysAgo.toISOString().split('T')[0]
    const until = today.toISOString().split('T')[0]

    const accountId = connection.account_id?.startsWith('act_')
      ? connection.account_id
      : `act_${connection.account_id}`

    const insightsUrl = `https://graph.facebook.com/v21.0/${accountId}/insights?` +
      `fields=campaign_id,campaign_name,spend,impressions,clicks,actions,action_values,ctr,cpc` +
      `&time_range={"since":"${since}","until":"${until}"}` +
      `&time_increment=1` +
      `&level=campaign` +
      `&limit=500` +
      `&access_token=${connection.access_token}`

    const insightsRes = await fetch(insightsUrl)
    const insightsData = await insightsRes.json()

    if (insightsData.error) {
      console.error('Facebook API error:', insightsData.error)
      return new Response(JSON.stringify({ error: insightsData.error.message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const rows = (insightsData.data || []).map((row: any) => {
      const purchases = row.actions?.find((a: any) => a.action_type === 'purchase')
      const purchaseValue = row.action_values?.find((a: any) => a.action_type === 'purchase')
      const conversions = parseInt(purchases?.value || '0')
      const revenue = parseFloat(purchaseValue?.value || '0')
      const spend = parseFloat(row.spend || '0')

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
      }
    })

    if (rows.length > 0) {
      // Delete existing API-sourced data for this date range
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
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
    }

    return new Response(JSON.stringify({ success: true, rows_synced: rows.length }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Sync error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
