
## What's Already Built ✅
- Auth system (email login/signup, forgot/reset password)
- App shell with dark sidebar (Dashboard, Ads, Orders, Landing Pages, Insights, Leads, Settings)
- Supabase schema: workspaces, workspace_members, profiles, ad_connections, ad_metrics, orders, sessions, events, recordings, leads, insights, user_roles
- Workspace auto-creation on signup
- Protected routes

## What's Missing — Organized by Phase

### Phase A: Database Schema Updates
The PRD requires tables/columns not yet in the schema:
1. **Create `csv_uploads` table** — tracks uploaded files (filename, platform, row_count, date_range, uploaded_by)
2. **Add columns to `ad_metrics`** — `source` (api|csv), `upload_id` (FK to csv_uploads), `signal` (scale|pause|watch), `ad_set_name`, `ad_name`
3. **Add `margin_pct` to `orders`** table
4. **Create `calc_ad_metrics` trigger** — auto-computes CTR, CPA, ROAS, and signal classification on insert/update
5. **Create `compute_profit` trigger** — auto-computes profit and margin_pct on orders insert/update
6. **Add performance indexes** from PRD (ad_metrics by ws+date, signal; orders by ws+date; events by session; leads by ws+status; insights by ws+created_at)

### Phase B: Design System Update
1. **Update `index.css`** — Add PRD colors as CSS tokens: Primary navy `#0F1F3D`, Success `#057A55`, Warning `#8E4B10`, Danger `#9B1C1C`
2. **Add signal animations** — CSS keyframes for pulsing dots (green/amber/red), card fade-up with stagger, count-up values
3. **Add Inter font** from Google Fonts

### Phase C: CSV Upload Dashboard (Week 2 — Flagship Feature)
This is the biggest piece. Broken into sub-steps:

1. **Install PapaParse** — CSV parsing library
2. **Create `CsvUploadZone.tsx`** — Drag & drop + file picker, accepts .csv/.xlsx, loading animation
3. **Create CSV column auto-detection utility** — Fuzzy key matching for campaign, platform, spend, impressions, clicks, conversions, revenue, date (supports any language/order)
4. **Create signal classification engine** — `classify(row)`: Scale (ROAS≥3 & CTR≥2%), Pause (ROAS<1 or CPA>$50), Watch (everything else)
5. **Create `MetricCard.tsx`** — KPI card with count-up animation, signal dot (pulsing), signal label, colored bottom stripe
6. **Create `SignalBadge.tsx`** — Scale/Pause/Watch pill with pulse animation
7. **Create `AiSignalBar.tsx`** — Top summary bar: X to Scale, X to Pause, X to Watch + total revenue + estimated profit
8. **Create `PlatformTab.tsx`** — Filter tabs: All / Facebook / Google / TikTok (only shown if data exists)
9. **Create `SpendRevenueChart.tsx`** — Grouped bar chart (Recharts) with grow animation
10. **Create `RoasBarViz.tsx`** — Custom animated horizontal ROAS bars, color-coded by signal
11. **Create `CampaignTable.tsx`** — Sortable table with color-coded CTR/CPA/ROAS cells, platform badge, signal badge
12. **Wire up `/dashboard` page** — Assemble all components, CSV state in React Context, persist in sessionStorage

### Phase D: Remaining Screens
1. **`/ads`** — Reuse CSV dashboard components, add date range filter, campaign drilldown, connect ads banner
2. **`/orders`** — Metric cards (Revenue, Cost, Ad Spend, Profit, Margin%), stacked bar + profit line chart, order table, CSV import
3. **`/analytics` (Landing Pages)** — Page URL selector, heatmap placeholder, scroll map, session table, replay placeholder
4. **`/insights`** — Card grid with colored left border, filter bar (All/Critical/Positive/Warning), mark done checkbox
5. **`/leads`** — Lead table with status pipeline, add lead modal, side drawer for detail
6. **`/settings`** — Tabs: Workspace, Team, Integrations, Tracking Script, Billing

### Phase E: State Management & Integration
1. **Create `WorkspaceContext`** — currentWorkspace, csvData, activePlatform
2. **Persist csvData in sessionStorage**
3. **All Supabase queries filtered by workspace_id**
4. **Save parsed CSV data to Supabase** (csv_uploads + ad_metrics tables)

### Phase F: Polish & Empty States
1. Every screen gets a friendly empty state with clear CTA
2. Toast notifications for upload success, signals
3. Responsive layout adjustments

---

## Recommended Build Order
1. **Phase A** (DB schema) — do first, needed by everything
2. **Phase B** (Design system) — do second, affects all UI
3. **Phase C** (CSV Dashboard) — the flagship feature, Week 2 focus
4. **Phase D** (Other screens) — build incrementally
5. **Phase E** (State/integration) — wire up as screens are built
6. **Phase F** (Polish) — final pass

## Dependencies to Install
- `papaparse` + `@types/papaparse` — CSV parsing
- `framer-motion` — animations (or use CSS keyframes to keep bundle small)
