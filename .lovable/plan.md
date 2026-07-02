# Competitor Ad Spy — Plan

Facebook Ad Library theke competitor er active ads scrape kore dekhabe: kon ad beshi din chalche (winner), kon angle/hook, ar estimated budget.

## 1. Data source

Facebook Ad Library er 2 ta option ache:

- **Option A — Official Ad Library API** (free, but only "issues, elections, or politics" ads pao. Normal product/service ads *pao na*).
- **Option B — Public Ad Library scraping** (`https://www.facebook.com/ads/library/?q=...`). All ads, including e-commerce/service, kintu Meta ToS grey area + HTML frequently changes.
- **Option C — 3rd party API** (Apify "Facebook Ad Library Scraper" actor, or ScrapeCreators). Paid, kintu reliable, all-category ads, structured JSON.

**Recommendation:** Start with **Option C (Apify)** — most reliable for winner-ad detection. User needs to give ekta Apify API token (free tier ache — ~5$/mo credit).

Ekta question age darkar: Apify token dite raji, na free-only chao (tahole shudhu political ads pabe)?

## 2. Database

Notun table:

```text
competitor_advertisers      -- saved competitor pages user track korche
  id, workspace_id, page_id, page_name, page_url, country, added_at

competitor_ads              -- snapshot of each ad seen
  id, workspace_id, advertiser_id, ad_archive_id (unique),
  first_seen, last_seen, days_running (computed),
  creative_type (image/video/carousel), thumbnail_url,
  headline, body_text, cta, landing_url,
  platforms (jsonb), publisher_platforms,
  estimated_spend_min, estimated_spend_max,
  ai_angle, ai_hook, ai_summary,          -- Lovable AI theke
  is_winner (boolean, days_running > 14 flag),
  raw jsonb, created_at, updated_at
```

RLS: workspace_id + `is_workspace_member()`. GRANTs for authenticated + service_role.

## 3. Edge functions

- `competitor-ad-scrape` — input `{ advertiser_id }`. Apify actor call kore, ads fetch kore, `competitor_ads` e upsert kore (ad_archive_id dhore). `last_seen = now()`, `days_running = last_seen - first_seen`.
- `competitor-ad-analyze` — Lovable AI Gateway (google/gemini-2.5-flash) diye ad copy theke `angle`, `hook`, `summary` extract kore ads e save kore. Batch mode.

Cron/manual sync — "Sync now" button initially; later daily cron.

## 4. Frontend

Notun route: `/competitor-spy` (sidebar item "Ad Spy" — Eye icon).

**Page layout:**

```text
[Header: + Add Competitor Page]  [Sync all]
[Advertiser tabs: Nike | Adidas | Puma ...]

[Filters bar: Platform | Media type | Days running >= X | Winner only]

[Ad grid — Meta Ad Library style cards]
  Thumbnail | Days running badge (green if winner)
  Headline · Body preview
  Angle chip · Hook chip (AI)
  Est. spend range · Platforms
  [View ad] [Open landing]

[Right drawer on click]
  Full creative preview, all copy, AI breakdown (angle, hook, emotional trigger),
  timeline, similar ads by same advertiser.
```

Sort: default `days_running DESC` (winners top e).

## 5. Budget estimate logic

Meta Ad Library shudhu political ads e spend range dei. Non-political er jonno amra derive korbo:

```text
estimated_spend/day = base * days_running_factor * platform_factor * creative_type_factor
```

Simple heuristic — show as range, label "Estimated". User ke clearly bolte hobe eita approximation.

## 6. Secrets needed

- `APIFY_API_TOKEN` (user provide korbe)
- `LOVABLE_API_KEY` (already ache)

## Open questions (before coding)

1. Apify (paid, reliable) na free-only political ads?
2. Ki competitor default e track korbe, na user manually add korbe? (default: manual add)
3. Auto daily sync na manual "Sync now" button? (default: manual first)

Confirm korle migration + edge functions + UI build kore debo.
