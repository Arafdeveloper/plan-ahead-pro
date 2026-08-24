# Ad Account level access for Client Portal

Ekhon portal-e shudhu campaign select kora jay. Apni chan: **ad account** assign korben, ar client shudhu sei account-er data dekhbe.

## Problem

`ad_metrics` / `ad_breakdown_metrics` table-e kono ad account column nei — data shudhu `workspace_id` + `campaign_id` diye rakha. Tai account-wise filter korte hole age row gulo account-er sathe tag korte hobe.

## Plan

### 1. Database
- `ad_metrics` ar `ad_breakdown_metrics` e `account_id text` column add kora hobe (index soho).
- Backfill: proti workspace-e ekhon je Facebook/Google connection ache, tar `account_id` diye purono row gulo fill kora hobe.
- Notun helper `portal_has_account(_workspace_id, _account_id)` — portal user er `ad_account_ids` khali hole sob account, na hole shudhu assigned gulo.
- Portal SELECT policy update: campaign check + account check duitai apply hobe (account assign na thakle age moto campaign logic e cholbe).

### 2. Sync functions
- `facebook-sync-metrics`, `facebook-sync-breakdown`, `google-ads-sync` — insert/upsert er somoy `account_id` set korbe, jate notun data automatically tag hoy.

### 3. Agency UI (Clients → Portal Access)
- Prottek portal row e notun **"Ad accounts this client can see"** section — `ad_connections` theke Facebook + Google account gulo chip hishebe dekhabe (account name + platform badge), click kore toggle.
- Khali rakhle = sob account visible (ekhon jemon campaign er khetre).
- Campaign selector thakbe, kintu selected account er campaign gulo tei filter hoye dekhabe.

### 4. Client side
- `usePortalSession` already `ad_account_ids` return kore — Ads Performance / Auditor query te ei filter apply hobe (RLS er upore UI level filter, jate list porishkar thake).

## Result

Ekta client ke shudhu tar nijer ad account assign korle, oi account chara onno kono account er campaign, metrics ba breakdown — UI teo dekhbe na, DB level eo porte parbe na.
