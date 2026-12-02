import { corsHeaders, encryptCredentials, jsonResponse, requireWorkspaceMember } from "../_shared/courier.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { action, workspace_id, courier, credentials } = body as {
      action: "list" | "save" | "delete";
      workspace_id?: string;
      courier?: string;
      credentials?: Record<string, string>;
    };

    if (!workspace_id) return jsonResponse({ error: "workspace_id required" }, 400);

    const auth = await requireWorkspaceMember(req, workspace_id);
    if ("error" in auth) return auth.error;
    const { supabaseAdmin } = auth;

    if (action === "list") {
      const { data, error } = await supabaseAdmin
        .from("courier_connections")
        .select("courier, is_enabled, last_synced_at, last_sync_error, updated_at")
        .eq("workspace_id", workspace_id)
        .order("courier");
      if (error) return jsonResponse({ error: error.message }, 500);
      return jsonResponse({ connections: data ?? [] });
    }

    if (action === "save") {
      if (!courier || !credentials || typeof credentials !== "object") {
        return jsonResponse({ error: "courier and credentials required" }, 400);
      }
      const { ciphertext, iv } = await encryptCredentials(credentials);
      const { error } = await supabaseAdmin.from("courier_connections").upsert(
        {
          workspace_id,
          courier,
          credentials_ciphertext: ciphertext,
          credentials_iv: iv,
          is_enabled: true,
          last_sync_error: null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "workspace_id,courier" },
      );
      if (error) return jsonResponse({ error: error.message }, 500);
      return jsonResponse({ ok: true });
    }

    if (action === "delete") {
      if (!courier) return jsonResponse({ error: "courier required" }, 400);
      const { error } = await supabaseAdmin
        .from("courier_connections")
        .delete()
        .eq("workspace_id", workspace_id)
        .eq("courier", courier);
      if (error) return jsonResponse({ error: error.message }, 500);
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: "Unsupported action" }, 400);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : "Server error" }, 500);
  }
});
