# Clients Dashboard: onboarding, earnings, customizable widgets (Nimbus style)

Goal: turn /admin/clients into a dashboard with an onboarding tracker, a monthly earnings view, an income chart, top paying clients, and a "Customize dashboard" panel like the Nimbus reference. The existing client cards, filters and Growth Insights stay as widgets.

## What you'll get
1. **4 summary cards**: Active Clients, Onboarding In Progress, Total Monthly Earning, Avg Earning Per Client. Each has a colored top border and works in Day/Night mode.
2. **Onboarding Tracker**: one card per client being onboarded, showing initials avatar, name, platform (Facebook/Google Ads), "Started X days ago", "3 of 5 steps" and a 5-part progress bar. Click a card to open its checklist:
   Contract Signed, Ad Account Access, Business Manager Setup, Campaign Structure Created, First Campaign Launched.
   Each step has a checkbox, the date it was done, and an optional note. When all 5 are done, the client becomes Active automatically.
3. **Active Clients – Monthly Earning**: list with avatar, platform tags, monthly amount you can edit right in the list (pencil icon), and client-since date.
4. **Income Chart**: green bars for income per month (Jan–Dec) and a blue line for the running total. Year and currency filters.
5. **Top Paying Clients**: ranked list with a trophy on #1. Filter: Last 6 months / This year / All time.
6. **Recent Client Activity** widget, built from onboarding steps, status changes and new clients.
7. **Customize dashboard** (gear icon, top right): a right-side panel where you drag widgets to reorder them and switch them on/off. Also includes "Reset to default". Saved to your account per workspace.

## Technical details
- Migration:
  - `clients`: add `platforms text[] default '{}'` and `onboarding_started_at timestamptz`. The existing `status` gets a new value, `onboarding`.
  - New `client_onboarding_steps` (workspace_id, client_id, step_key, done, completed_at, notes, unique(client_id, step_key)). Includes grants, RLS via `is_workspace_member`, and an updated_at trigger.
  - A trigger on step change: when all 5 are done, set the client's status to `active` and `contract_start` (if empty) to today.
  - New `dashboard_preferences` (user_id, workspace_id, page_key, layout jsonb, unique(user_id, workspace_id, page_key)). RLS: own rows only.
- Income per month = the sum of `monthly_value` for clients active in that month (between contract_start/activation and contract_end or churn). Cumulative line = running sum.
- Top paying: sort by `monthly_value` times the number of active months in the chosen range.
- New components in `src/components/clients/dashboard/`: SummaryCards, OnboardingTracker, ActiveEarnings, IncomeChart, TopPayingClients, RecentActivity, CustomizePanel. Drag and drop uses @dnd-kit, which the project already uses for columns. There's a new hook `useDashboardPrefs`.
- The page keeps its Clients / Portal Access tabs. The old client cards grid and Growth Insights become toggleable widgets too.
- Colors use semantic tokens only; EN/BN labels and the $ prefix follow the rest of the app.
