## Google Ads Integration Plan

Secrets already saved: `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_ADS_DEVELOPER_TOKEN`. Table `google_ads_connections` already migrated.

### 1. Edge Functions (all reference the `GOOGLE_OAUTH_*` secret names)

- **`google-ads-oauth-start`** — builds Google consent URL with scope `https://www.googleapis.com/auth/adwords`, `access_type=offline`, `prompt=consent`, returns URL to client.
- **`google-ads-oauth-callback`** — exchanges `code` for tokens, lists accessible customers (`customers:listAccessibleCustomers`), stores refresh_token + customer_id in `google_ads_connections` (upsert per workspace), redirects back to `/ads-performance?google=connected`.
- **`google-ads-sync`** — refreshes access token, runs GAQL against `googleads.googleapis.com/v17/customers/{id}/googleAds:searchStream` pulling campaign-level metrics (impressions, clicks, cost_micros, conversions, conversions_value) for last 30 days, upserts into `ad_metrics` with `platform='google'`.
- **`google-ads-disconnect`** — deletes row for workspace.

### 2. Frontend

- `src/hooks/useGoogleAdsConnection.ts` — fetch connection status, connect (opens oauth-start URL), disconnect, sync.
- `src/components/GoogleAdsConnect.tsx` — button + status card, reused on Ads Performance page.
- Extend `AdsPerformance.tsx` with a platform filter (Meta / Google / All) reading `platform` column from `ad_metrics`.
- Combined view already works since both platforms write to `ad_metrics`.
- AI Signals: existing signal_rules engine already runs on `ad_metrics` rows, so Google rows inherit signals automatically.

### 3. Verification

Deploy the four functions, click Connect, complete Google consent, confirm row in `google_ads_connections`, run Sync, verify rows in `ad_metrics` with `platform='google'`.

Approve to proceed.