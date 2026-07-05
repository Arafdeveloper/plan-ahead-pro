## Goal
Replace the mocked numbers in Social Media → Analytics with real, workspace-scoped metrics pulled from the database.

## Data sources (already in project)
- `social_accounts` — connected platforms, `followers`, `connected_at` per account.
- `scheduled_posts` — `platforms[]`, `status`, `created_at`, `scheduled_at` (posts activity).
- `social_conversations` / `social_inbox` — inbound/outbound message volume per platform, timestamps (engagement proxy).
- `connected_pages` — Facebook page fan counts as a fallback for FB followers.

Meta Graph reach/impressions are **not** stored locally yet, so this pass computes metrics from the tables above; a follow-up can add a `sync-social-insights` edge function later.

## Metric definitions (per platform: facebook / instagram / linkedin)
- **Followers**: sum of `social_accounts.followers` where `platform = X` (fallback to `connected_pages.fan_count` for FB).
- **Posts (30d)**: count of `scheduled_posts` where `platform = X` in `platforms[]` and `created_at >= now()-30d`.
- **Messages (30d)**: count of `social_conversations` where `platform = X` and `last_message_at >= now()-30d`.
- **Engagement %**: `messages_30d / max(followers,1) * 100`, rounded to 1 decimal.
- **Growth %**: compare current followers vs `social_accounts.followers` snapshot 30d ago — since we don't store history, fall back to `0%` when no snapshot exists. Do NOT fabricate.
- **Reach trend (30d)**: per-day count of `social_conversations` grouped by `date_trunc('day', last_message_at)` — labeled "Activity" instead of "Reach" since it's a proxy.
- **Heatmap**: bucket `social_conversations.last_message_at` by day-of-week × hour over last 90d, normalized 0–1.

## Changes

### 1. `src/hooks/useSocialAnalytics.ts` (new)
- Args: `workspaceId`.
- Runs 3 queries in parallel (no Meta API):
  - `social_accounts` filtered by workspace.
  - `scheduled_posts` last 30d.
  - `social_conversations` last 90d (covers both heatmap and 30d slice).
- Returns:
  ```ts
  {
    loading: boolean;
    perPlatform: Record<'facebook'|'instagram'|'linkedin', {
      followers: number; posts30d: number; messages30d: number;
      engagement: number; growth: number; trend: {d:number; v:number}[];
    }>;
    heatmap: number[][]; // 7 × 24, normalized
  }
  ```

### 2. `src/components/social-media/AnalyticsTab.tsx`
- Delete `seed`, `makeTrend`, `makeHeatmap`, and hardcoded `followers/growth/engagement` in `PLATFORMS`.
- Call `useSocialAnalytics(workspaceId)` (get workspaceId via `useWorkspaceId`).
- Render:
  - Loading skeleton while `loading`.
  - Empty state per card ("Connect this platform to see metrics") when platform has no `social_accounts` row.
  - Real numbers for followers / posts / messages / engagement / growth.
  - Line chart uses real per-day `trend`; label chart "Activity trend — last 30 days".
  - Heatmap uses real `heatmap[day][hour]`.
- Remove the fake "Top post" quote; replace with the latest `scheduled_posts.content` for that platform when available, else hide.

### 3. No schema change
Uses existing tables and RLS (workspace-scoped queries already covered by `is_workspace_member()` policies).

## Out of scope
- Meta Graph reach/impressions sync (deferred).
- Historical follower snapshots for real growth % (deferred — would require a new `follower_snapshots` table and a daily cron).
