import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

const APIFY_TOKEN = Deno.env.get("APIFY_API_TOKEN");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

interface Body {
  workspace_id: string;
  country: string;
  marketplaces: string[];
  category?: string;
  keyword?: string;
  timeRange?: string;
  forceRefresh?: boolean;
}

const AMAZON_DOMAIN: Record<string, string> = {
  IN: "amazon.in", US: "amazon.com", GB: "amazon.co.uk", CA: "amazon.ca",
  AU: "amazon.com.au", DE: "amazon.de", FR: "amazon.fr", AE: "amazon.ae", SA: "amazon.sa",
};

const CURRENCY: Record<string, string> = {
  IN: "INR", US: "USD", GB: "GBP", CA: "CAD", AU: "AUD", DE: "EUR", FR: "EUR",
  AE: "AED", SA: "SAR", BD: "BDT", GLOBAL: "USD",
};

async function runApifyActor(actorId: string, input: unknown, timeoutMs = 90_000) {
  const url = `https://api.apify.com/v2/acts/${actorId}/run-sync-get-dataset-items?token=${APIFY_TOKEN}&timeout=${Math.floor(timeoutMs / 1000)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Apify actor ${actorId} failed [${res.status}]: ${text.slice(0, 300)}`);
  }
  return await res.json();
}

async function fetchAmazon(country: string, category: string | undefined, keyword: string | undefined) {
  const domain = AMAZON_DOMAIN[country] ?? "amazon.com";
  const url = keyword
    ? `https://www.${domain}/s?k=${encodeURIComponent(keyword)}`
    : `https://www.${domain}/gp/bestsellers/${category ? encodeURIComponent(category.toLowerCase().replace(/\s+/g, "-")) : ""}`;
  const input = {
    categoryOrProductUrls: [{ url }],
    maxItemsPerStartUrl: 20,
    proxyCountry: "AUTO_SELECT_PROXY_COUNTRY",
  };
  try {
    const items = await runApifyActor("junglee~amazon-crawler", input);
    return (items as any[]).map((it, idx) => ({
      marketplace: "amazon",
      country,
      product_native_id: it.asin ?? it.productAsin ?? null,
      rank: idx + 1,
      title: it.title ?? it.name ?? "Untitled",
      image_url: it.thumbnailImage ?? it.image ?? (it.images?.[0] ?? null),
      price: parsePrice(it.price?.value ?? it.price),
      currency: it.price?.currency ?? CURRENCY[country] ?? "USD",
      product_url: it.url ?? (it.asin ? `https://www.${domain}/dp/${it.asin}` : ""),
      rating: parseFloat(it.stars ?? it.rating ?? "0") || null,
      review_count: parseInt(it.reviewsCount ?? it.reviews ?? "0") || null,
      raw: it,
    })).filter((p) => p.product_url);
  } catch (e) {
    console.error("Amazon fetch failed", e);
    return [];
  }
}

async function fetchFlipkart(keyword: string | undefined, category: string | undefined) {
  const search = keyword ?? category ?? "trending";
  const input = { search: [search], maxItems: 20 };
  try {
    const items = await runApifyActor("dtrungtin~flipkart-scraper", input);
    return (items as any[]).map((it, idx) => ({
      marketplace: "flipkart",
      country: "IN",
      product_native_id: it.id ?? null,
      rank: idx + 1,
      title: it.title ?? it.name ?? "Untitled",
      image_url: it.image ?? it.images?.[0] ?? null,
      price: parsePrice(it.price ?? it.finalPrice),
      currency: "INR",
      product_url: it.url ?? it.link ?? "",
      rating: parseFloat(it.rating ?? "0") || null,
      review_count: parseInt(it.reviewsCount ?? it.ratingsCount ?? "0") || null,
      raw: it,
    })).filter((p) => p.product_url);
  } catch (e) {
    console.error("Flipkart fetch failed", e);
    return [];
  }
}

