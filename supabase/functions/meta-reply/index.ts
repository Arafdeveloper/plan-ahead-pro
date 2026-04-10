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

    const { platform, recipient_id, message, workspace_id, page_id } = await req.json()

    if (!platform || !recipient_id || !message || !workspace_id) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const serviceClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Try page-specific token first, then fall back to ad_connections token
    let accessToken: string | null = null

    if (page_id) {
      const { data: pageData } = await serviceClient
        .from('connected_pages')
        .select('access_token')
        .eq('workspace_id', workspace_id)
        .eq('page_id', page_id)
        .maybeSingle()
      accessToken = pageData?.access_token || null
    }

    if (!accessToken) {
      const { data: conn } = await serviceClient
        .from('ad_connections')
        .select('access_token')
        .eq('workspace_id', workspace_id)
        .eq('platform', 'facebook')
        .maybeSingle()
      accessToken = conn?.access_token || null
    }

    if (!accessToken) {
      return new Response(JSON.stringify({ error: 'No Facebook connection found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    if (platform === 'whatsapp') {
      return new Response(JSON.stringify({ error: 'WhatsApp replies require additional setup' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    if (platform !== 'facebook' && platform !== 'instagram') {
      return new Response(JSON.stringify({ error: 'Unsupported platform' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const apiUrl = `https://graph.facebook.com/v21.0/me/messages?access_token=${accessToken}`
    const body = {
      recipient: { id: recipient_id },
      message: { text: message },
    }

    const fbRes = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    const fbData = await fbRes.json()

    if (fbData.error) {
      console.error('Meta API error:', fbData.error)
      return new Response(JSON.stringify({ error: fbData.error.message }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Insert outbound message into DB
    await serviceClient.from('social_conversations').insert({
      workspace_id,
      platform,
      sender_id: recipient_id,
      sender_name: 'You',
      message,
      direction: 'outbound',
      is_read: true,
      page_id: page_id || null,
    })

    return new Response(JSON.stringify({ success: true, message_id: fbData.message_id }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Reply error:', error)
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
