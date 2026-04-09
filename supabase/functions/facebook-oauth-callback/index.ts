import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const FACEBOOK_APP_ID = '2741984079502937'

Deno.serve(async (req) => {
  try {
    const url = new URL(req.url)
    const code = url.searchParams.get('code')
    const stateParam = url.searchParams.get('state')
    const errorParam = url.searchParams.get('error')

    // Base redirect URL (frontend)
    const frontendUrl = Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '').replace('https://vwcrqqwbxgpazfpdidfp', 'https://id-preview--f667914a-4bd1-48df-bb69-ceb61f285f77.lovable.app') || 'http://localhost:5173'

    if (errorParam) {
      console.error('Facebook OAuth error:', errorParam)
      return Response.redirect(`${frontendUrl}/ads?fb_error=${encodeURIComponent(errorParam)}`, 302)
    }

    if (!code || !stateParam) {
      return Response.redirect(`${frontendUrl}/ads?fb_error=missing_params`, 302)
    }

    const FACEBOOK_APP_SECRET = Deno.env.get('FACEBOOK_APP_SECRET')
    if (!FACEBOOK_APP_SECRET) {
      console.error('FACEBOOK_APP_SECRET not configured')
      return Response.redirect(`${frontendUrl}/ads?fb_error=server_config`, 302)
    }

    // Parse state
    let state: { workspace_id: string; user_id: string }
    try {
      state = JSON.parse(atob(decodeURIComponent(stateParam)))
    } catch {
      return Response.redirect(`${frontendUrl}/ads?fb_error=invalid_state`, 302)
    }

    // Exchange code for access token
    const redirectUri = `${Deno.env.get('SUPABASE_URL')}/functions/v1/facebook-oauth-callback`
    const tokenUrl = `https://graph.facebook.com/v21.0/oauth/access_token?` +
      `client_id=${FACEBOOK_APP_ID}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&client_secret=${FACEBOOK_APP_SECRET}` +
      `&code=${code}`

    const tokenRes = await fetch(tokenUrl)
    const tokenData = await tokenRes.json()

    if (tokenData.error) {
      console.error('Token exchange error:', tokenData.error)
      return Response.redirect(`${frontendUrl}/ads?fb_error=token_exchange`, 302)
    }

    const { access_token, expires_in } = tokenData

    // Exchange for long-lived token
    const longLivedUrl = `https://graph.facebook.com/v21.0/oauth/access_token?` +
      `grant_type=fb_exchange_token` +
      `&client_id=${FACEBOOK_APP_ID}` +
      `&client_secret=${FACEBOOK_APP_SECRET}` +
      `&fb_exchange_token=${access_token}`

    const longLivedRes = await fetch(longLivedUrl)
    const longLivedData = await longLivedRes.json()

    const finalToken = longLivedData.access_token || access_token
    const finalExpiry = longLivedData.expires_in || expires_in

    // Get ad accounts
    const accountsRes = await fetch(
      `https://graph.facebook.com/v21.0/me/adaccounts?fields=name,account_id&access_token=${finalToken}`
    )
    const accountsData = await accountsRes.json()

    const firstAccount = accountsData.data?.[0]
    const accountName = firstAccount?.name || 'Facebook Ads'
    const accountId = firstAccount?.account_id || firstAccount?.id || null

    // Store connection using service role
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const expiresAt = finalExpiry
      ? new Date(Date.now() + finalExpiry * 1000).toISOString()
      : null

    // Upsert: delete existing facebook connection for this workspace, then insert
    await supabase
      .from('ad_connections')
      .delete()
      .eq('workspace_id', state.workspace_id)
      .eq('platform', 'facebook')

    const { error: insertError } = await supabase
      .from('ad_connections')
      .insert({
        workspace_id: state.workspace_id,
        platform: 'facebook',
        access_token: finalToken,
        account_id: accountId,
        account_name: accountName,
        expires_at: expiresAt,
      })

    if (insertError) {
      console.error('DB insert error:', insertError)
      return Response.redirect(`${frontendUrl}/ads?fb_error=db_error`, 302)
    }

    return Response.redirect(`${frontendUrl}/ads?fb_connected=true`, 302)
  } catch (error) {
    console.error('Callback error:', error)
    return new Response('Internal error', { status: 500 })
  }
})