async function fetchGoogleTrends(keywords: string[], country: string, timeRange: string) {
  if (!keywords.length) return [];
  const geo = country === "GLOBAL" ? "" : country;
  const input = {
    searchTerms: keywords,
    geo,
    category: 0,
    granularTimeResolution: true,
    timeRange: timeRange || "today 12-m",
  };
  try {
    const items = await runApifyActor("emastra~google-trends-scraper", input, 60_000);
    // Normalize to { keyword, points: [{date, value}], direction, peak }
    const series: Record<string, { date: string; value: number }[]> = {};
    for (const row of items as any[]) {
      const date = row.date ?? row.time ?? row.formattedTime ?? "";
      const kw = row.keyword ?? row.term ?? keywords[0];
      const value = Number(row.value ?? row.interest ?? 0);
      if (!series[kw]) series[kw] = [];
      if (date) series[kw].push({ date: String(date).slice(0, 10), value });
    }
    return Object.entries(series).map(([keyword, points]) => {
      const sorted = points.sort((a, b) => a.date.localeCompare(b.date));
      const peak = Math.max(0, ...sorted.map((p) => p.value));
      const first = sorted.slice(0, Math.max(1, Math.floor(sorted.length / 3)));
      const last = sorted.slice(-Math.max(1, Math.floor(sorted.length / 3)));
      const avg = (arr: any[]) => arr.reduce((s, p) => s + p.value, 0) / (arr.length || 1);
      const delta = avg(last) - avg(first);
      const direction: "up" | "down" | "flat" = delta > 5 ? "up" : delta < -5 ? "down" : "flat";
      return { keyword, points: sorted, direction, peak };
    });
  } catch (e) {
    console.error("Trends fetch failed", e);
    return [];
  }
}

function parsePrice(v: unknown): number | null {
  if (v == null) return null;
  if (typeof v === "number") return v;
  const s = String(v).replace(/[^0-9.]/g, "");
  const n = parseFloat(s);
  return isNaN(n) ? null : n;
}

function estimateTrendRatio(rating: number | null, reviews: number | null): number {
  const r = rating ?? 0;
  const rc = reviews ?? 0;
  return Math.round((r / 5) * Math.log10(Math.max(rc, 1) + 1) * 100);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (!APIFY_TOKEN) {
    return new Response(JSON.stringify({ error: "APIFY_API_TOKEN not configured" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const body: Body = await req.json();
    if (!body.workspace_id || !body.country || !body.marketplaces?.length) {
      return new Response(JSON.stringify({ error: "workspace_id, country, marketplaces required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE);
    const trendKeywords = [body.keyword, body.category].filter(Boolean) as string[];

    // Cache lookup — 24h TTL (products only; trends always live if requested)
    if (!body.forceRefresh) {
      const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { data: cached } = await supabase
        .from("trending_products")
        .select("*")
        .eq("workspace_id", body.workspace_id)
        .eq("country", body.country)
        .in("marketplace", body.marketplaces)
        .gte("fetched_at", cutoff)
        .order("trend_ratio", { ascending: false })
        .limit(60);
      if (cached && cached.length > 0) {
        const trends = await fetchGoogleTrends(trendKeywords, body.country, body.timeRange ?? "today 12-m");
        return new Response(JSON.stringify({ products: cached, trends, cached: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // Live fetch — parallel
    const tasks: Promise<any[]>[] = [];
    if (body.marketplaces.includes("amazon")) tasks.push(fetchAmazon(body.country, body.category, body.keyword));
    if (body.marketplaces.includes("flipkart") && body.country === "IN") tasks.push(fetchFlipkart(body.keyword, body.category));
    const trendsPromise = fetchGoogleTrends(trendKeywords, body.country, body.timeRange ?? "today 12-m");

    const [productLists, trends] = await Promise.all([Promise.all(tasks), trendsPromise]);
    const results = productLists.flat();

    const enriched = results.map((p) => ({
      ...p,
      workspace_id: body.workspace_id,
      category: body.category ?? null,
      trend_ratio: estimateTrendRatio(p.rating, p.review_count),
      trend_data: null,
      fetched_at: new Date().toISOString(),
    }));

    if (enriched.length > 0) {
      await supabase.from("trending_products").insert(enriched);
    }

    await supabase.from("product_research_queries").insert({
      workspace_id: body.workspace_id,
      user_id: (await supabase.auth.getUser(req.headers.get("Authorization")?.replace("Bearer ", "") ?? "")).data.user?.id ?? "00000000-0000-0000-0000-000000000000",
      filters: body,
      result_count: enriched.length,
    }).then(() => {}).catch(() => {});

    enriched.sort((a, b) => (b.trend_ratio ?? 0) - (a.trend_ratio ?? 0));

    return new Response(JSON.stringify({ products: enriched, trends, cached: false }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    console.error("product-research error:", e);
    return new Response(JSON.stringify({ error: e.message ?? String(e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
