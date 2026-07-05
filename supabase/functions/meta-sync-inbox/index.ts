import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3.25.76'

const BodySchema = z.object({
  workspace_id: z.string().uuid(),
  limit: z.number().int().min(1).max(50).optional().default(15),
  page_ids: z.array(z.string().min(1).max(128)).max(50).optional(),
})

type ConnectedPage = {
  page_id: string
  page_name: string | null
  platform: string
  access_token: string | null
}

type ConversationRow = {
  workspace_id: string
  platform: string
  sender_id: string
  sender_name: string | null
  sender_profile_pic: string | null
  message: string
  direction: 'inbound' | 'outbound'
  is_read: boolean
  page_id: string
  created_at: string
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

const normalizeDate = (value: string) => new Date(value).toISOString()

const graphGet = async (url: string) => {
  const res = await fetch(url)
  const data = await res.json()
  if (!res.ok || data.error) {
    throw new Error(data.error?.message || `Meta API failed with ${res.status}`)
  }
  return data
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'Not authenticated' }, 401)

    const parsed = BodySchema.safeParse(await req.json())
    if (!parsed.success) {
      return json({ error: parsed.error.flatten().fieldErrors }, 400)
    }

    const { workspace_id, limit, page_ids } = parsed.data

    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!supabaseUrl || !anonKey || !serviceKey) {
      return json({ error: 'Supabase environment is not configured' }, 500)
    }

    const authedClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })

    const { data: { user }, error: userError } = await authedClient.auth.getUser()
    if (userError || !user) return json({ error: 'Invalid session' }, 401)

    const serviceClient = createClient(supabaseUrl, serviceKey)

    const { data: membership, error: membershipError } = await serviceClient
      .from('workspace_members')
      .select('id')
      .eq('workspace_id', workspace_id)
      .eq('user_id', user.id)
      .maybeSingle()

    if (membershipError) {
      console.error('membership check error:', membershipError)
      return json({ error: 'Could not verify workspace access' }, 500)
    }
    if (!membership) return json({ error: 'Workspace access denied' }, 403)

    let pagesQuery = serviceClient
      .from('connected_pages')
      .select('page_id,page_name,platform,access_token')
      .eq('workspace_id', workspace_id)
      .eq('is_active', true)
      .not('access_token', 'is', null)

    if (page_ids?.length) pagesQuery = pagesQuery.in('page_id', page_ids)

    const { data: pages, error: pagesError } = await pagesQuery
    if (pagesError) {
      console.error('connected_pages query error:', pagesError)
      return json({ error: 'Could not load connected pages' }, 500)
    }

    const connectedPages = (pages ?? []) as ConnectedPage[]
    if (connectedPages.length === 0) {
      return json({
        synced: 0,
        inserted: 0,
        pages_checked: 0,
        errors: ['No connected Facebook pages with page access tokens. Reconnect Facebook, then sync again.'],
      })
    }

    const rows: ConversationRow[] = []
    const errors: string[] = []

    // For each FB page, fetch both Messenger (facebook) and Instagram DM conversations.
    // Instagram DMs live under the linked FB page: /{page_id}/conversations?platform=instagram
    const platformVariants: Array<{ label: 'facebook' | 'instagram'; query: string }> = [
      { label: 'facebook', query: '' },
      { label: 'instagram', query: '&platform=instagram' },
    ]

    for (const page of connectedPages) {
      if (!page.access_token) continue

      // Skip Messenger fetch for pages stored as instagram-only rows.
      const variants = page.platform === 'instagram'
        ? platformVariants.filter(v => v.label === 'instagram')
        : platformVariants

      for (const variant of variants) {
        try {
          const fields = encodeURIComponent(
            `id,updated_time,participants,messages.limit(${limit}){id,from,to,message,created_time,attachments}`
          )
          const conversations = await graphGet(
            `https://graph.facebook.com/v21.0/${page.page_id}/conversations?fields=${fields}&limit=${limit}${variant.query}&access_token=${encodeURIComponent(page.access_token)}`
          )

          for (const conversation of conversations.data ?? []) {
            for (const msg of conversation.messages?.data ?? []) {
              const createdAt = msg.created_time ? normalizeDate(msg.created_time) : new Date().toISOString()
              const fromId = String(msg.from?.id ?? '')
              const fromName = msg.from?.name ?? null
              const toParticipants = msg.to?.data ?? []
              const recipient = toParticipants.find((p: any) => String(p.id) !== page.page_id) ?? toParticipants[0]
              const direction: 'inbound' | 'outbound' = fromId === page.page_id ? 'outbound' : 'inbound'
              const senderId = direction === 'outbound' ? String(recipient?.id ?? fromId) : fromId
              const text = typeof msg.message === 'string' && msg.message.trim()
                ? msg.message.trim()
                : '[Attachment]'

              if (!senderId || !text) continue

              rows.push({
                workspace_id,
                platform: variant.label,
                sender_id: senderId,
                sender_name: direction === 'outbound' ? 'You' : fromName,
                sender_profile_pic: null,
                message: text.slice(0, 5000),
                direction,
                is_read: direction === 'outbound',
                page_id: page.page_id,
                created_at: createdAt,
              })
            }
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unknown Meta API error'
          // Instagram often 400s when the page has no linked IG account — don't spam errors for that.
          if (variant.label === 'instagram' && /instagram|not.*linked|does not have/i.test(message)) {
            console.warn(`No Instagram conversations for page ${page.page_id}: ${message}`)
            continue
          }
          console.error(`Meta ${variant.label} sync failed for page ${page.page_id}:`, message)
          errors.push(`${page.page_name || page.page_id} (${variant.label}): ${message}`)
        }
      }
    }


    if (rows.length === 0) {
      return json({ synced: 0, inserted: 0, pages_checked: connectedPages.length, errors })
    }

    const oldestCreatedAt = rows.reduce((oldest, row) => row.created_at < oldest ? row.created_at : oldest, rows[0].created_at)
    const { data: existing, error: existingError } = await serviceClient
      .from('social_conversations')
      .select('sender_id,message,direction,page_id,created_at')
      .eq('workspace_id', workspace_id)
      .gte('created_at', oldestCreatedAt)

    if (existingError) {
      console.error('existing conversations query error:', existingError)
      return json({ error: 'Could not compare existing conversations' }, 500)
    }

    const existingKeys = new Set(
      (existing ?? []).map((r: any) => [
        r.page_id ?? '',
        r.sender_id ?? '',
        r.direction ?? '',
        normalizeDate(r.created_at),
        r.message ?? '',
      ].join('::'))
    )

    const newRows = rows.filter((r) => !existingKeys.has([
      r.page_id,
      r.sender_id,
      r.direction,
      normalizeDate(r.created_at),
      r.message,
    ].join('::')))

    if (newRows.length > 0) {
      const { error: insertError } = await serviceClient
        .from('social_conversations')
        .insert(newRows)

      if (insertError) {
        console.error('social_conversations insert error:', insertError)
        return json({ error: 'Could not save synced conversations' }, 500)
      }
    }

    return json({
      synced: rows.length,
      inserted: newRows.length,
      pages_checked: connectedPages.length,
      errors,
    })
  } catch (error) {
    console.error('meta-sync-inbox error:', error)
    return json({ error: 'Internal server error' }, 500)
  }
})