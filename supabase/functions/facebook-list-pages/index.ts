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

    const { workspace_id } = await req.json()
    if (!workspace_id) {
      return new Response(JSON.stringify({ error: 'workspace_id required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const serviceClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Get the Facebook connection access token
    const { data: conn } = await serviceClient
      .from('ad_connections')
      .select('access_token')
      .eq('workspace_id', workspace_id)
      .eq('platform', 'facebook')
      .maybeSingle()

    if (!conn?.access_token) {
      return new Response(JSON.stringify({ error: 'No Facebook connection found', pages: [] }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Fetch pages from Facebook Graph API
    const fbRes = await fetch(
      `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,picture{url},access_token,fan_count&access_token=${conn.access_token}`
    )
    const fbData = await fbRes.json()

    if (fbData.error) {
      console.error('Facebook API error:', fbData.error)
      return new Response(JSON.stringify({ error: fbData.error.message, pages: [] }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const pages = (fbData.data || []).map((p: any) => ({
      id: p.id,
      name: p.name,
      picture_url: p.picture?.data?.url || null,
      access_token: p.access_token,
      fan_count: p.fan_count || null,
    }))

    // Upsert pages into connected_pages table
    for (const page of pages) {
      await serviceClient
        .from('connected_pages')
        .upsert({
          workspace_id,
          page_id: page.id,
          page_name: page.name,
          page_picture_url: page.picture_url,
          platform: 'facebook',
          access_token: page.access_token,
          fan_count: page.fan_count,
          is_active: true,
        }, { onConflict: 'workspace_id,page_id' })
    }

    // Return pages without access tokens
    const safePages = pages.map((p: any) => ({
      id: p.id,
      name: p.name,
      picture_url: p.picture_url,
    }))

    return new Response(JSON.stringify({ pages: safePages }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
