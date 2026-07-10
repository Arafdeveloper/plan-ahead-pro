# Product Research Tool — Full Build Plan

Expanding the existing `/admin/product-research` page (Phase 1 already ships Amazon + Flipkart cards) into the complete tool you described.

## Scope changes vs. what already exists
- Keep existing edge function `product-research`, extend it.
- Reuse existing tables `trending_products`, `product_shortlist`, `product_research_queries`. Do NOT create `saved_products` — we already have `product_shortlist` with RLS. (Your spec disables RLS, which we won't do; multi-tenant RLS is a core project rule.)
- Design tokens only — no hardcoded `#0d0e14` / `#7c6ff7`. We already have a dark theme + purple primary in `index.css`. DM Sans will be added as the page font.

## Sections & components

1. **Filters bar** (`FiltersBar.tsx` — extend)
   - Countries: IN, US, GB, BD, AE, SA, AU, CA, DE, FR, Global
   - Marketplace chips: Amazon, Flipkart, eBay, Walmart, AliExpress, Daraz (Phase 1 wires Amazon + Flipkart; others show "coming soon" toast)
   - Categories expanded to the 9 you listed
   - Time period selector: 7d / 30d / 3m / 1y → passed as `timeRange` to Google Trends
   - Primary "Research Trends" button

2. **Trend summary cards** (`TrendSummaryCards.tsx` — new)
   - Trending Now, Rising Fast, High Demand, Low Competition — computed from returned products (top by trend_ratio, biggest rating*reviews delta, most reviews, lowest review_count with high rating)

3. **Google Trends chart** (`GoogleTrendsChart.tsx` — new)
   - Recharts LineChart, multi-keyword (up to 5), color-coded, peak annotation, Trending↑/Declining↓ badge
   - Data from Apify `emastra/google-trends-scraper` via edge function

4. **Amazon Bestsellers grid** — reuse `ProductCard`, add rank badge, sparkline (Recharts mini area), opportunity score

5. **Flipkart grid** (India only) — same card layout

6. **Multi-marketplace comparison table** (`MarketplaceCompareTable.tsx` — new) — fuzzy-title match across marketplaces

7. **Trend analysis chart** (`TrendAnalysisPanel.tsx` — new) — 12-mo interest, country compare (IN/US/Global), related keywords, seasonality hint, AI 3-mo prediction

8. **AI Opportunity Analyzer** (`OpportunityPanel.tsx` — new)
   - Button → calls new edge function `product-opportunities` using **Lovable AI Gateway** (`openai/gpt-5.5`), NOT Claude directly. This matches project standards and needs no new secret.
   - Returns structured JSON (5 opportunities with demand, competition, margin, best marketplace, audience, price range, seasonality)

9. **Saved Products tab** — extend existing shortlist:
   - Add `notes`, `tags text[]`, `status` (Researching/Testing/Active/Dropped) to `product_shortlist`
   - Inline editing on cards

## Edge functions

- `product-research` (extend): add `timeRange`, run Google Trends actor in parallel, return `{ products, trends, cached }`
- `product-opportunities` (new): takes `{ products, country, category }` → Lovable AI structured output

Apify calls stay server-side (never `VITE_APIFY_TOKEN` in the browser — that leaks the token).

## Database migration
Single migration adding to existing `product_shortlist`:
```sql
ALTER TABLE public.product_shortlist
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'Researching';
```

## Loading UX
Progress bar with staged labels: "Scanning Amazon…" → "Fetching Flipkart…" → "Analyzing Google Trends…" driven by the parallel Promise.all in the edge function response.

## Deviations from your spec (need your OK)
1. **No `saved_products` table / no `disable row level security`** — reuse `product_shortlist` with RLS. Disabling RLS on a multi-tenant table would expose every workspace's saves to every user.
2. **Apify token stays server-side** in the edge function; no `VITE_APIFY_TOKEN`.
3. **AI = Lovable AI Gateway (gpt-5.5)** instead of a direct Claude key — no new secret needed and matches project defaults. Can switch if you want.
4. **Marketplaces beyond Amazon/Flipkart** ship as UI chips first, wired to real actors in a follow-up (each needs its own Apify actor + normalizer; doing all 6 in one pass would balloon this).

Confirm those 4 and I'll implement.
