import { corsHeaders, jsonResponse, requireWorkspaceMember } from "../_shared/courier.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { workspace_id, rate_date, manual_rate } = body as {
      workspace_id?: string;
      rate_date?: string;
      manual_rate?: number;
    };

    if (!workspace_id) return jsonResponse({ error: "workspace_id required" }, 400);

    const auth = await requireWorkspaceMember(req, workspace_id);
    if ("error" in auth) return auth.error;
    const { supabaseAdmin } = auth;

    const targetDate = rate_date || new Date().toISOString().slice(0, 10);

    // Manual override from user
    if (typeof manual_rate === "number" && manual_rate > 0) {
      const { data, error } = await supabaseAdmin
        .from("exchange_rates")
        .upsert(
          {
            workspace_id,
            rate_date: targetDate,
            usd_to_bdt: manual_rate,
            source: "manual",
            is_override: true,
          },
          { onConflict: "workspace_id,rate_date" },
        )
        .select("rate_date, usd_to_bdt, source, is_override")
        .single();
      if (error) return jsonResponse({ error: error.message }, 500);
      return jsonResponse(data);
    }

    // Check cache first (refresh once a day)
    const { data: existing } = await supabaseAdmin
      .from("exchange_rates")
      .select("rate_date, usd_to_bdt, source, is_override")
      .eq("workspace_id", workspace_id)
      .eq("rate_date", targetDate)
      .maybeSingle();

    if (existing) {
      return jsonResponse(existing);
    }

    // Fetch daily USD -> BDT rate from free exchange-rate API
    let fetchedRate = 120;
    try {
      const res = await fetch("https://open.er-api.com/v6/latest/USD");
      if (res.ok) {
        const json = await res.json();
        const bdt = Number(json?.rates?.BDT);
        if (Number.isFinite(bdt) && bdt > 0) fetchedRate = bdt;
      }
    } catch {
      // Fallback to 120 if external API is temporarily unreachable
    }

    const { data: inserted, error: upsertError } = await supabaseAdmin
      .from("exchange_rates")
      .upsert(
        {
          workspace_id,
          rate_date: targetDate,
          usd_to_bdt: fetchedRate,
          source: "open.er-api.com",
          is_override: false,
        },
        { onConflict: "workspace_id,rate_date" },
      )
      .select("rate_date, usd_to_bdt, source, is_override")
      .single();

    if (upsertError) return jsonResponse({ error: upsertError.message }, 500);
    return jsonResponse(inserted);
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : "Exchange rate error" }, 500);
  }
});
