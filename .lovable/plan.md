
# AdliQ AI Meta Ads Auditor — Logic & Plan

Design comes later. This plan pins **what data we have**, **what we compute**, **what rules fire**, and **how the page is structured per-campaign**. No UI code yet.

---

## 1. Data foundation

We already sync Meta data into `ad_metrics` (row per date × level). Existing columns cover: `spend, revenue, impressions, clicks, conversions, ctr, cpa, roas, conversions_value, campaign_id/name, adset_id/name, ad_id/name, creative_thumb_url, meta_raw (JSONB), date, level, effective_status, objective`.

**Gap vs. requirement:** the auditor needs video + funnel fields that live inside `meta_raw.actions` / `video_play_actions` but are not top-level columns:

- `video_3s_views` (video_play_actions → `video_view`)
- `thruplays` (`video_thruplay_watched_actions`)
- `outbound_clicks`
- `landing_page_views` (LPV)
- `add_to_cart`, `initiate_checkout`, `purchase` (already partially in `conversions`)
- `frequency`, `reach`

**Decision:** do NOT alter the schema. Extract these on read from `meta_raw` via a shared derivation helper `deriveCampaignMetrics(rows)`. Keeps the sync path untouched and works for both CSV and Meta rows. If a field is missing → show `—` and mark the dependent card "unavailable" instead of faking a value.

---

## 2. Core derivation module — `src/lib/campaign-audit.ts`

Single pure module. Every card, chart, funnel, diagnosis reads from it. One source of truth = no drift.

```ts
type CampaignAudit = {
  campaign_id, campaign_name, status, objective,
  // raw
  spend, revenue, impressions, clicks, reach, frequency,
  video_3s, thruplays, outbound_clicks, lpv,
  atc, ic, purchases,
  // computed
  roas, cpa, cpm, cpc, ctr, aov,
  hook_rate, hold_rate, outbound_ctr,
  lpv_rate, cost_per_lpv,
  atc_rate, checkout_rate, purchase_rate,
  purchase_from_checkout, purchase_per_100_lpv,
  revenue_per_lpv,
  // scores 0–100
  creative_score, traffic_score, landing_score, checkout_score,
  overall_score,
  // classification
  campaign_label: 'winner'|'scale'|'monitor'|'optimize'|'kill',
  // yesterday deltas
  deltas: Record<metric, { prev, pct, dir }>,
  // diagnoses (rule engine output)
  diagnoses: Diagnosis[]
}
```

### Formulas (locked)

```
hook_rate       = video_3s / impressions * 100
hold_rate       = thruplays / video_3s * 100
outbound_ctr    = outbound_clicks / impressions * 100
ctr             = clicks / impressions * 100
cpm             = spend / impressions * 1000
cpc             = spend / clicks
lpv_rate        = lpv / clicks * 100          (Link Click → LPV)
cost_per_lpv    = spend / lpv
atc_rate        = atc / lpv * 100
checkout_rate   = ic / atc * 100
purchase_rate   = purchases / lpv * 100
purchase_from_checkout = purchases / ic * 100
purchase_per_100_lpv   = purchases / lpv * 100
roas            = revenue / spend
cpa             = spend / purchases
aov             = revenue / purchases
revenue_per_lpv = revenue / lpv
```

Every divisor is guarded — zero denominators return `null`, never `Infinity`/`NaN`. Cards render `null` as `—`.

### Scoring (weighted, all 0–100)

```
Creative Score = 0.25*hookScore + 0.20*holdScore + 0.25*ctrScore
               + 0.15*lpvScore  + 0.15*purchaseScore
Traffic Score  = weighted(ctr, outbound_ctr, cpc vs benchmark)
Landing Score  = weighted(lpv_rate, cost_per_lpv, revenue_per_lpv)
Checkout Score = weighted(atc_rate, checkout_rate, purchase_from_checkout)
Overall        = 0.35*creative + 0.20*traffic + 0.25*landing + 0.20*checkout
```

Each sub-score maps a metric to 0–100 via benchmark bands from the brief (e.g. hook_rate: <20→40, 20–30→70, 30+→95). Bands centralized as `BENCHMARKS` constants.

