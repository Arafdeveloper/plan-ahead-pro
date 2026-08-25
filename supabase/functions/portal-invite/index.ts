import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

/** password = local part of the email; padded to satisfy the 6-char minimum */
function defaultPassword(email: string) {
  const local = email.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '')
  const base = local.length > 0 ? local : 'client'
  return base.length >= 6 ? base : `${base}123456`.slice(0, Math.max(6, base.length + 3))
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'Not authenticated' }, 401)

    const userClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )
    const { data: { user }, error: userError } = await userClient.auth.getUser()
    if (userError || !user) return json({ error: 'Invalid session' }, 401)

    const body = await req.json().catch(() => ({})) as { access_id?: string; reset?: boolean }
    if (!body.access_id) return json({ error: 'access_id required' }, 400)

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { persistSession: false } }
    )

    const { data: access, error: accessErr } = await admin
      .from('client_portal_access')
      .select('id, workspace_id, portal_email, invited_user_id')
      .eq('id', body.access_id)
      .maybeSingle()
    if (accessErr) return json({ error: accessErr.message }, 400)
    if (!access) return json({ error: 'Portal access row not found' }, 404)

    // Caller must be a member of the workspace that owns this row.
    const { data: membership } = await admin
      .from('workspace_members')
      .select('user_id')
      .eq('workspace_id', access.workspace_id)
      .eq('user_id', user.id)
      .maybeSingle()
    if (!membership) return json({ error: 'Not allowed for this workspace' }, 403)

    const email = String(access.portal_email || '').trim().toLowerCase()
    if (!email || !email.includes('@')) return json({ error: 'Invalid portal email' }, 400)
    const password = defaultPassword(email)

    // Find existing auth user with this email
    let existingId: string | null = null
    for (let page = 1; page <= 20 && !existingId; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 })
      if (error) return json({ error: error.message }, 400)
      const found = data.users.find((u) => (u.email || '').toLowerCase() === email)
      if (found) existingId = found.id
      if (data.users.length < 200) break
    }

    let created = false
    let userId = existingId

    if (!userId) {
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: email.split('@')[0], portal_client: true },
      })
      if (error || !data.user) return json({ error: error?.message ?? 'Could not create login' }, 400)
      userId = data.user.id
      created = true
    } else if (body.reset) {
      const { error } = await admin.auth.admin.updateUserById(userId, {
        password,
        email_confirm: true,
      })
      if (error) return json({ error: error.message }, 400)
    }

    // Portal clients must not be agency members.
    await admin.from('workspace_members').delete().eq('user_id', userId)

    if (access.invited_user_id !== userId) {
      await admin.from('client_portal_access').update({ invited_user_id: userId }).eq('id', access.id)
    }

    return json({
      email,
      password: created || body.reset ? password : null,
      created,
      reset: !created && !!body.reset,
    })
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Unexpected error' }, 500)
  }
})
