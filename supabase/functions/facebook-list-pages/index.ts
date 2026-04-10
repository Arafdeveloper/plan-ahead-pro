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

    const accessToken = conn.access_token

    // Collect all pages from multiple sources
    const allPagesMap = new Map<string, any>()

    // Source 1: /me/accounts (pages where user has a role)
    try {
      const meRes = await fetch(
        `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,picture{url},access_token,fan_count&limit=100&access_token=${accessToken}`
      )
      const meData = await meRes.json()
      console.log(`/me/accounts returned ${meData.data?.length || 0} pages`)
      
      if (meData.data) {
        for (const p of meData.data) {
          allPagesMap.set(p.id, {
            id: p.id,
            name: p.name,
            picture_url: p.picture?.data?.url || null,
            access_token: p.access_token,
            fan_count: p.fan_count || null,
          })
        }
      }
    } catch (e) {
      console.error('/me/accounts error:', e)
    }

    // Source 2: Business Manager owned pages (/me/businesses -> /{biz}/owned_pages)
    try {
      const bizRes = await fetch(
        `https://graph.facebook.com/v21.0/me/businesses?fields=id,name&access_token=${accessToken}`
      )
      const bizData = await bizRes.json()
      console.log(`/me/businesses returned ${bizData.data?.length || 0} businesses`)

      if (bizData.data) {
        for (const biz of bizData.data) {
          try {
            const pagesRes = await fetch(
              `https://graph.facebook.com/v21.0/${biz.id}/owned_pages?fields=id,name,picture{url},access_token,fan_count&limit=100&access_token=${accessToken}`
            )
            const pagesData = await pagesRes.json()
            console.log(`Business "${biz.name}" (${biz.id}) has ${pagesData.data?.length || 0} owned pages`)

            if (pagesData.data) {
              for (const p of pagesData.data) {
                // Don't overwrite if already from /me/accounts (has better token)
                if (!allPagesMap.has(p.id)) {
                  allPagesMap.set(p.id, {
                    id: p.id,
                    name: p.name,
                    picture_url: p.picture?.data?.url || null,
                    access_token: p.access_token || null,
                    fan_count: p.fan_count || null,
                  })
                }
              }
            }
          } catch (e) {
            console.error(`Error fetching pages for business ${biz.id}:`, e)
          }
        }
      }
    } catch (e) {
      console.error('/me/businesses error:', e)
    }

    // Source 3: Business Manager client pages (pages managed for clients)
    try {
      const bizRes = await fetch(
        `https://graph.facebook.com/v21.0/me/businesses?fields=id&access_token=${accessToken}`
      )
      const bizData = await bizRes.json()

      if (bizData.data) {
        for (const biz of bizData.data) {
          try {
            const clientPagesRes = await fetch(
              `https://graph.facebook.com/v21.0/${biz.id}/client_pages?fields=id,name,picture{url},fan_count&limit=100&access_token=${accessToken}`
            )
            const clientPagesData = await clientPagesRes.json()
            console.log(`Business ${biz.id} has ${clientPagesData.data?.length || 0} client pages`)

            if (clientPagesData.data) {
              for (const p of clientPagesData.data) {
                if (!allPagesMap.has(p.id)) {
                  allPagesMap.set(p.id, {
                    id: p.id,
                    name: p.name,
                    picture_url: p.picture?.data?.url || null,
                    access_token: null, // client pages may not have page token
                    fan_count: p.fan_count || null,
                  })
                }
              }
            }
          } catch (e) {
            console.error(`Error fetching client pages for business ${biz.id}:`, e)
          }
        }
      }
    } catch (e) {
      console.error('Client pages error:', e)
    }

    const pages = Array.from(allPagesMap.values())
    console.log(`Total unique pages found: ${pages.length}`)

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
      fan_count: p.fan_count,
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
