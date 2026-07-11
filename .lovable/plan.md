# Marketing Strategy Planner

New page at `/admin/marketing-planner` with 3 tabs powered by Lovable AI Gateway (openai/gpt-5.5, structured output). Follows project standards — RLS on, semantic design tokens, no hardcoded colors.

## Deviations from spec (need OK)

1. **Route:** `/admin/marketing-planner` (all app routes live under `/admin`), not `/marketing-planner`.
2. **AI provider:** Lovable AI Gateway (`openai/gpt-5.5`) via edge functions — not a direct Claude key. Matches project standard, no new secret.
3. **RLS stays ON** on `marketing_plans`, scoped by `workspace_id` + `is_workspace_member()`. Disabling RLS would leak every workspace's plans across tenants.
4. **Design tokens only** — dark bg / purple accents come from existing `index.css` tokens, not hardcoded `#0d0e14` / `#7c6ff7`. Day/Night mode keeps working. DM Sans added as page-level font class.
5. **Export PDF / Share link** deferred to a follow-up (each is its own edge function + storage work). Save Plan ships now.

## Sidebar
Add "Marketing Planner" entry with `Target` icon in `AppSidebar.tsx`.

## Database (one migration)
```
marketing_plans (
  id, workspace_id, user_id, name,
  business_data jsonb, channel_recommendations jsonb,
  budget_allocation jsonb, total_budget numeric,
  expected_roas numeric, status text default 'draft',
  created_at, updated_at
)
```
Grants + RLS: workspace-member SELECT/INSERT/UPDATE/DELETE via `is_workspace_member(workspace_id)`.

## Edge functions (Lovable AI Gateway, structured output)

- `analyze-business` — input: business form → returns businessScore, maturity, strengths, weaknesses, quick wins, audience insight, 6-month outlook.
- `recommend-channels` — input: business data → returns ranked channels (all 15 listed) with fitScore, ROAS, difficulty, pros/cons, quickStartTip.
- `allocate-budget` — input: budget + goal + risk + selected channels → returns allocations, expected return, phaseStrategy, KPIs.

All three: `openai/gpt-5.5`, `structuredOutputs: true`, workspace-auth check, CORS.

## Frontend structure

```
src/pages/MarketingPlanner.tsx           tab shell + localStorage persistence
src/hooks/useMarketingPlan.ts            state: businessData / channels / allocation / save
src/components/marketing-planner/
  BusinessAnalyzerWizard.tsx             4-step wizard + progress bar
  steps/Step1BusinessInfo.tsx
  steps/Step2Audience.tsx
  steps/Step3Product.tsx
  steps/Step4Goals.tsx
  AnalysisResults.tsx                    score ring, maturity, strengths/weaknesses/wins cards
  ChannelRecommender.tsx                 filter/sort + ranked cards, top-3 highlighted
  ChannelCard.tsx
  BudgetAllocator.tsx                    input panel + results
  BudgetDonutChart.tsx                   Recharts donut
  RoiProjectionChart.tsx                 Recharts bar (investment vs return)
  AllocationCard.tsx                     per-channel card w/ slider rebalance
  PhaseTimeline.tsx                      3 phase cards
  SummaryBox.tsx
```

- Wizard state auto-saves to `localStorage` (`adliq_mp_draft`).
- Skeleton loaders during AI calls with staged message.
- Error state with Retry button.
- Rebalance slider: adjusting one channel proportionally rescales the others; "Recalculate" re-runs `allocate-budget`.
- Save Plan → upsert into `marketing_plans`.

## Design notes
- Font: `font-[DM_Sans]` on the page root (Google Font added in `index.html`).
- Colors via tokens (`bg-background`, `bg-card`, `text-primary`, `border-border`, `text-destructive`, `text-success`, etc.).
- Circular score = Recharts RadialBar in primary color.

## Out of scope this pass
Export PDF, Share Link, phase-2 iteration on AI prompts.

Confirm the 5 deviations and I'll implement in one pass.