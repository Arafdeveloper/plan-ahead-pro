import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const FACEBOOK_APP_ID = '2741984079502937'

const getFrontendUrl = (req: Request) => {
  const origin = req.headers.get('origin')
  if (origin) return origin.replace(/\/$/, '')

  const referer = req.headers.get('referer')
  if (!referer) return null

  try {
    return new URL(referer).origin
  } catch {
    return null
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Verify user is authenticated
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Not authenticated' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )

    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Get workspace_id and requested permission set from request
    const { workspace_id, purpose } = await req.json()
    if (!workspace_id) {
      return new Response(JSON.stringify({ error: 'workspace_id is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const frontendUrl = getFrontendUrl(req)
    if (!frontendUrl) {
      return new Response(JSON.stringify({ error: 'Unable to determine app URL' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Build Facebook OAuth URL
    const redirectUri = `${Deno.env.get('SUPABASE_URL')}/functions/v1/facebook-oauth-callback`
    const requestedPurpose =
      purpose === 'ads' ? 'ads'
      : purpose === 'social' ? 'social'
      : purpose === 'instagram' ? 'instagram'
      : 'combined'
    const returnPath =
      requestedPurpose === 'ads' ? '/ads'
      : requestedPurpose === 'social' || requestedPurpose === 'instagram' ? '/social-media'
      : '/social-leads'
    const state = btoa(JSON.stringify({
      workspace_id,
      user_id: user.id,
      purpose: requestedPurpose,
      frontend_url: frontendUrl,
      return_path: returnPath,
    }))
    const scopes =
      requestedPurpose === 'ads'
        ? 'ads_read,ads_management,business_management'
        : requestedPurpose === 'social'
        ? 'pages_show_list,pages_read_engagement'
        : requestedPurpose === 'instagram'
        ? 'instagram_basic,pages_show_list,pages_read_engagement,business_management'
        : 'ads_read,ads_management,business_management,pages_show_list,pages_read_engagement'
    const authType = requestedPurpose === 'instagram' ? '&auth_type=rerequest' : ''

    const authUrl = `https://www.facebook.com/v21.0/dialog/oauth?` +
      `client_id=${FACEBOOK_APP_ID}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&state=${encodeURIComponent(state)}` +
      `&scope=${encodeURIComponent(scopes)}` +
      `&response_type=code` +
      authType

    return new Response(JSON.stringify({ url: authUrl }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Facebook OAuth error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
