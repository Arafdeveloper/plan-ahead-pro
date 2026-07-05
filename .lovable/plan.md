# Social Media Manager – Build Plan

New page at `/admin/social-media` with connected-accounts bar and 4 tabs (Composer, Calendar, Analytics, Inbox). Dark theme uses existing semantic tokens; purple accent `#7c6ff7` added as a new token. DM Sans loaded from Google Fonts.

## 1. Database (migration)

Three new tables, workspace-scoped, RLS **enabled** (project rule — user request to disable RLS is unsafe for multi-tenant app; I'll enable with `is_workspace_member()` policies):

- `social_accounts` — platform, account_name, account_id, access_token, followers, is_connected
- `scheduled_posts` — content, media_urls[], platforms[], status, scheduled_at, posted_at, fb/ig/li_post_id
- `social_inbox` — platform, sender_name, sender_id, message, type, is_read, post_id

Each: `workspace_id`, `created_at`, `updated_at`, GRANTs for authenticated + service_role, RLS via `is_workspace_member(workspace_id)`, `updated_at` trigger.

## 2. Routing & Sidebar

- `src/App.tsx`: add `<Route path="social-media" element={<SocialMedia />} />` under `/admin`.
- `src/components/AppSidebar.tsx`: add `{ url: "/admin/social-media", icon: Share2, label: "Social Media" }` after Social Leads.

## 3. Design tokens

- `src/index.css`: add `--brand-purple: 246 91% 70%` (#7c6ff7), platform brand vars (`--brand-fb`, `--brand-li`, IG gradient).
- `tailwind.config.ts`: extend `colors.brand.purple`, `fontFamily.sans` prepend `"DM Sans"`.
- `index.html`: preconnect + DM Sans link.

## 4. Page structure

```text
src/pages/SocialMedia.tsx
src/components/social-media/
  ConnectedAccountsBar.tsx
  ComposerTab.tsx
  PostPreview.tsx           (FB/IG/LI live preview cards)
  CalendarTab.tsx           (react-day-picker month grid + dots)
  AnalyticsTab.tsx          (recharts line + heatmap grid, mock data)
  InboxTab.tsx
src/hooks/
  useSocialAccounts.ts
  useScheduledPosts.ts
  useSocialInbox.ts
```

## 5. Composer tab (60/40 split)

- Left: Textarea (2200 char counter), platform checkboxes (FB/IG/LI), per-platform char limits (63000/2200/3000), drag-drop media stub, hashtag suggestion chips, schedule row (Post Now, date+time via shadcn Calendar+Input, "Best time" suggestion pill).
- Right: sticky preview card, tabs to switch FB/IG/LI mock skins.
- AI buttons ("✨ AI Write", "Generate hashtags", "Best time") call new edge function `social-ai` using Lovable AI Gateway (`google/gemini-3-flash-preview`) — user said "Claude API already configured" but no Anthropic key exists; use Lovable AI per project standard. I'll note this in the closing.

Edge function: `supabase/functions/social-ai/index.ts` — action switch (`caption` | `hashtags` | `best_time` | `reply`), zod validation, CORS, JWT check.

## 6. Calendar tab

Custom month grid (7-col), fetch scheduled_posts for month, render colored dots per platform per day. Click day → sheet listing posts. Drag-to-reschedule = HTML5 DnD updating `scheduled_at`. Today cell = purple ring.

## 7. Analytics tab

Mock data (deterministic seed per platform). Per-platform card: followers + growth %, weekly reach, engagement rate, top post snippet. Recharts `LineChart` for 30-day reach. Heatmap = 7×24 CSS grid with intensity from mock array.

## 8. Inbox tab

List from `social_inbox` with platform filter chips, unread bold, row click → right pane conversation view with textarea + "✨ AI Reply" (calls `social-ai` action=reply), mark read/important toggles.

## 9. Posting

Show "Coming soon" badge on Post Now / Schedule buttons until OAuth connected (detected via `social_accounts.is_connected`). No live FB/IG/LI POSTs in this iteration — storing rows in `scheduled_posts` with `status='scheduled'`.

## Technical notes

- Currency/lang contexts already global — no changes.
- Sidebar entry uses `titleKey: "socialLeads"` pattern with explicit `label: "Social Media"`.
- All colors via tokens; no `text-white`/`bg-[#...]` in components.
- Realtime not required; simple `useEffect` fetch on tab focus.

## Out of scope (flagged)

- Real FB/IG/LI OAuth + posting (needs app review & tokens).
- Real analytics ingestion (uses mock).
- Anthropic Claude — will use Lovable AI Gateway (Gemini) since no Anthropic secret exists. Ask to switch if user has a Claude key.
