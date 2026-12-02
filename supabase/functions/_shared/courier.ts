import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

export function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export async function requireWorkspaceMember(req: Request, workspaceId: string) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return { error: jsonResponse({ error: "Not authenticated" }, 401) };
  }

  const supabaseUser = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );

  const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
  if (userError || !user) {
    return { error: jsonResponse({ error: "Invalid session" }, 401) };
  }

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const [{ data: membership }, { data: ownerRow }] = await Promise.all([
    supabaseAdmin
      .from("workspace_members")
      .select("id")
      .eq("workspace_id", workspaceId)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabaseAdmin
      .from("workspaces")
      .select("id")
      .eq("id", workspaceId)
      .eq("owner_id", user.id)
      .maybeSingle(),
  ]);

  if (!membership && !ownerRow) {
    return { error: jsonResponse({ error: "Not a workspace member" }, 403) };
  }

  return { user, supabaseAdmin };
}

async function getAesKey(): Promise<CryptoKey> {
  const rawSecret =
    Deno.env.get("COURIER_ENCRYPTION_KEY") ||
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ||
    "adliq-default-fallback-secret";
  const encoded = new TextEncoder().encode(rawSecret);
  const hash = await crypto.subtle.digest("SHA-256", encoded);
  return crypto.subtle.importKey("raw", hash, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export async function encryptCredentials(payload: Record<string, string>) {
  const key = await getAesKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
  return {
    ciphertext: toBase64(new Uint8Array(encrypted)),
    iv: toBase64(iv),
  };
}

export async function decryptCredentials(ciphertext: string, ivB64: string): Promise<Record<string, string>> {
  const key = await getAesKey();
  const iv = fromBase64(ivB64);
  const cipherBytes = fromBase64(ciphertext);
  const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipherBytes);
  return JSON.parse(new TextDecoder().decode(decrypted)) as Record<string, string>;
}

export type NormalizedCourierOrder = {
  consignment_id: string;
  order_ref: string | null;
  customer_name: string | null;
  status: "delivered" | "returned" | "cancelled" | "pending" | "in_transit";
  cod_amount: number;
  delivery_charge: number;
  return_charge: number;
  cod_fee: number;
  order_date: string | null;
  delivered_date: string | null;
  returned_date: string | null;
  campaign_ref: string | null;
  raw_data: Record<string, unknown>;
};

export function normalizeCourierStatus(raw: string | null | undefined): NormalizedCourierOrder["status"] {
  const s = (raw ?? "").trim().toLowerCase();
  if (s.includes("deliver") && !s.includes("partial")) return "delivered";
  if (s.includes("partial")) return "delivered";
  if (s.includes("return") || s.includes("hold")) return "returned";
  if (s.includes("cancel")) return "cancelled";
  if (s.includes("transit") || s.includes("ship") || s.includes("pickup") || s.includes("assign")) return "in_transit";
  return "pending";
}

function toDateOnly(value: unknown): string | null {
  if (!value || typeof value !== "string") return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    const match = value.match(/\d{4}-\d{2}-\d{2}/);
    return match ? match[0] : null;
  }
  return parsed.toISOString().slice(0, 10);
}

const num = (v: unknown) => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
};

async function fetchSteadfastOrders(creds: Record<string, string>): Promise<NormalizedCourierOrder[]> {
  const headers = {
    "Api-Key": creds.api_key ?? "",
    "Secret-Key": creds.secret_key ?? "",
    "Content-Type": "application/json",
  };

  // 1. Verify credentials with /get_balance
  const balRes = await fetch("https://portal.packzy.com/api/v1/get_balance", { headers });
  if (!balRes.ok) {
    throw new Error(`Steadfast auth failed (${balRes.status}): Check API Key & Secret Key`);
  }

  // 2. Fetch payment statements from /payments, then /payments/{id} for consignments
  const payRes = await fetch("https://portal.packzy.com/api/v1/payments", { headers });
  if (!payRes.ok) {
    throw new Error(`Steadfast /payments error (${payRes.status})`);
  }
  const payJson = await payRes.json();
  const payments = Array.isArray(payJson)
    ? payJson
    : Array.isArray(payJson?.data)
      ? payJson.data
      : Array.isArray(payJson?.payments)
        ? payJson.payments
        : [];

  const results: NormalizedCourierOrder[] = [];
  const seen = new Set<string>();

  for (const payment of payments.slice(0, 20)) {
    const paymentId = payment?.id ?? payment?.payment_id;
    if (!paymentId) continue;
    const detailRes = await fetch(`https://portal.packzy.com/api/v1/payments/${paymentId}`, { headers });
    if (!detailRes.ok) continue;
    const detailJson = await detailRes.json();
    const list = Array.isArray(detailJson?.consignments)
      ? detailJson.consignments
      : Array.isArray(detailJson?.data?.consignments)
        ? detailJson.data.consignments
        : Array.isArray(detailJson?.data)
          ? detailJson.data
          : [];

    for (const item of list) {
      const cid = String(item.consignment_id ?? item.tracking_code ?? item.id ?? "");
      if (!cid || seen.has(cid)) continue;
      seen.add(cid);
      const status = normalizeCourierStatus(item.delivery_status ?? item.status ?? "delivered");
      const cod = num(item.cod_amount);
      const deliveryCharge = num(item.delivery_charge ?? item.charge);
      const returnCharge = status === "returned" ? num(item.return_charge ?? deliveryCharge) : num(item.return_charge);
      results.push({
        consignment_id: cid,
        order_ref: item.invoice ? String(item.invoice) : null,
        customer_name: item.recipient_name ? String(item.recipient_name) : null,
        status,
        cod_amount: cod,
        delivery_charge: deliveryCharge,
        return_charge: returnCharge,
        cod_fee: num(item.cod_charge ?? item.cod_fee),
        order_date: toDateOnly(item.created_at ?? payment?.created_at),
        delivered_date: status === "delivered" ? toDateOnly(item.updated_at ?? item.delivered_at ?? payment?.created_at) : null,
        returned_date: status === "returned" ? toDateOnly(item.updated_at ?? item.returned_at) : null,
        campaign_ref:
          item.note && typeof item.note === "string" && item.note.includes("cmp:")
            ? item.note.split("cmp:")[1].trim().split(/\s+/)[0]
            : null,
        raw_data: item,
      });
    }
  }

  return results;
}

