# Google Ads Visualization — Plan

Meta er moto ekta full Google Ads pipeline banabo: OAuth connect → nightly + on-demand sync → normalized metrics table → dashboard tab, standalone page, combined view, ebong existing Signal Rules engine e Google support.

## 1. Google Cloud + Developer Token setup (user side)

User ke ei prerequisites lagbe (chat e explain korbo, code noy):

- Google Cloud project → OAuth 2.0 Client ID (Web application)
  - Authorized redirect URI: `https://vwcrqqwbxgpazfpdidfp.supabase.co/functions/v1/google-ads-oauth-callback`
- Google Ads API enable
- **Google Ads Developer Token** (Google Ads account → API Center; basic access approval lagte pare)
- Manager (MCC) account recommended — multi-client access er jonno

3 secrets add korbo: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_ADS_DEVELOPER_TOKEN`.

## 2. Database (migration)

Existing `ad_connections` table extend korbo `provider` column diye (`meta` | `google`), na hoy notun `google_ads_connections` banabo — cleaner separation, so notun table:

```text
google_ads_connections
  id, workspace_id, user_id
  refresh_token (encrypted-ish, service-role only column)
  login_customer_id (MCC)
  customer_id, customer_name, currency, timezone
  status, last_sync_at, created_at
```

`ad_metrics` table already generic — Google campaigns oi table e store korbo `platform = 'google'` column add kore (migration e default `'meta'`). Ei approach e combined view free e paoya jay (same table query).

Notun columns `ad_metrics` e: `platform text default 'meta'`, `search_impression_share numeric`, `quality_score numeric`, `conversions_value numeric` (already ache kina check korbo).

RLS: `is_workspace_member()` pattern, existing er moto. GRANTs authenticated + service_role.

## 3. Edge Functions

| Function | Kaj |
|---|---|
| `google-ads-oauth-start` | OAuth URL generate → user redirect |
| `google-ads-oauth-callback` | Code exchange → refresh_token save → customer list fetch → row insert |
| `google-ads-sync` | Refresh access_token → GAQL query campaigns + metrics → upsert `ad_metrics` with `platform='google'` |
| `google-ads-disconnect` | Revoke + delete row |

Sync er GAQL query campaign level e: `campaign.id, campaign.name, campaign.status, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions, metrics.conversions_value, metrics.ctr, metrics.average_cpc, metrics.search_impression_share` — date range global `DateRangeContext` theke.

## 4. Frontend

**Settings > Integrations** e "Connect Google Ads" button (Meta connect er pashe).

**Dashboard e notun tab "Google Ads"** — existing Meta tab er structure copy: KPI cards (Spend, Clicks, Conv, ROAS), spend-over-time chart (Recharts, existing 5-color HSL palette), top campaigns table.

**Standalone `/google-ads` route** — full campaign table (existing customizable table pattern reuse), filters, breakdowns.

**Combined view** — Dashboard e "All Platforms" tab: `ad_metrics` query without platform filter, grouped bar chart (Meta vs Google spend/ROAS), unified KPI totals.

**Signal Rules** — `signal_rules.campaign_type` already ache; ekta `platform` filter add korbo (`meta` | `google` | `all`). Rules engine (existing `calc_ad_metrics` logic) Google rows er upo eo run korbe karon same table.

Shared `useMetricsSync` hook e "Sync Now" button Google connection thakle Google sync o trigger korbe.

## 5. Order of implementation

1. Migration (`google_ads_connections` + `ad_metrics.platform`)
2. Add 3 secrets (user prompt)
3. 4 edge functions
4. Settings connect UI
5. Dashboard Google tab + standalone page
6. Combined view + Signal Rules platform filter

---

### Technical notes

- Google Ads API v17 REST endpoint: `https://googleads.googleapis.com/v17/customers/{customer_id}/googleAds:searchStream`
- Headers required: `Authorization: Bearer <access_token>`, `developer-token`, `login-customer-id` (MCC)
- Cost is `cost_micros / 1_000_000` — normalize korbo store korar age
- Refresh token flow: `oauth2.googleapis.com/token` with `grant_type=refresh_token`
- Rate limit: 15k ops/day basic access — sync interval nightly + manual sufficient

Approve korle secrets add kore migration diye shuru korbo.