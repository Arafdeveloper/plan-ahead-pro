# Client Source & Revenue Breakdown (Clients section)

Goal: see where clients come from, how much each source pays monthly, and which channel is growing — styled like the uploaded "Lead growth by channel" chart.

## What you'll get
1. **Source field on every client** — pick from: Upwork, Fiverr, Referral, WhatsApp, YouTube, Email, Social (FB/IG/LinkedIn), Website, Other. Grouped as **Marketplace** (Upwork, Fiverr) vs **Off-marketplace** (everything else).
2. **New "Growth Insights" panel at the top of /admin/clients**
   - Headline row: Off-marketplace trend (Rising / Flat / Falling), Marketplace trend, Crossover month (when off-marketplace overtook marketplace).
   - **Lead growth by channel** — smooth line/area chart, new clients per month (last 9 months), Marketplace solid blue vs Off-marketplace dashed green, like your screenshot.
   - **Monthly revenue by source** — bar chart + table: clients count, total monthly $, avg $ per client, share %.
   - **Top growth opportunity** card: highest avg-value source and fastest-growing source, with a one-line suggestion ("Referral clients pay 2.1x more — invest here").
3. **Client form + card**: source dropdown in add/edit; small source badge on each client card; filter clients by source.
4. Day/Night + EN/BN compatible, $ prefix.

## Technical details
- Migration: `ALTER TABLE clients ADD COLUMN source text DEFAULT 'other'`, `source_detail text` (optional note, e.g. referrer name). Monthly amount reuses existing `monthly_value`; month bucketing uses `contract_start` falling back to `created_at`. Excludes trashed clients.
- Trend = slope of last 3 months vs previous 3 (±15% = flat).
- New `src/components/clients/ClientGrowthInsights.tsx` (Recharts, semantic HSL tokens), hooked into the Clients page; source added to client form, `ClientCard`, and filters.
- No change to RLS (existing workspace policies cover the new columns).