async function fetchPathaoOrders(creds: Record<string, string>): Promise<NormalizedCourierOrder[]> {
  const tokenRes = await fetch("https://api-hermes.pathao.com/aladdin/api/v1/issue-token", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      client_id: creds.client_id,
      client_secret: creds.client_secret,
      username: creds.merchant_email,
      password: creds.merchant_password,
      grant_type: "password",
    }),
  });
  if (!tokenRes.ok) {
    throw new Error(`Pathao auth failed (${tokenRes.status})`);
  }
  const tokenJson = await tokenRes.json();
  const accessToken = tokenJson?.access_token;
  if (!accessToken) throw new Error("Pathao did not return an access token");

  const results: NormalizedCourierOrder[] = [];
  for (let page = 1; page <= 5; page++) {
    const url = new URL("https://api-hermes.pathao.com/aladdin/api/v1/orders");
    url.searchParams.set("page", String(page));
    url.searchParams.set("limit", "100");
    if (creds.store_id) url.searchParams.set("store_id", creds.store_id);

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
    });
    if (!res.ok) break;
    const json = await res.json();
    const list = Array.isArray(json?.data?.data) ? json.data.data : Array.isArray(json?.data) ? json.data : [];
    for (const item of list) {
      const status = normalizeCourierStatus(item.order_status ?? item.order_status_slug);
      const deliveryCharge = num(item.delivery_fee ?? item.total_fee);
      const returnCharge = status === "returned" ? num(item.return_fee ?? deliveryCharge) : num(item.return_fee);
      results.push({
        consignment_id: String(item.consignment_id ?? item.id),
        order_ref: item.merchant_order_id ? String(item.merchant_order_id) : null,
        customer_name: item.recipient_name ? String(item.recipient_name) : null,
        status,
        cod_amount: num(item.amount_to_collect ?? item.cod_amount),
        delivery_charge: deliveryCharge,
        return_charge: returnCharge,
        cod_fee: num(item.cod_fee),
        order_date: toDateOnly(item.created_at),
        delivered_date: status === "delivered" ? toDateOnly(item.updated_at) : null,
        returned_date: status === "returned" ? toDateOnly(item.updated_at) : null,
        campaign_ref: item.item_description && typeof item.item_description === "string" && item.item_description.includes("cmp:") ? item.item_description.split("cmp:")[1].trim().split(/\s+/)[0] : null,
        raw_data: item,
      });
    }
    if (list.length < 100) break;
  }
  return results;
}

