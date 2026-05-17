## Goal

Restructure the **Sales tab** top metric cards on the Dashboard to match the uploaded screenshot layout, plus add **Total Sale Amount** and **Orders Created** (from Meta ads "onsite_conversion.purchase" / orders action) next to **Total Sales**.

## Target Layout (Sales Tab — top section)

**Row 1 (5 cards):**
1. মোট খরচ (Total Spend) — `$13,408` + subtext: `{N} campaigns`
2. মোট Reach (Total Reach) — `4.1M` + subtext: `{N}M impressions`
3. Avg ROAS — `9.09x` + subtext: `Target: 3x+` (green if ≥3)
4. Avg CTR — `5.38%` + subtext: `Benchmark: 1.2–2.5%` (green if ≥2)
5. Avg CPC — `$0.04` + subtext: `Benchmark: $0.80+`

**Row 2 (3 cards + Total Sale + Orders Created = 5 cards):**
1. Avg Frequency — `2.09` + subtext: `Danger zone: 3+` (amber if ≥3)
2. Avg CPM — `$1.77` + subtext: `Very efficient` / `Average` / `High` based on value
3. Cost/Result — `$2.99` + subtext: `{N} results`
4. **Total Sale Amount** — `${revenue}` (already exists, move here)
5. **Orders Created** — count from Meta `onsite_conversion.purchase` / `omni_purchase` actions

## Data Sources

All values already aggregated in `useGoalBasedDashboard`:
- `totalSpend`, `totalImpressions`, `avgRoas`, `avgCtr`, `totalRevenue`, `totalConversions` ✅ available
- **New aggregates needed** in `useGoalBasedDashboard.ts`:
  - `totalReach` — sum `reach` from `ad_metrics` (already a column)
  - `avgCpc` — `totalSpend / totalClicks`
  - `avgFrequency` — weighted: `totalImpressions / totalReach`
  - `avgCpm` — `(totalSpend / totalImpressions) * 1000`
  - `costPerResult` — `totalSpend / totalConversions` (= existing CPA)
  - `totalResults` — `totalConversions`
  - `campaignCount` — distinct `campaign_id` count
  - `ordersCreated` — parse from `meta_raw.actions[]` where `action_type` in (`onsite_conversion.purchase`, `omni_purchase`, `purchase`) — sum values

## Files to Change

1. **`src/hooks/useGoalBasedDashboard.ts`** — extend `TabMetrics` interface with new fields above; compute them in the aggregation loop.
2. **`src/components/dashboard/SalesTab.tsx`** — replace current Row 1 + Row 2 of `ThemedMetricCard`s with the 5+5 grid described above. Remove `costPerSale` card (duplicated by Cost/Result). Keep ProfitBreakdown, GoalsSection, charts unchanged.
3. **`src/contexts/LanguageContext.tsx`** — add translation keys: `totalReach`, `avgCpc`, `avgFrequency`, `avgCpm`, `costPerResult`, `ordersCreated`, plus benchmark subtext strings (EN + BN).

## Out of Scope

- No changes to Leads / Engagement / Awareness / Traffic tabs
- No changes to charts, AI summary card, goals, or profit breakdown
- No edge function / DB / backend changes — all data already synced
