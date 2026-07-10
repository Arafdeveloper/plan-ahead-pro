# Product Research Feature — Plan

Ekta notun **Product Research** module jekhane user Amazon, Flipkart, eBay, Walmart, AliExpress etc. theke trending products dekhte parbe with product link, trend ratio (month/year), and country selector (India default, US/UK/other switchable).

---

## 1. User Flow

1. Sidebar theke **"Product Research"** page open korbe (`/product-research`)
2. Filters bar:
   - **Country** dropdown (IN, US, UK, CA, AU, DE, JP…)
   - **Marketplace** multi-select (Amazon, Flipkart, eBay, Walmart, AliExpress)
   - **Timeframe** (7d / 1m / 3m / 6m / 1y)
   - **Category** (Electronics, Fashion, Home, Beauty…)
   - **Search keyword** (optional)
3. **"Find Trending Products"** button click → loading state → results grid
4. Each product card:
   - Image, title, price, marketplace badge, country flag
   - **Trend ratio** (e.g. "+245% ↑ last 30d") with mini sparkline
   - Rating, review count, estimated monthly sales (if available)
   - **"View on {marketplace}"** external link button
   - **"Save to shortlist"** star button
5. Detail modal on card click: full trend chart (Recharts line), price history, related keywords, competitor products
6. **Shortlist tab**: saved products for later review

---

## 2. Data Sources (Research Approach)

Direct scraping of Amazon/Flipkart is against ToS + heavily bot-protected. Use these instead:

| Source | Purpose | Access |
|---|---|---|
| **Apify actors** (already have `APIFY_API_TOKEN` ✅) | Amazon/Flipkart/eBay product scrapers, bestseller lists | Existing secret, ready to use |
| **Google Trends (unofficial API via SerpAPI or pytrends-like endpoint)** | Trend ratio %, interest over time, geo-scoped | Needs `SERPAPI_KEY` OR Apify Google Trends actor |
| **Amazon Bestsellers / Movers-and-Shakers** via Apify | Native "trending" signal | Apify |
| **Flipkart trending** via Apify Flipkart actor | India-specific | Apify |

**Recommendation:** Start with **Apify only** (already connected). Add SerpAPI later for richer Google Trends data if needed.

---

## 3. Architecture

```text
[User] → ProductResearch.tsx (filters + grid)
           │
           ▼
      useProductResearch hook
           │
           ▼
   supabase.functions.invoke('product-research')
           │
           ▼
   Edge Function: product-research
           ├─→ Apify: Amazon Bestsellers actor  (per country)
           ├─→ Apify: Flipkart trending actor   (IN only)
           ├─→ Apify: eBay/Walmart actors       (optional)
           ├─→ Apify: Google Trends actor       (for trend ratio)
           │
           ├─→ Normalize + merge results
           ├─→ Compute trend_ratio = (current_period_interest / previous_period_interest - 1) * 100
           ├─→ Cache in DB (24h TTL per country+marketplace+category)
           └─→ Return unified product list
```

Caching is critical — Apify calls are slow (30–90s) and cost credits. Serve from cache first, refresh in background.

---

## 4. Database (new tables)

- **`product_research_queries`** — user_id, workspace_id, filters JSONB, created_at (search history)
- **`trending_products`** — cache table:
  - marketplace, country, category, product_id (marketplace-native), title, image_url, price, currency, product_url, rating, review_count, estimated_sales, trend_ratio, trend_data JSONB (sparkline points), fetched_at
  - Unique index on (marketplace, country, product_id)
- **`product_shortlist`** — user_id, workspace_id, trending_product_id (or embedded product snapshot), notes, created_at

All tables: RLS with `is_workspace_member()`, GRANTs to authenticated + service_role.

---

## 5. Edge Function: `product-research`

Input: `{ country, marketplaces[], category, timeframe, keyword?, forceRefresh? }`

Steps:
1. Check `trending_products` cache (fetched_at > now - 24h) — return if hit and `!forceRefresh`
2. Parallel Apify actor runs per selected marketplace
3. For each product, run Google Trends actor on product title (batched) to get trend_ratio
4. Upsert into `trending_products`
5. Return sorted by trend_ratio desc

Uses existing `APIFY_API_TOKEN`. No new secrets needed for v1.

---

## 6. UI Components (new)

- `src/pages/ProductResearch.tsx` — main page
- `src/components/product-research/FiltersBar.tsx` — country/marketplace/timeframe/category
- `src/components/product-research/ProductCard.tsx` — trending product card with sparkline
- `src/components/product-research/ProductDetailModal.tsx` — full trend chart + related
- `src/components/product-research/ShortlistTab.tsx` — saved products
- `src/hooks/useProductResearch.ts` — query + cache + shortlist mutations

Sidebar: add "Product Research" entry with `Search` or `TrendingUp` icon.

---

## 7. Phased Rollout

**Phase 1 (MVP)** — Amazon India + US bestsellers via Apify, static category list, trend ratio from Apify Google Trends actor, product cards + external link, shortlist.

**Phase 2** — Add Flipkart (IN), eBay, Walmart. Detail modal with full trend chart + price history.

**Phase 3** — AliExpress, keyword search across marketplaces, AI-powered "why is this trending?" summary via Lovable AI Gateway, export to CSV.

---

## 8. Open Questions (need your input before building)

1. **Marketplaces priority** — Phase 1 e ki shudhu **Amazon (IN + US) + Flipkart (IN)** start korbo, naki eBay/Walmart o chai?
2. **Trend ratio source** — Apify Google Trends actor (free-ish, slower) diye start korbo, na ki tumi later SerpAPI key add korbe (faster, paid)?
3. **Categories** — fixed list (Electronics, Fashion, Home, Beauty, Toys, Sports, Books) na ki dynamic per marketplace?
4. **Shortlist scope** — per-user na per-workspace shared?

Confirm korle Phase 1 build shuru korbo.