**Health color:** `<60 red, 60–74 orange, 75–89 yellow, 90+ green`.

### Campaign classification

```
overall >=90 AND roas >=3   → winner
overall >=80 AND roas >=2   → scale
overall >=65               → monitor
overall >=50               → optimize
else                       → kill
```

---

## 3. Rule-based AI diagnosis engine — `src/lib/audit-rules.ts`

Pure function `runRules(audit) → Diagnosis[]`. Each rule = `{ id, when(a), diagnosis, recommendations[], severity }`. Ships with all 5 rules from the brief:

1. `ctr<1 AND hook_rate<20` → Weak Creative
2. `ctr>2 AND lpv_rate<80` → Landing Page Speed
3. `lpv_rate>90 AND purchase_rate<2` → LP Conversion Problem
4. `atc_rate>10 AND purchase_rate<3` → Checkout Problem
5. `frequency>3 AND ctr_dropping (vs 7d avg)` → Creative Fatigue

Extensible: adding a rule = one array entry. No AI cost, deterministic, testable. (Optional Lovable AI narrative summary later — not in v1.)

---

## 4. Data hook — `src/hooks/useCampaignAudit.ts`

Inputs: `{ workspace_id, dateRange, filters }`. Fetches `ad_metrics` for range + previous same-length range (for deltas), groups by `campaign_id`, feeds each group into `deriveCampaignMetrics()` → returns `CampaignAudit[]`. Also returns `dailySeries` per campaign for charts.

Reuses existing `useDateRange`. No new context.

---

## 5. Page architecture — `/admin/ads-auditor` (new route)

```
AdsAuditor.tsx
├─ Filters bar   (Campaign multi-select, Ad Set, Ad, Date, Platform, Device)
├─ Campaign list rail (left, ~280px)
│    Each item: name, status badge (winner/scale/…), overall score ring, spend
│    → click selects a campaign
└─ Campaign detail (right, fills)
     ├─ KPI grid (11 cards, per-campaign, with yesterday delta)
     ├─ Overall Health Score + 4 sub-score bars
     ├─ AI Diagnosis panel (rule output, severity-sorted)
     ├─ Creative Analysis (hook, hold, outbound CTR + quality score)
     ├─ Traffic Quality block
     ├─ Funnel viz (6 stages, drop % between each)
     ├─ Revenue Analysis (revenue, ROAS, CPA, AOV, rev/LPV)
     ├─ Daily trend chart (spend/revenue/ROAS line)
     └─ Export bar (PDF / CSV / Excel)
```

Each campaign is **fully independent** — selecting a campaign swaps only the detail pane. This directly answers the user's ask: *প্রতিটা campaign-এর জন্য আলাদা metrics show করবে*.

Route registered under existing `AppLayout` in `App.tsx`, sidebar entry added.

---

## 6. Export

- CSV: flatten `CampaignAudit[]` (already computed) → `Blob` → download. No lib.
- Excel: same rows via `xlsx` (SheetJS) — add on install.
- PDF: `window.print()` with print-only CSS on the detail pane (fast v1). Upgrade to `html2canvas + jspdf` later if needed.

---

## 7. What we are NOT doing in v1

- No schema migration.
- No new edge functions (rules run client-side; Meta sync already exists).
- No visual design work — that comes after this plan is approved, in a separate step using the design directions tool.
- No cross-campaign benchmarking / cohorts (out of scope for "per-campaign decision in <30s").

---

## 8. Build order once approved

1. `src/lib/campaign-audit.ts` (formulas, scoring, classification, benchmarks)
2. `src/lib/audit-rules.ts` (5 diagnosis rules + unit tests)
3. `src/hooks/useCampaignAudit.ts` (fetch + derive + deltas)
4. `src/pages/AdsAuditor.tsx` shell + campaign rail + KPI grid
5. Creative / Traffic / Funnel / Revenue sections
6. AI Diagnosis panel + Overall Health
7. Filters + Export
8. Route + sidebar wiring

Everything above is pure logic + composition; each step is independently testable before touching the next.

---

**Approve this plan and I'll start with step 1 (the derivation module). Design polish (glassmorphism, motion) happens after the logic layer is verified on real synced Meta data.**
