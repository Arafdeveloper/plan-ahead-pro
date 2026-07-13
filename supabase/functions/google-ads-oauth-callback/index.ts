import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

function requireEnv(name: string) {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing server configuration: ${name}`);
  return value;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const stateRaw = url.searchParams.get('state');
  const errParam = url.searchParams.get('error');

  const redirectBack = (params: Record<string, string>, returnUrl?: string) => {
    const base = returnUrl || 'https://id-preview--f667914a-4bd1-48df-bb69-ceb61f285f77.lovable.app/ads-performance';
    const u = new URL(base);
    Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
    return Response.redirect(u.toString(), 302);
  };

  let state: any = {};
  try { state = stateRaw ? JSON.parse(atob(stateRaw)) : {}; } catch { /**/ }

  if (errParam) return redirectBack({ google_error: errParam }, state.return_url);
  if (!code || !state.workspace_id) return redirectBack({ google_error: 'missing_code' }, state.return_url);

  try {
    const CLIENT_ID = requireEnv('GOOGLE_OAUTH_CLIENT_ID');
    const CLIENT_SECRET = requireEnv('GOOGLE_OAUTH_CLIENT_SECRET');
    const DEV_TOKEN = requireEnv('GOOGLE_ADS_DEVELOPER_TOKEN');
    const SUPABASE_URL = requireEnv('SUPABASE_URL');
    const REDIRECT = `${SUPABASE_URL}/functions/v1/google-ads-oauth-callback`;

    // Exchange code for tokens
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: REDIRECT,
        grant_type: 'authorization_code',
      }),
    });
    const tokens = await tokenRes.json();
    console.log('token exchange:', { has_refresh: !!tokens.refresh_token, error: tokens.error, desc: tokens.error_description });
    if (!tokens.refresh_token) throw new Error(tokens.error_description || tokens.error || 'no_refresh_token');

    // List accessible customers
    const custRes = await fetch('https://googleads.googleapis.com/v20/customers:listAccessibleCustomers', {
      headers: {
        Authorization: `Bearer ${tokens.access_token}`,
        'developer-token': DEV_TOKEN,
      },
    });
    const custJson = await custRes.json();
    console.log('listAccessibleCustomers status:', custRes.status, 'body:', JSON.stringify(custJson).slice(0, 500));
    const resourceNames: string[] = custJson.resourceNames || [];
    if (resourceNames.length === 0) {
      const apiErr = custJson.error?.message || custJson.error?.status || 'no_google_ads_accounts';
      throw new Error(apiErr);
    }
    const customerId = resourceNames[0].split('/')[1];

    // Fetch customer details
    let customerName = customerId;
    let currency = null;
    let timezone = null;
    try {
      const q = 'SELECT customer.descriptive_name, customer.currency_code, customer.time_zone FROM customer';
      const qRes = await fetch(`https://googleads.googleapis.com/v17/customers/${customerId}/googleAds:search`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokens.access_token}`,
          'developer-token': DEV_TOKEN,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: q }),
      });
      const qJson = await qRes.json();
      const row = qJson.results?.[0]?.customer;
      if (row) {
        customerName = row.descriptiveName || customerId;
        currency = row.currencyCode || null;
        timezone = row.timeZone || null;
      }
    } catch { /**/ }

    const admin = createClient(SUPABASE_URL, requireEnv('SUPABASE_SERVICE_ROLE_KEY'));
    const { error: upErr } = await admin.from('google_ads_connections').upsert({
      workspace_id: state.workspace_id,
      user_id: state.user_id,
      refresh_token: tokens.refresh_token,
      customer_id: customerId,
      customer_name: customerName,
      currency,
      timezone,
      status: 'active',
    }, { onConflict: 'workspace_id,customer_id' });
    if (upErr) throw upErr;

    return redirectBack({ google_connected: 'true' }, state.return_url);
  } catch (e) {
    return redirectBack({ google_error: (e as Error).message }, state.return_url);
  }
});
