import { corsHeaders, jsonResponse, requireWorkspaceMember, syncWorkspaceCouriers } from "../_shared/courier.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { workspace_id, courier } = (await req.json()) as {
      workspace_id?: string;
      courier?: string;
    };

    if (!workspace_id) return jsonResponse({ error: "workspace_id required" }, 400);

    const auth = await requireWorkspaceMember(req, workspace_id);
    if ("error" in auth) return auth.error;

    const results = await syncWorkspaceCouriers(auth.supabaseAdmin, workspace_id, courier);
    return jsonResponse({ ok: true, results, synced_at: new Date().toISOString() });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : "Sync failed" }, 500);
  }
});
