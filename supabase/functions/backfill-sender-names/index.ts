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
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Get messages with null sender_name that have a page_id
    const { data: messages, error: fetchErr } = await supabase
      .from('social_conversations')
      .select('id, sender_id, page_id, workspace_id')
      .is('sender_name', null)
      .not('page_id', 'is', null)
      .eq('direction', 'inbound')

    if (fetchErr) throw fetchErr
    if (!messages?.length) {
      return new Response(JSON.stringify({ updated: 0, message: 'No messages need updating' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Group by page_id + sender_id to avoid duplicate lookups
    const lookupMap = new Map<string, { sender_id: string; page_id: string; workspace_id: string; ids: string[] }>()
    for (const msg of messages) {
      const key = `${msg.page_id}::${msg.sender_id}`
      if (!lookupMap.has(key)) {
        lookupMap.set(key, { sender_id: msg.sender_id, page_id: msg.page_id, workspace_id: msg.workspace_id, ids: [] })
      }
      lookupMap.get(key)!.ids.push(msg.id)
    }

    let updatedCount = 0

    for (const [, entry] of lookupMap) {
      // Get page access token
      const { data: pageData } = await supabase
        .from('connected_pages')
        .select('access_token')
        .eq('workspace_id', entry.workspace_id)
        .eq('page_id', entry.page_id)
        .maybeSingle()

      const pageToken = pageData?.access_token
      if (!pageToken) {
        console.log(`No page token for page ${entry.page_id}, skipping`)
        continue
      }

      // Use Conversations API to get sender name
      try {
        const convRes = await fetch(
          `https://graph.facebook.com/v21.0/${entry.page_id}/conversations?user_id=${entry.sender_id}&fields=participants&access_token=${pageToken}`
        )
        const convData = await convRes.json()
        const participants = convData?.data?.[0]?.participants?.data || []
        const sender = participants.find((p: any) => p.id === entry.sender_id)

        if (sender?.name) {
          const { error: updateErr } = await supabase
            .from('social_conversations')
            .update({ sender_name: sender.name })
            .in('id', entry.ids)

          if (updateErr) {
            console.error(`Update error for ${entry.sender_id}:`, updateErr)
          } else {
            updatedCount += entry.ids.length
            console.log(`Updated ${entry.ids.length} messages for ${sender.name}`)
          }
        }
      } catch (e) {
        console.log(`Lookup failed for sender ${entry.sender_id}:`, e)
      }
    }

    return new Response(JSON.stringify({ updated: updatedCount, total: messages.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Backfill error:', error)
    return new Response(JSON.stringify({ error: String(error) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
