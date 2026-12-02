import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, jsonResponse, syncWorkspaceCouriers } from "../_shared/courier.ts";

// Invoked every 6 hours by pg_cron or Supabase scheduled trigger
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const cronSecret = Deno.env.get("CRON_SECRET");
    if (cronSecret) {
      const provided = req.headers.get("x-cron-secret") ?? req.headers.get("authorization")?.replace("Bearer ", "");
      if (provided !== cronSecret && provided !== Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")) {
        return jsonResponse({ error: "Unauthorized" }, 401);
      }
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: rows, error } = await supabaseAdmin
      .from("courier_connections")
      .select("workspace_id")
      .eq("is_enabled", true);

    if (error) return jsonResponse({ error: error.message }, 500);

    const workspaceIds = [...new Set((rows ?? []).map((r) => r.workspace_id as string))];
    const report: Record<string, unknown> = {};
    for (const workspaceId of workspaceIds) {
      report[workspaceId] = await syncWorkspaceCouriers(supabaseAdmin, workspaceId);
    }

    return jsonResponse({ ok: true, workspaces: workspaceIds.length, report });
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : "Cron error" }, 500);
  }
});
