## Scope

Pull everything the Clarity Data Export API actually returns (single endpoint: `project-live-insights`, last 1–3 days, 10 req/day cap) and surface it inside the existing CRO → Clarity tab. Add an AI Diagnose button that feeds the aggregated metrics to Lovable AI for CRO recommendations.

## What gets built

**1. Edge function `clarity-metrics` (update)**
- Request all useful dimension combos in one call: `URL`, `Device`, `Browser`, `OS`, `Country`
- Return the full raw payload (already does this)

**2. New edge function `clarity-diagnose`**
- Input: summarized metrics JSON
- Calls Lovable AI Gateway (`openai/gpt-5.5`) with a CRO-expert system prompt
- Returns structured JSON: `{ issues: [{severity, title, fix, expectedImpact}], priority: [...] }`

**3. `useClarityMetrics.ts` (expand `summarize`)**
Extract from the raw payload:
- KPI totals: Sessions, Users, Engaged Sessions, Avg Engagement Time, Scroll Depth, Rage/Dead/Quickback clicks, Excessive Scroll, JS Errors, Bot Sessions
- Breakdown tables: by Device, Browser, OS, Country
- Top URLs by: rage clicks, dead clicks, sessions

**4. `ClarityTab.tsx` sections**
- **KPI grid** (polish existing 8 cards; color thresholds: scroll depth green >60%, rage-click rate red >5%, dead-click rate red >10%)
- **Scroll Depth bar** — single horizontal bar + "⚠ X% of visitors may never reach your CTA" if avg <50%
- **Breakdown tabs** (Device | Browser | OS | Country) — small sortable table with sessions + engagement time per row
- **Top Friction URLs** — table of URLs with highest rage/dead click counts
- **AI Diagnose card** — button → calls `clarity-diagnose` → renders issue cards (red/yellow/green by severity) with fix + expected impact + priority checklist
- Keep the existing dashboard/heatmap/recordings deep-links (only way to view those)

## Not included (API doesn't support it)

- 7/14/30-day trends, bounce-rate line chart, per-selector click lists, recordings table, heatmap embed, custom date range, hourly caching (10 req/day cap makes this moot — user hits Refresh manually)

## Files

- edit `supabase/functions/clarity-metrics/index.ts` — add `URL` + `Country` dimensions
- create `supabase/functions/clarity-diagnose/index.ts`
- edit `src/hooks/useClarityMetrics.ts` — expand `summarize()` with breakdowns + top URLs
- edit `src/components/ad-optimizer/ClarityTab.tsx` — add sections
- create `src/components/ad-optimizer/ClarityDiagnose.tsx`

## Security reminder

The Bearer token pasted in chat earlier is compromised — rotate it in Clarity → Settings → Data Export before using the tab.
