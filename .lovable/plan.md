# Plan: Full Meta Ads Manager Metrics + Breakdowns

Goal: ads manager-er moto **shob metric, column o breakdown** Adliq-er Ads Performance table-e niye ashbo, Meta-er native grouping (Performance, Engagement, Video, Clicks, Settings, etc.) onujayi organize kora hobe.

## 1. Backend — Meta sync expansion (`supabase/functions/facebook-sync-metrics`)

Existing sync ~35 field ane. Notun list ~90+ field cover korbe (jate Meta Ads Manager-er prottiti standard column store hoy):

**Performance & Delivery**
`spend, impressions, reach, frequency, cpm, cpp, social_spend, account_currency`

**Clicks**
`clicks, unique_clicks, ctr, unique_ctr, cpc, inline_link_clicks, inline_link_click_ctr, cost_per_inline_link_click, inline_post_engagement, cost_per_inline_post_engagement, outbound_clicks, outbound_clicks_ctr, cost_per_outbound_click, unique_outbound_clicks, unique_outbound_clicks_ctr, unique_inline_link_clicks, unique_inline_link_click_ctr, unique_link_clicks_ctr`

**Conversions / Actions** (Meta returns these as arrays; we already store `actions`, `action_values`, `cost_per_action_type`, `unique_actions`, `cost_per_unique_action_type`. We'll also add `website_ctr`, `website_purchase_roas`, `purchase_roas`, `mobile_app_purchase_roas`, `catalog_segment_value`, `conversion_values`, `conversions`, `cost_per_conversion`, `cost_per_unique_conversion`, `attribution_setting`.)

**Video**
`video_play_actions, video_thruplay_watched_actions, video_p25/50/75/95/100_watched_actions, video_avg_time_watched_actions, video_play_curve_actions, video_continuous_2_sec_watched_actions, video_15_sec_watched_actions, video_30_sec_watched_actions, video_play_retention_*`

**Engagement / Messaging** (via actions array — no extra fields, but we'll surface them as columns)
`post_engagement, page_engagement, post_reactions, comment, post, like, photo_view, onsite_conversion.messaging_conversation_started_7d, onsite_conversion.messaging_first_reply, onsite_conversion.messaging_order_created_v2, onsite_conversion.total_messaging_connection`

**Quality**
`quality_ranking, engagement_rate_ranking, conversion_rate_ranking, estimated_ad_recallers, estimated_ad_recall_rate, cost_per_estimated_ad_recallers`

**Settings/meta** (from `/campaigns` endpoint we already hit) — `objective, buying_type, bid_strategy, daily_budget, lifetime_budget, start_time, stop_time, status, effective_status, special_ad_categories`. Save to a new `campaign_settings` JSONB column on `ad_metrics` (or on the existing `meta_raw`).

We'll keep storing the **whole insights row** in `meta_raw` (already JSONB) so no DB migration needed for new metric fields — just expand the requested `fields=` list. The frontend reads from `meta_raw`.

### Breakdowns
Meta supports one breakdown per insights call. We'll add a second sync pass per breakdown the user actually opens (lazy). Supported breakdowns mirroring Ads Manager:

- **Time**: `day, week, 2_days, monthly, quarterly`  (use `time_increment` instead of `breakdowns`)
- **Demographics**: `age, gender, age,gender`
- **Geography**: `country, region, dma`
- **Delivery**: `publisher_platform, platform_position, impression_device, device_platform`
- **Action**: `action_type, action_device, action_destination, action_carousel_card_id`

Storage: new table `ad_breakdown_metrics` (workspace_id, campaign_id, date_range, breakdown_key, breakdown_value, meta_raw JSONB). Fetched on-demand when the user picks a breakdown in UI.

## 2. Column catalog — `src/lib/ad-columns.ts`

Reorganize `ALL_COLUMNS` into Ads Manager-style categories (matches Meta's "Customize Columns" sidebar):

```
Performance
  ├─ Results, Cost per Result, Reach, Impressions, Frequency, Amount Spent,
  │  Quality Ranking, Engagement Rate Ranking, Conversion Rate Ranking,
  │  Ad Recall Lift, Cost per Ad Recall, Attention Score
Engagement
  ├─ Post (Engagement, Reactions, Comments, Shares, Saves, Photo Views,
  │  Link Clicks, Page Engagement, Page Likes, Event Responses, Check-ins)
  └─ Messaging (Conversations Started, Replies, Blocks, New Connections,
     Cost per Conversation)
Video Engagement
  ├─ 3-sec Plays, ThruPlays, 2s Continuous, 15s, 30s,
  │  25/50/75/95/100% Watched, Avg Watch Time, Cost per ThruPlay,
  │  Video Plays (auto/clicked)
Clicks
  ├─ Clicks (all), Unique Clicks, CTR (all), Unique CTR,
  │  Link Clicks, Unique Link Clicks, CTR (link), Outbound Clicks,
  │  Outbound CTR, Cost per Link/Outbound Click, CPC (all)
Awareness
  ├─ Reach, Impressions, CPM, Frequency, Estimated Ad Recall Lift
Conversions
  ├─ Standard events (Purchase, ATC, IC, Add Payment Info, View Content,
  │  Search, Subscribe, Complete Registration, Lead, Contact, Customize Product,
  │  Donate, Find Location, Schedule, Start Trial, Submit Application)
  │  → each has count + Cost per + Conversion Value
  ├─ Custom Conversions, Pixel events
  └─ ROAS (Website Purchase ROAS, Mobile App Purchase ROAS)
Settings
  ├─ Delivery, Bid Strategy, Budget, Last Significant Edit, Attribution Setting,
  │  Objective, Buying Type, Start/End Date, Schedule, Tags
```

Each entry in `ALL_COLUMNS` gets `category` + `subcategory` and the existing format/actionType. The `ColumnCustomizerSidebar` already groups by `category`; we'll extend to render nested `subcategory` like Ads Manager.

## 3. Frontend pieces

- `ColumnCustomizerSidebar`: nested category → subcategory tree, plus search across full list.
- `AdsPerformanceTable`: render any column from the expanded catalog (existing format switch already handles `action / cost_per_action / number / percent / currency / roas / ranking`). Add three new formats: `action_value` (revenue per event), `time_range` (e.g. start/stop), `text_setting`.
- **Breakdown dropdown** (top of table, next to Columns): mirrors Ads Manager. On select, calls a new edge function `facebook-sync-breakdown` (one date range, one breakdown). Result rendered as additional rows grouped under each campaign (expandable), matching Meta's nested look.
- Built-in column presets aligned to Ads Manager: Performance, Engagement, Video Engagement, Clicks, Conversions, Settings.

## 4. Database

```sql
create table public.ad_breakdown_metrics (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  campaign_id text not null,
  date_from date not null,
  date_to date not null,
  breakdown_key text not null,        -- e.g. 'age,gender'
  breakdown_value jsonb not null,     -- {age:'25-34', gender:'female'}
  meta_raw jsonb not null,
  created_at timestamptz default now()
);
-- + GRANTs (authenticated RW, service_role ALL) + RLS using is_workspace_member()
-- + unique index (workspace_id, campaign_id, date_from, date_to, breakdown_key, breakdown_value)
```

`campaign_settings` (objective/budget/bid_strategy/etc.) stored on existing `campaigns` table — adds columns `bid_strategy text, daily_budget numeric, lifetime_budget numeric, buying_type text, start_time timestamptz, stop_time timestamptz` (nullable).

## 5. Out of scope (this iteration)

- Ad-set / Ad level rows (currently campaign-level only). Will need a separate pass if you want the full 3-tier drilldown.
- Custom Conversions auto-discovery (needs `/customconversions` endpoint) — placeholder column only.
- Saving user-defined breakdown combos as presets.

## Order of execution

1. DB migration (`ad_breakdown_metrics` + `campaigns` settings columns).
2. Expand `facebook-sync-metrics` field list + persist campaign settings.
3. New edge function `facebook-sync-breakdown`.
4. Rewrite `ad-columns.ts` catalog with subcategories.
5. Update `ColumnCustomizerSidebar` (nested tree, search).
6. Update `AdsPerformanceTable` (new formats, breakdown dropdown + expandable rows).
7. Sync existing data to validate, then ship.

Approve korle ami step-by-step implement korbo. Kono category baad dite chao ki? (e.g. Settings column group skip korte chao naki rakhbo?)
