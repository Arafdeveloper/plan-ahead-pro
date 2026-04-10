import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const url = new URL(req.url)

  // GET — Meta webhook verification
  if (req.method === 'GET') {
    const mode = url.searchParams.get('hub.mode')
    const token = url.searchParams.get('hub.verify_token')
    const challenge = url.searchParams.get('hub.challenge')

    const VERIFY_TOKEN = Deno.env.get('META_WEBHOOK_VERIFY_TOKEN') || 'adliq_verify_2024'

    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
      console.log('Webhook verified')
      return new Response(challenge, { status: 200, headers: corsHeaders })
    }
    return new Response('Forbidden', { status: 403, headers: corsHeaders })
  }

  // POST — Incoming messages
  if (req.method === 'POST') {
    try {
      const body = await req.json()
      console.log('Webhook payload:', JSON.stringify(body).slice(0, 500))

      const supabase = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
      )

      const entries = body.entry || []
      const inserts: any[] = []

      for (const entry of entries) {
        // Determine platform from the object field
        const objectType = body.object // 'page', 'instagram', 'whatsapp_business_account'

        if (objectType === 'page') {
          // Facebook Messenger — entry.id is the page ID
          const pageId = entry.id
          const messaging = entry.messaging || []
          for (const event of messaging) {
            if (event.message?.text) {
              inserts.push({
                sender_id: event.sender.id,
                sender_name: null,
                sender_profile_pic: null,
                message: event.message.text,
                platform: 'facebook',
                direction: 'inbound',
                is_read: false,
                page_id: pageId,
              })
            }
          }
        } else if (objectType === 'instagram') {
          const pageId = entry.id
          const messaging = entry.messaging || []
          for (const event of messaging) {
            if (event.message?.text) {
              inserts.push({
                sender_id: event.sender.id,
                sender_name: null,
                sender_profile_pic: null,
                message: event.message.text,
                platform: 'instagram',
                direction: 'inbound',
                is_read: false,
                page_id: pageId,
              })
            }
          }
        } else if (objectType === 'whatsapp_business_account') {
          // WhatsApp
          const changes = entry.changes || []
          for (const change of changes) {
            const messages = change.value?.messages || []
            const contacts = change.value?.contacts || []
            for (const msg of messages) {
              if (msg.type === 'text' && msg.text?.body) {
                const contact = contacts.find((c: any) => c.wa_id === msg.from)
                inserts.push({
                  sender_id: msg.from,
                  sender_name: contact?.profile?.name || null,
                  sender_profile_pic: null,
                  message: msg.text.body,
                  platform: 'whatsapp',
                  direction: 'inbound',
                  is_read: false,
                })
              }
            }
          }
        }
      }

      if (inserts.length > 0) {
        // Find the workspace with a Facebook connection to associate messages
        const { data: conn } = await supabase
          .from('ad_connections')
          .select('workspace_id, access_token')
          .eq('platform', 'facebook')
          .limit(1)
          .maybeSingle()

        const workspace_id = conn?.workspace_id
        if (!workspace_id) {
          console.error('No workspace found with Facebook connection')
          return new Response('OK', { status: 200, headers: corsHeaders })
        }

        // Try to enrich sender names using Page Access Token
        for (const insert of inserts) {
          if (!insert.sender_name && insert.sender_id && insert.page_id) {
            try {
              // Get page-specific access token from connected_pages
              const { data: pageData } = await supabase
                .from('connected_pages')
                .select('access_token')
                .eq('workspace_id', workspace_id)
                .eq('page_id', insert.page_id)
                .maybeSingle()

              const pageToken = pageData?.access_token || conn?.access_token
              if (pageToken) {
                // Method 1: Direct PSID lookup (requires pages_messaging)
                let gotName = false
                try {
                  const profileRes = await fetch(
                    `https://graph.facebook.com/v21.0/${insert.sender_id}?fields=name,profile_pic&access_token=${pageToken}`
                  )
                  const profile = await profileRes.json()
                  if (profile.name) {
                    insert.sender_name = profile.name
                    gotName = true
                    console.log('Got sender name via PSID:', profile.name)
                  }
                  if (profile.profile_pic) {
                    insert.sender_profile_pic = profile.profile_pic
                    console.log('Got sender profile pic via PSID')
                  }
                } catch (_e) { /* fallback below */ }

                // Method 2: Conversations API fallback
                if (!gotName) {
                  try {
                    const convRes = await fetch(
                      `https://graph.facebook.com/v21.0/${insert.page_id}/conversations?user_id=${insert.sender_id}&fields=participants&access_token=${pageToken}`
                    )
                    const convData = await convRes.json()
                    console.log('Conversations API result:', JSON.stringify(convData).slice(0, 500))
                    const participants = convData?.data?.[0]?.participants?.data || []
                    const sender = participants.find((p: any) => p.id === insert.sender_id)
                    if (sender?.name) {
                      insert.sender_name = sender.name
                      console.log('Got sender name via Conversations API:', sender.name)
                    }
                  } catch (e2) {
                    console.log('Conversations API fallback failed:', e2)
                  }
                }
              }
            } catch (e) {
              console.log('Could not fetch sender name:', e)
            }
          }
        }

        // Auto-register pages in connected_pages with real names/pictures from Graph API
        const pageIds = [...new Set(inserts.filter(i => i.page_id).map(i => i.page_id))]
        for (const pid of pageIds) {
          const platform = inserts.find(i => i.page_id === pid)?.platform || 'facebook'
          let pageName = `Page ${pid}`
          let pagePictureUrl: string | null = null

          // Try fetching real page info from Graph API
          if (conn?.access_token) {
            try {
              const pageRes = await fetch(
                `https://graph.facebook.com/v21.0/${pid}?fields=name,picture{url}&access_token=${conn.access_token}`
              )
              const pageData = await pageRes.json()
              if (pageData.name) pageName = pageData.name
              if (pageData.picture?.data?.url) pagePictureUrl = pageData.picture.data.url
            } catch (e) {
              console.log('Could not fetch page info:', e)
            }
          }

          await supabase.from('connected_pages').upsert({
            workspace_id,
            page_id: pid,
            page_name: pageName,
            page_picture_url: pagePictureUrl,
            platform,
          }, { onConflict: 'workspace_id,page_id' }).then(() => {})
        }

        const rows = inserts.map((i) => ({ ...i, workspace_id }))
        const { error } = await supabase.from('social_conversations').insert(rows)
        if (error) console.error('Insert error:', error)
        else console.log(`Inserted ${rows.length} messages`)
      }

      // Always return 200 to Meta
      return new Response('EVENT_RECEIVED', { status: 200, headers: corsHeaders })
    } catch (error) {
      console.error('Webhook processing error:', error)
      return new Response('EVENT_RECEIVED', { status: 200, headers: corsHeaders })
    }
  }

  return new Response('Method not allowed', { status: 405, headers: corsHeaders })
})
