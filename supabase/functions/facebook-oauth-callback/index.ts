import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const FACEBOOK_APP_ID = '2741984079502937'
const FALLBACK_FRONTEND_URL = 'https://id-preview--f667914a-4bd1-48df-bb69-ceb61f285f77.lovable.app'
const DEFAULT_RETURN_PATH = '/ads'

type OAuthState = {
  workspace_id: string
  user_id: string
  purpose?: 'ads' | 'combined' | 'social'
  frontend_url?: string
  return_path?: string
}

const normalizeFrontendUrl = (value?: string | null) => value?.replace(/\/$/, '') || FALLBACK_FRONTEND_URL

const normalizeReturnPath = (value?: string | null) => {
  if (!value) return DEFAULT_RETURN_PATH
  return value.startsWith('/') ? value : `/${value}`
}

const buildFrontendRedirect = (
  frontendUrl: string,
  returnPath: string,
  params: Record<string, string>,
) => {
  const redirectUrl = new URL(normalizeReturnPath(returnPath), `${normalizeFrontendUrl(frontendUrl)}/`)

  for (const [key, value] of Object.entries(params)) {
    redirectUrl.searchParams.set(key, value)
  }

  return redirectUrl.toString()
}

Deno.serve(async (req) => {
  try {
    const url = new URL(req.url)
    const code = url.searchParams.get('code')
    const stateParam = url.searchParams.get('state')
    const errorParam = url.searchParams.get('error')

    let state: OAuthState | null = null
    let frontendUrl = FALLBACK_FRONTEND_URL
    let returnPath = DEFAULT_RETURN_PATH

    if (stateParam) {
      try {
        const parsedState = JSON.parse(atob(decodeURIComponent(stateParam))) as OAuthState
        if (!parsedState.workspace_id) throw new Error('Missing workspace_id')

        state = parsedState
        frontendUrl = normalizeFrontendUrl(parsedState.frontend_url)
        returnPath = normalizeReturnPath(parsedState.return_path)
      } catch {
        return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, { fb_error: 'invalid_state' }), 302)
      }
    }

    if (errorParam) {
      console.error('Facebook OAuth error:', errorParam)
      return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, { fb_error: errorParam }), 302)
    }

    if (!code || !state) {
      return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, { fb_error: 'missing_params' }), 302)
    }

    const FACEBOOK_APP_SECRET = Deno.env.get('FACEBOOK_APP_SECRET')
    if (!FACEBOOK_APP_SECRET) {
      console.error('FACEBOOK_APP_SECRET not configured')
      return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, { fb_error: 'server_config' }), 302)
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
      return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, { fb_error: 'token_exchange' }), 302)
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

    // Store connection using service role
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const expiresAt = finalExpiry
      ? new Date(Date.now() + finalExpiry * 1000).toISOString()
      : null

    // === SOCIAL purpose: store Facebook Pages into social_accounts ===
    if (state.purpose === 'social') {
      const pagesRes = await fetch(
        `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,followers_count,fan_count&access_token=${finalToken}`
      )
      const pagesData = await pagesRes.json()
      const pages = pagesData.data ?? []

      if (pages.length === 0) {
        return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, { fb_error: 'no_pages' }), 302)
      }

      // Clear previous Facebook social account for this workspace
      await supabase
        .from('social_accounts')
        .delete()
        .eq('workspace_id', state.workspace_id)
        .eq('platform', 'facebook')

      const rows: any[] = []
      for (const p of pages) {
        rows.push({
          workspace_id: state.workspace_id,
          platform: 'facebook',
          account_name: p.name,
          account_id: p.id,
          access_token: p.access_token ?? finalToken,
          followers: p.followers_count ?? p.fan_count ?? 0,
          is_connected: true,
          connected_at: new Date().toISOString(),
        })
      }

      const { error: insertErr } = await supabase.from('social_accounts').insert(rows)
      if (insertErr) {
        console.error('social_accounts insert error:', insertErr)
        return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, { fb_error: 'db_error' }), 302)
      }

      return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, { fb_connected: 'true' }), 302)
    }

    // === INSTAGRAM purpose: pull IG business accounts linked to Pages ===
    if (state.purpose === 'instagram') {
      const pagesRes = await fetch(
        `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,instagram_business_account{id,username,followers_count,profile_picture_url}&access_token=${finalToken}`
      )
      const pagesData = await pagesRes.json()
      const pages = pagesData.data ?? []
      const igRows: any[] = []
      for (const p of pages) {
        const ig = p.instagram_business_account
        if (!ig?.id) continue
        igRows.push({
          workspace_id: state.workspace_id,
          platform: 'instagram',
          account_name: ig.username ? `@${ig.username}` : 'Instagram',
          account_id: ig.id,
          access_token: p.access_token ?? finalToken,
          followers: ig.followers_count ?? 0,
          is_connected: true,
          connected_at: new Date().toISOString(),
        })
      }

      if (igRows.length === 0) {
        return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, { fb_error: 'no_instagram' }), 302)
      }

      await supabase
        .from('social_accounts')
        .delete()
        .eq('workspace_id', state.workspace_id)
        .eq('platform', 'instagram')

      const { error: insertErr } = await supabase.from('social_accounts').insert(igRows)
      if (insertErr) {
        console.error('instagram insert error:', insertErr)
        return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, { fb_error: 'db_error' }), 302)
      }
      return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, { fb_connected: 'true' }), 302)
    }

    // === ADS / COMBINED purpose: original flow ===
    const accountsRes = await fetch(
      `https://graph.facebook.com/v21.0/me/adaccounts?fields=name,account_id&access_token=${finalToken}`
    )
    const accountsData = await accountsRes.json()

    const firstAccount = accountsData.data?.[0]
    const accountName = firstAccount?.name || 'Facebook Ads'
    const accountId = firstAccount?.account_id || firstAccount?.id || null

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
      return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, { fb_error: 'db_error' }), 302)
    }

    return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, { fb_connected: 'true' }), 302)
  } catch (error) {
    console.error('Callback error:', error)
    return new Response('Internal error', { status: 500 })
  }
})
