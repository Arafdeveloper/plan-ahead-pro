## Client Management Module for AdliQ

Four pages plus a client profile, under a collapsible "Clients" sidebar group.

### Two deviations from your spec (both deliberate)

1. **`clients` already exists** and is used by Tasks, Routine Tasks, and Marketing Planner (`name`, `color`, `business_type`, `platforms`, `position`, `is_pinned`). I will **extend** it with the new columns (`industry`, `logo_url`, `contact_*`, `website_url`, `services[]`, `monthly_value`, `contract_start/end`, `assigned_members[]`, `status`, `health_score`, `currency`) and map your `company_name` onto the existing `name` column. Recreating it would break three working modules.
2. **RLS stays enabled** on all client tables, scoped with the existing `is_workspace_member(workspace_id)`. Disabling it would let any logged-in user of the app read every workspace's contracts, contact details, and invoices.

### Routes
```text
/admin/clients                  → All Clients
/admin/clients/:id              → Client profile (6 tabs)
/admin/clients/onboarding       → Kanban pipeline
/admin/clients/billing          → Invoices
/admin/clients/portal-settings  → Portal access
```

### Database (1 migration)

| Table | Notes |
|---|---|
| `clients` (ALTER) | new CRM columns listed above; existing rows default to `status='active'`, `health_score=100` |
| `client_communications` | client_id, type (call/email/meeting/whatsapp), summary, logged_by, created_at |
| `client_documents` | client_id, file_name, file_url, folder, uploaded_by |
| `onboarding_progress` | client_id, stage, checklist jsonb (14-item template), started_at, completed_at |
| `invoices` | invoice_number, line_items jsonb, subtotal/tax/discount/total, issue/due date, status, paid_at, is_recurring, recurring_frequency |
| `client_portal_access` | client_id, portal_email, is_active, visible_sections[], last_login |

All get `workspace_id`, GRANTs, RLS via `is_workspace_member`, and `updated_at` triggers. A private Storage bucket `client-files` holds documents and logos with workspace-path RLS policies.

### Health score (computed, not stored stale)
`src/lib/client-health.ts`:
```text
score = campaignPerf*30 + responseTime*20 + payment*25 + commFreq*15 + satisfaction*10
```
- campaignPerf: ROAS this month vs last, from `ad_metrics`
- responseTime: avg reply latency from `social_conversations`
- payment: on-time invoice ratio from `invoices`
- commFreq: communications in last 30 days vs expected weekly cadence
- satisfaction: avg `client_rating` from `team_tasks`

Score is written to `clients.health_score` on each recompute so the trend chart has 6-month history (monthly snapshots). Colors: ≥80 green, 50–79 yellow, <50 red.

### Pages

**All Clients** — stats row (Total / Active / MRR / Avg Health), search, status + health filters, 3-col card grid (initial-gradient avatar fallback, health badge, contract value, service tags, stacked team avatars from `team_members`, contract-end warning under 30 days, last activity, View Profile). Add-Client drawer with the full field set.

**Client Profile** — 6 tabs: Overview, Campaigns (linked `ad_metrics` summary: spend/ROAS/results this month), Communication (timeline + Log Communication sheet), Contracts (upload, terms, renewal reminder, history), Health Score (weighted breakdown bars, 6-month Recharts trend, rule-based risk alerts, "Generate Retention Plan" → new `client-retention-plan` edge function on Lovable AI), Documents (folder-grouped uploads).

**Onboarding** — `@dnd-kit` Kanban across New → Documents Collected → Kickoff Scheduled → Accounts Setup → Live. Cards show days in stage, assignee, checklist %. Detail view = 14-item checklist with progress bar. Auto-actions: "Contract signed" advances to Documents Collected; all items checked moves to Live and seeds a health entry.

**Billing** — stats (revenue this month, pending, overdue, avg payment time), status filter, invoice table with badges, create-invoice drawer with multi-line items + tax/discount + preview, detail view with branded purple layout, Download PDF via `jspdf`, Mark as Paid, Send Reminder, and recurring monthly/quarterly setup.

**Portal Settings** — access table (client, portal email, status, last login, grant/revoke/reset), grant drawer with section checkboxes, and a read-only preview of the simplified client view.

### UI conventions
Semantic tokens throughout (day/night safe — no hardcoded `#0d0e14`), purple primary, currency prefix per client's `currency` field ($ / ৳), skeleton loaders, empty states with CTAs, `sonner` toasts on every mutation, single-column on mobile.

### Build order
1. Migration + storage bucket
2. `client-health.ts`, hooks (`useClients`, `useClientProfile`, `useCommunications`, `useDocuments`, `useOnboarding`, `useInvoices`, `usePortalAccess`)
3. All Clients + Add drawer → Profile tabs → Onboarding → Billing → Portal Settings
4. Routes + sidebar "Clients" group
