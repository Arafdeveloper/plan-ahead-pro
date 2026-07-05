import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const FACEBOOK_APP_ID = '2741984079502937'
const FALLBACK_FRONTEND_URL = 'https://id-preview--f667914a-4bd1-48df-bb69-ceb61f285f77.lovable.app'
const DEFAULT_RETURN_PATH = '/ads'

type OAuthState = {
  workspace_id: string
  user_id: string
  purpose?: 'ads' | 'combined' | 'social' | 'instagram'
  frontend_url?: string
  return_path?: string
}

const graphGet = async (url: string, context: string) => {
  const res = await fetch(url)
  const data = await res.json()
  if (data?.error) {
    console.error(`${context} Graph API error:`, data.error)
  }
  return data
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

const syncSocialAccounts = async (
  supabase: any,
  workspaceId: string,
  platform: 'facebook' | 'instagram',
  rows: any[],
) => {
  const { data: existingRows, error: existingError } = await supabase
    .from('social_accounts')
    .select('id,account_id')
    .eq('workspace_id', workspaceId)
    .eq('platform', platform)

  if (existingError) return existingError

  const existingByAccountId = new Map(
    (existingRows ?? [])
      .filter((row: any) => row.account_id)
      .map((row: any) => [String(row.account_id), row.id])
  )

  const inserts: any[] = []
  for (const row of rows) {
    const existingId = row.account_id ? existingByAccountId.get(String(row.account_id)) : null
    if (existingId) {
      const { error } = await supabase
        .from('social_accounts')
        .update(row)
        .eq('id', existingId)
      if (error) return error
    } else {
      inserts.push(row)
    }
  }

  if (inserts.length > 0) {
    const { error } = await supabase.from('social_accounts').insert(inserts)
    if (error) return error
  }

  return null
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
      const pagesData = await graphGet(
        `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,followers_count,fan_count&access_token=${finalToken}`,
        'facebook pages'
      )
      const pages = pagesData.data ?? []

      if (pages.length === 0) {
        return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, { fb_error: 'no_pages' }), 302)
      }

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

      const insertErr = await syncSocialAccounts(supabase, state.workspace_id, 'facebook', rows)
      if (insertErr) {
        console.error('social_accounts insert error:', insertErr)
        return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, { fb_error: 'db_error' }), 302)
      }

      const params: Record<string, string> = { fb_connected: 'true' }
      if (pages.length > 1) { params.select = 'fb'; params.count = String(pages.length) }
      return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, params), 302)
    }

    // === INSTAGRAM purpose: pull IG business accounts linked to Pages ===
    if (state.purpose === 'instagram') {
      const permissionsData = await graphGet(
        `https://graph.facebook.com/v21.0/me/permissions?access_token=${finalToken}`,
        'instagram permissions'
      )
      const grantedPermissions = new Set(
        (permissionsData.data ?? [])
          .filter((permission: any) => permission.status === 'granted')
          .map((permission: any) => permission.permission)
      )

      if (!grantedPermissions.has('instagram_basic')) {
        console.error('instagram_basic permission was not granted')
        return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, { fb_error: 'instagram_permission_missing' }), 302)
      }

      const pagesData = await graphGet(
        `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,fan_count,picture{url},instagram_business_account{id,username,followers_count,profile_picture_url}&limit=100&access_token=${finalToken}`,
        'instagram pages'
      )
      const pages = pagesData.data ?? []
      const igRows: any[] = []
      for (const p of pages) {
        const pageToken = p.access_token ?? finalToken
        let ig = p.instagram_business_account

        if (!ig?.id) {
          const pageData = await graphGet(
            `https://graph.facebook.com/v21.0/${p.id}?fields=instagram_business_account{id,username,followers_count,profile_picture_url}&access_token=${pageToken}`,
            `instagram page ${p.id}`
          )
          ig = pageData.instagram_business_account
        }

        if (!ig?.id) continue
        igRows.push({
          workspace_id: state.workspace_id,
          platform: 'instagram',
          account_name: ig.username ? `@${ig.username}` : 'Instagram',
          account_id: p.id,
          access_token: pageToken,
          followers: ig.followers_count ?? 0,
          is_connected: true,
          connected_at: new Date().toISOString(),
        })

        await supabase
          .from('connected_pages')
          .upsert({
            workspace_id: state.workspace_id,
            page_id: p.id,
            page_name: p.name,
            page_picture_url: p.picture?.data?.url ?? null,
            platform: 'facebook',
            access_token: pageToken,
            fan_count: p.fan_count ?? null,
            is_active: true,
          }, { onConflict: 'workspace_id,page_id' })
      }

      if (igRows.length === 0) {
        console.error('No linked Instagram Business/Creator account found on returned Facebook Pages')
        return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, { fb_error: 'no_instagram' }), 302)
      }

      const insertErr = await syncSocialAccounts(supabase, state.workspace_id, 'instagram', igRows)
      if (insertErr) {
        console.error('instagram insert error:', insertErr)
        return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, { fb_error: 'db_error' }), 302)
      }
      const params: Record<string, string> = { ig_connected: 'true' }
      if (igRows.length > 1) { params.select = 'ig'; params.count = String(igRows.length) }
      return Response.redirect(buildFrontendRedirect(frontendUrl, returnPath, params), 302)
    }

    // === ADS / COMBINED purpose: original flow ===
    const accountsData = await graphGet(
      `https://graph.facebook.com/v21.0/me/adaccounts?fields=name,account_id&access_token=${finalToken}`,
      'facebook ad accounts'
    )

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
