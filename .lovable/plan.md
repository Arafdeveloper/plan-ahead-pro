## Scope (narrowed)

Only add these to the Ads Performance table — nothing else:

1. **Creative Score** column (0–100, color-coded, stars in tooltip)
2. **Hook Rate** column
3. **Hold Rate** column
4. **Purchase Rate per LPV** column

No traffic/landing/checkout/overall columns this round. No DB changes. No edge function changes.

## Formulas (single source of truth)

All derived from `meta_raw` actions/video events already stored per `ad_metrics` row.

```text
Hook Rate           = video_3s_views       / impressions        × 100     (%)
Hold Rate           = video_thruplay       / video_3s_views     × 100     (%)
Purchase Rate/LPV   = purchases            / landing_page_views × 100     (%)

CTR (link)          = inline_link_clicks   / impressions        × 100     (already available)
LPV Rate            = landing_page_views   / inline_link_clicks × 100     (already available)

Creative Score (0–100) = round(
    0.25 · norm(hook_rate,      target=30)   // 30% hook = full marks
  + 0.20 · norm(hold_rate,      target=25)   // 25% thruplay of 3s = full
  + 0.25 · norm(ctr_link,       target=2.5)  // 2.5% link CTR = full
  + 0.15 · norm(lpv_rate,       target=85)   // 85% LPV/click = full
  + 0.15 · norm(purchase_rate,  target=3)    // 3% purchases per LPV = full
) · 100

norm(x, target) = clamp(x / target, 0, 1)
```

Weights match the user's example (Hook 34, Hold 47, CTR 2.6, LPV 93, PR 4.1 → ~89/100 ✓).

Stars from score: `>=85→5, >=70→4, >=55→3, >=40→2, else 1`.

Color: reuse existing `healthColor()` from `src/lib/campaign-audit.ts` (green/yellow/orange/red).

## Implementation touchpoints

```text
src/lib/ad-columns.ts
  + 4 column defs under category "Creative":
      hook_rate         format: 'percent'
      hold_rate         format: 'percent'
      purchase_rate_lpv format: 'percent'
      creative_score    format: 'score'   (new format)

src/lib/campaign-audit.ts (or new src/lib/creative-score.ts — smaller, isolated)
  + computeCreativeMetrics(row)  → { hook_rate, hold_rate, purchase_rate_lpv, creative_score }
  Pure function, reads meta_raw. Zero side effects.

src/components/ads/AdsPerformanceTable.tsx
  - useMemo: Map<row_key, CreativeMetrics> computed once from rows in view
  - cell renderer:
      'percent' already handled → hook/hold/PR_LPV just need field lookup
      'score'   → colored pill with number, tooltip shows the 5 inputs + stars
  - sort comparator: numeric DESC default for score
```

## UX details

- Score cell: 44px wide pill, `bg-{healthColor}/15 text-{healthColor}`, tabular-nums, hover shows tooltip:
  ```text
  Creative Score 89/100  ★★★★★
  ─────────────────
  Hook Rate       34%
  Hold Rate       47%
  CTR (link)      2.6%
  LPV Rate        93%
  Purchase / LPV  4.1%
  ```
- Missing inputs (e.g. no video events) → cell shows `—`, not `0`. Score omits the missing weight and re-normalizes the remaining weights so text-only ads aren't punished for missing video metrics.
- All 4 columns default **hidden**; users enable via the Column Customizer under a "Creative" group. This keeps the current default view untouched.

## Not doing

- Traffic / Landing / Checkout / Overall columns (later, if you want)
- Per-ad-set or per-ad breakdown of the score — campaign-row level only for now
- Persisting scores to DB — computed client-side from `meta_raw`

Approve and I'll implement in this order: `creative-score.ts` → columns registry → renderer + tooltip → customizer group.
