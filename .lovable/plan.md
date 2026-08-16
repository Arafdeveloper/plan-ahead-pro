# Client Portal Access (View vs Manage)

Client-ke apnar SaaS-e limited login den. Client shudhu tar nijer assign kora ad account(s) ar apnar select kora feature gulo dekhte parbe. Default = view-only; edit/action korte alada "Manage" permission lagbe.

## How it works

1. Agency side (`/admin/clients` → Portal tab): client select → email den → ad account(s) assign koren → kon section dekhabe tick koren (Ads Performance, Ads Auditor, Breakdowns, Reports, Invoices) → prottek section-e `View` ba `Manage` beche den.
2. Client email-e invite pay, signup/login kore `/portal` e dhuke jay — agency sidebar dekhbe na.
3. Portal-e client shudhu assigned ad account er data dekhe. Manage na thakle sob action (campaign on/off, sync, edit, delete) hidden + server-side blocked.

## Data model

`client_portal_access` table extend:
- `invited_user_id` (uuid) — signup er por link hoy
- `ad_account_ids` (text[]) — kon Meta/Google account dekhabe
- `permissions` (jsonb) — `{"ads":"view","auditor":"manage",...}`; absent = no access
- `visible_sections` already ache, permissions map er key hishebe use hobe

Security (RLS er core):
- `public.portal_access_for_user()` — security definer function, current user er active portal row return kore
- `public.portal_can(_section text, _level text)` — view/manage check
- `ad_metrics`, `ad_breakdown_metrics`, `invoices` etc. e notun SELECT policy: portal user shudhu tar `ad_account_ids` matching row porte parbe (workspace member policy age moto thakbe)
- Kono write policy portal user ke deya hobe na jodi na `portal_can(section,'manage')` true hoy

## Frontend

- `usePortalSession()` hook — user portal client naki agency member ta bole, permissions return kore
- `PortalRoute` guard + `/portal` layout (nijer light sidebar, shudhu allowed sections)
- Reused pages (Ads Performance, Auditor) ekta `readOnly` prop nebe — Sync/Toggle/Edit/Delete button hide korbe
- `/admin` e portal user dhukle `/portal` e redirect, ar portal user na hole `/portal` theke `/admin` e

## Agency UI

`Clients` page e "Portal Access" tab: grant/revoke, ad account multi-select, per-section View/Manage radio, active toggle, last login.

## Steps

1. Migration: columns + helper functions + RLS policies for portal read/write scoping
2. `usePortalSession` + portal permission helpers
3. `/portal` layout, guard, redirects
4. Read-only mode props on Ads Performance + Auditor
5. Agency Portal Access management UI on Clients page
