import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

function requireEnv(name: string) {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing server configuration: ${name}`);
  return value;
}

async function refreshAccessToken(refresh_token: string) {
  const CLIENT_ID = requireEnv('GOOGLE_OAUTH_CLIENT_ID');
  const CLIENT_SECRET = requireEnv('GOOGLE_OAUTH_CLIENT_SECRET');
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      refresh_token,
      grant_type: 'refresh_token',
    }),
  });
  const j = await res.json();
  if (!j.access_token) throw new Error(j.error_description || 'refresh_failed');
  return j.access_token as string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const SUPABASE_URL = requireEnv('SUPABASE_URL');
    const SUPABASE_ANON_KEY = requireEnv('SUPABASE_ANON_KEY');
    const SERVICE_ROLE_KEY = requireEnv('SUPABASE_SERVICE_ROLE_KEY');
    const DEV_TOKEN = requireEnv('GOOGLE_ADS_DEVELOPER_TOKEN');

    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: claims, error: cErr } = await supabase.auth.getClaims(authHeader.replace('Bearer ', ''));
    if (cErr || !claims?.claims) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    const { workspace_id, days = 30 } = await req.json();
    if (!workspace_id) throw new Error('workspace_id required');

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const { data: conn } = await admin.from('google_ads_connections').select('*').eq('workspace_id', workspace_id).eq('status', 'active').maybeSingle();
    if (!conn) throw new Error('no_google_connection');

    const accessToken = await refreshAccessToken(conn.refresh_token);

    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days);
    const fmt = (d: Date) => d.toISOString().slice(0, 10);

    const gaql = `
      SELECT
        campaign.id, campaign.name, campaign.status, campaign.advertising_channel_type,
        segments.date,
        metrics.impressions, metrics.clicks, metrics.cost_micros,
        metrics.conversions, metrics.conversions_value,
        metrics.ctr, metrics.average_cpc, metrics.search_impression_share
      FROM campaign
      WHERE segments.date BETWEEN '${fmt(startDate)}' AND '${fmt(endDate)}'
    `;

    const headers: Record<string, string> = {
      Authorization: `Bearer ${accessToken}`,
      'developer-token': DEV_TOKEN,
      'Content-Type': 'application/json',
    };
    if (conn.login_customer_id) headers['login-customer-id'] = conn.login_customer_id;

    const res = await fetch(`https://googleads.googleapis.com/v20/customers/${conn.customer_id}/googleAds:search`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query: gaql, pageSize: 10000 }),
    });
    const json = await res.json();
    if (json.error) throw new Error(json.error.message || 'google_ads_api_error');
    const results = json.results || [];

    // Wipe google rows for this range then insert
    await admin.from('ad_metrics')
      .delete()
      .eq('workspace_id', workspace_id)
      .eq('platform', 'google')
      .gte('date', fmt(startDate))
      .lte('date', fmt(endDate));

    const rows = results.map((r: any) => {
      const c = r.campaign || {};
      const m = r.metrics || {};
      const s = r.segments || {};
      const spend = Number(m.costMicros || 0) / 1_000_000;
      const conv = Number(m.conversions || 0);
      const clicks = Number(m.clicks || 0);
      const impressions = Number(m.impressions || 0);
      const revenue = Number(m.conversionsValue || 0);
      return {
        workspace_id,
        account_id: conn.customer_id ? String(conn.customer_id) : null,
        platform: 'google',
        source: 'google_ads_api',
        level: 'campaign',
        date: s.date,
        campaign_id: String(c.id ?? ''),
        campaign_name: c.name || null,
        effective_status: c.status || null,
        objective: c.advertisingChannelType || null,
        impressions,
        clicks,
        spend,
        conversions: conv,
        revenue,
        conversions_value: revenue,
        ctr: impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(4)) : null,
        cpa: conv > 0 ? Number((spend / conv).toFixed(2)) : null,
        roas: spend > 0 ? Number((revenue / spend).toFixed(4)) : null,
        average_cpc: Number(m.averageCpc || 0) / 1_000_000 || null,
        search_impression_share: m.searchImpressionShare ? Number(m.searchImpressionShare) : null,
        meta_raw: r,
      };
    }).filter((r: any) => r.date && r.campaign_id);

    if (rows.length > 0) {
      const { error: insErr } = await admin.from('ad_metrics').insert(rows);
      if (insErr) throw insErr;
    }

    await admin.from('google_ads_connections').update({ last_sync_at: new Date().toISOString() }).eq('id', conn.id);

    return new Response(JSON.stringify({ rows_synced: rows.length }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
