# Landing Page Analyzer (CRO) — Plan

CRO module-e notun **"Landing Page"** tab add korbo. User URL dile ekta edge function page fetch korbe, PageSpeed metrics anbe, screenshot niye Lovable AI (Gemini) diye analyze korbe, ar structured report dekhabe.

## 1. Backend — notun edge function `analyze-landing-page`

Input: `{ url, workspace_id }`

Steps:
1. **Validate URL** (zod: valid https URL).
2. **Page Speed** — Google PageSpeed Insights public API call:
   `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=<url>&strategy=mobile&category=performance`
   (no API key needed for low volume; optional `PAGESPEED_API_KEY` secret later).
   Extract: `performance_score, LCP, FCP, CLS, TBT, TTI, speed_index`.
3. **HTML fetch** — plain `fetch(url)` → extract `<title>`, meta description, H1 count, form count, button count, image count with/without alt, viewport meta.
4. **Screenshot** — Firecrawl `/v2/scrape` with `formats: ['screenshot', 'markdown']` (Firecrawl connector already usable; if not connected, prompt user). Screenshot = above-the-fold PNG.
5. **AI analysis** — Lovable AI Gateway, model `google/gemini-3-flash-preview`, multimodal request:
   - Input: screenshot (image_url), markdown body, extracted metrics
   - `Output.object` schema:
     ```ts
     {
       overall_score: number (0-100),
       above_the_fold: { verdict, headline_clarity, value_prop_present, hero_cta_visible, issues[], suggestions[] },
       cta: { primary_cta_text, placement_score, count, issues[], suggestions[] },
       speed: { score, lcp_verdict, cls_verdict, biggest_bottleneck, suggestions[] },
       conversion_killers: [{ severity: 'critical'|'warning', title, why, fix }],
       quick_wins: string[]
     }
     ```
6. **Persist** — insert row into `landing_page_audits`, return full report.

## 2. Database — `landing_page_audits`

```sql
create table public.landing_page_audits (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  url text not null,
  performance_score int,
  lcp_ms numeric, fcp_ms numeric, cls numeric, tbt_ms numeric,
  screenshot_url text,          -- data URL or Firecrawl-hosted
  report jsonb not null,        -- full AI structured output
  created_at timestamptz default now()
);
-- GRANTs (authenticated RW, service_role ALL) + RLS via is_workspace_member(workspace_id)
-- index (workspace_id, created_at desc)
```

History table so user can compare audits over time.

## 3. Frontend — notun tab in `AdOptimizer.tsx`

Add 5th tab `landing` in `TABS`:
`{ id: "landing", label: "Landing Page", icon: Gauge }`

New component: `src/components/ad-optimizer/LandingPageTab.tsx`

Layout:
```
┌────────────────────────────────────────────┐
│ [ URL input ______________ ] [Analyze btn] │  ← form
├────────────────────────────────────────────┤
│ Overall Score: 72/100  ●●●○○               │
├──────────────┬─────────────────────────────┤
│ Screenshot   │ Speed card (LCP, CLS, ...)  │
│ (above fold) ├─────────────────────────────┤
│              │ Above-the-fold card         │
│              │ CTA card                    │
├──────────────┴─────────────────────────────┤
│ 🔴 Conversion Killers (list w/ severity)   │
│ ✅ Quick Wins                              │
├────────────────────────────────────────────┤
│ Previous audits (dropdown, click to load)  │
└────────────────────────────────────────────┘
```

Hook: `useLandingPageAnalyzer(workspaceId)`
- `analyze(url)` → invoke edge function, toast on error (rate limit / credits)
- `history` → query `landing_page_audits` last 10

Loading state: skeleton with progress steps ("Fetching page… Running speed test… AI analyzing…"). Analysis usually ~15–25s.

## 4. Dependencies / Secrets

- **Lovable AI** — already enabled (`LOVABLE_API_KEY` present).
- **Firecrawl** — need to check `list_connections`; if not linked, prompt user to connect before shipping screenshot step. Fallback: skip screenshot, send only HTML markdown to AI (degraded quality).
- **PageSpeed** — no key for MVP.

## 5. Order of execution

1. DB migration for `landing_page_audits`.
2. Edge function `analyze-landing-page` (PageSpeed + fetch + Firecrawl + Gemini).
3. `useLandingPageAnalyzer` hook.
4. `LandingPageTab` component + register in `AdOptimizer.tsx`.
5. Test with real URL, tune AI prompt.

## Out of scope (v1)

- A/B test simulator, heatmap, form-field level analysis, competitor comparison, mobile vs desktop toggle (mobile default), scheduled re-audits.

Approve korle implement kori. Firecrawl connect kora ache ki na jani na — check korbo, na thakle screenshot skip kore MVP dibo, pore add korte parbe.