async function fetchRedxOrders(creds: Record<string, string>): Promise<NormalizedCourierOrder[]> {
  const results: NormalizedCourierOrder[] = [];
  for (let page = 1; page <= 5; page++) {
    const res = await fetch(`https://openapi.redx.com.bd/v1.0.0-beta/parcels?page=${page}&limit=100`, {
      headers: {
        "API-ACCESS-TOKEN": `Bearer ${creds.access_token ?? ""}`,
        "Content-Type": "application/json",
      },
    });
    if (!res.ok) {
      if (page === 1) throw new Error(`RedX API error (${res.status})`);
      break;
    }
    const json = await res.json();
    const list = Array.isArray(json?.parcels) ? json.parcels : Array.isArray(json?.data) ? json.data : [];
    for (const item of list) {
      const status = normalizeCourierStatus(item.status);
      const deliveryCharge = num(item.delivery_charge ?? item.charge);
      const returnCharge = status === "returned" ? num(item.return_charge ?? deliveryCharge) : num(item.return_charge);
      results.push({
        consignment_id: String(item.tracking_id ?? item.id),
        order_ref: item.merchant_invoice_id ? String(item.merchant_invoice_id) : null,
        customer_name: item.customer_name ? String(item.customer_name) : null,
        status,
        cod_amount: num(item.cash_collection_amount ?? item.cod_amount),
        delivery_charge: deliveryCharge,
        return_charge: returnCharge,
        cod_fee: num(item.cod_charge ?? item.cod_fee),
        order_date: toDateOnly(item.created_at),
        delivered_date: status === "delivered" ? toDateOnly(item.delivered_at ?? item.updated_at) : null,
        returned_date: status === "returned" ? toDateOnly(item.returned_at ?? item.updated_at) : null,
        campaign_ref: null,
        raw_data: item,
      });
    }
    if (list.length < 100) break;
  }
  return results;
}

async function fetchPaperflyOrders(creds: Record<string, string>): Promise<NormalizedCourierOrder[]> {
  const basicAuth = btoa(`${creds.merchant_username ?? ""}:${creds.merchant_password ?? ""}`);
  const res = await fetch("https://api.paperfly.com.bd/API-Order-List", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      paperflykey: creds.paperfly_key ?? "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ limit: 200 }),
  });
  if (!res.ok) {
    throw new Error(`Paperfly API error (${res.status})`);
  }
  const json = await res.json();
  const list = Array.isArray(json?.success?.orders)
    ? json.success.orders
    : Array.isArray(json?.data)
      ? json.data
      : [];
  return list.map((item: Record<string, unknown>) => {
    const status = normalizeCourierStatus(String(item.status ?? item.order_status ?? ""));
    const deliveryCharge = num(item.delivery_charge ?? item.charge);
    const returnCharge = status === "returned" ? num(item.return_charge ?? deliveryCharge) : num(item.return_charge);
    return {
      consignment_id: String(item.tracking_number ?? item.order_id ?? item.id),
      order_ref: item.merOrderRef ? String(item.merOrderRef) : null,
      customer_name: item.custname ? String(item.custname) : null,
      status,
      cod_amount: num(item.packagePrice ?? item.cod_amount),
      delivery_charge: deliveryCharge,
      return_charge: returnCharge,
      cod_fee: num(item.cod_charge ?? item.cod_fee),
      order_date: toDateOnly(item.created_at ?? item.order_date),
      delivered_date: status === "delivered" ? toDateOnly(item.delivered_at ?? item.updated_at) : null,
      returned_date: status === "returned" ? toDateOnly(item.returned_at ?? item.updated_at) : null,
      campaign_ref: null,
      raw_data: item,
    };
  });
}

export async function syncWorkspaceCouriers(
  supabaseAdmin: SupabaseClient,
  workspaceId: string,
  targetCourier?: string,
) {
  let query = supabaseAdmin
    .from("courier_connections")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("is_enabled", true);
  if (targetCourier) query = query.eq("courier", targetCourier);

  const { data: connections, error } = await query;
  if (error) throw error;

  const summary: { courier: string; synced: number; error: string | null }[] = [];

  for (const conn of connections ?? []) {
    try {
      const creds = await decryptCredentials(conn.credentials_ciphertext, conn.credentials_iv);
      let orders: NormalizedCourierOrder[] = [];
      if (conn.courier === "steadfast") orders = await fetchSteadfastOrders(creds);
      else if (conn.courier === "pathao") orders = await fetchPathaoOrders(creds);
      else if (conn.courier === "redx") orders = await fetchRedxOrders(creds);
      else if (conn.courier === "paperfly") orders = await fetchPaperflyOrders(creds);

      if (orders.length > 0) {
        const nowIso = new Date().toISOString();
        const rows = orders.map((o) => ({
          workspace_id: workspaceId,
          courier: conn.courier,
          ...o,
          synced_at: nowIso,
          updated_at: nowIso,
        }));
        const { error: upsertErr } = await supabaseAdmin
          .from("courier_orders")
          .upsert(rows, { onConflict: "workspace_id,courier,consignment_id" });
        if (upsertErr) throw upsertErr;
      }

      await supabaseAdmin
        .from("courier_connections")
        .update({ last_synced_at: new Date().toISOString(), last_sync_error: null, updated_at: new Date().toISOString() })
        .eq("id", conn.id);

      summary.push({ courier: conn.courier, synced: orders.length, error: null });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Courier sync failed";
      await supabaseAdmin
        .from("courier_connections")
        .update({ last_sync_error: msg, updated_at: new Date().toISOString() })
        .eq("id", conn.id);
      summary.push({ courier: conn.courier, synced: 0, error: msg });
    }
  }

  return summary;
}
