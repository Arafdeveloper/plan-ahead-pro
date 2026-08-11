# Ads Breakdown Visualisation in Meta Ads Auditor

Add a "Breakdowns" section to the Ads Auditor page, directly below AI Diagnosis, showing Meta ad breakdown charts for the currently selected campaign (or all campaigns).

## What the user sees

- A new section titled **Breakdowns** under AI Diagnosis.
- A row of toggle chips to pick which breakdowns to display. Selected chips persist per user (localStorage).
  - Default ON: **Gender**, **Country / Region**, **Placement**
  - Also available: Age, Age & Gender, Platform, Device, Day, Time of Day, Demographics (age+gender+country combined view)
- Each enabled breakdown renders its own card:
  - Placement / Platform / Device / Gender → donut chart of spend share + a compact table (spend, impressions, clicks, CTR, purchases, ROAS)
  - Country, Age, Age & Gender, Time of Day → horizontal bar chart + table
  - Day → line chart over the selected date range
- Metric selector per section (Spend / Impressions / Clicks / Purchases / ROAS) so the same chart can be re-cut.
- Data respects the global date range picker and the campaign selected in the left rail.
- A "Load / Refresh breakdowns" button fetches missing dimensions from Meta; cached rows are used instantly.

## Technical approach

Backing pieces already exist:
- `ad_breakdown_metrics` table (workspace_id, campaign_id, date_from, date_to, breakdown_key, breakdown_value, meta_raw)
- `facebook-sync-breakdown` edge function which fetches one breakdown dimension at campaign level and upserts rows

New work:

1. `src/lib/ad-breakdowns.ts`
   - Breakdown registry: id, label, Meta `breakdown_key` (e.g. `publisher_platform,platform_position`, `country`, `age`, `gender`, `age,gender`, `impression_device`, `hourly_stats_aggregated_by_advertiser_time_zone`), chart type, and whether it uses `time_increment` (Day).
   - `parseBreakdownRow(meta_raw)` → normalised metrics (spend, impressions, clicks, ctr, purchases, revenue, roas) reusing the same action parsing style as `campaign-audit.ts`.
   - Aggregation helper that groups rows by dimension label and sorts by spend.

2. `src/hooks/useAdBreakdowns.ts`
   - Reads `ad_breakdown_metrics` for the workspace + active date range + selected breakdown keys.
   - `syncBreakdown(key)` invokes `facebook-sync-breakdown` with `{ workspace_id, breakdown_key, since, until, time_increment? }`, then refetches.
   - Auto-triggers a sync for an enabled breakdown that has no cached rows for the current range.

3. `src/components/ads/BreakdownSection.tsx`
   - Chip selector + grid of `BreakdownCard`s (donut / bar / line via recharts), loading and empty states, campaign filter applied client-side on `campaign_id`.
   - Theme-safe: chart colours from the existing 5-colour HSL token palette, no hardcoded hex.

4. `src/pages/AdsAuditor.tsx`
   - Render `<BreakdownSection campaignId={selectedId} />` between the AI Diagnosis section and Key Metrics.

No database migration and no edge function changes are required.
