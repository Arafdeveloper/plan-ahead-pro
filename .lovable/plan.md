## Goal
When the connected Facebook account has multiple Pages (or multiple linked Instagram Business accounts), let the user pick which ones to keep instead of auto-connecting all of them.

## Approach
Keep the OAuth callback simple: it still inserts every discovered Page / IG account into `social_accounts` on return. The picker becomes a post-connect modal on `/social-media` that lets the user toggle each entry on/off, then persists the choice.

This avoids introducing a new "pending selection" table and reuses the existing `social_accounts` schema (`is_connected` flag already exists).

## Changes

### 1. `supabase/functions/facebook-oauth-callback/index.ts`
- Social (Facebook) branch: after inserting rows, redirect with `fb_connected=true&select=fb&count=<n>` when `pages.length > 1`.
- Instagram branch: after inserting IG rows, redirect with `ig_connected=true&select=ig&count=<n>` when `igRows.length > 1`.
- Single-account case: unchanged (no picker).

### 2. `src/pages/SocialMedia.tsx`
- Read `select` and `count` query params on mount.
- If `select=fb` or `select=ig`, open a new `<AccountSelectionDialog>` prefilled with all rows from `social_accounts` for that platform in the current workspace.
- Clear the query params after opening.

### 3. New `src/components/social/AccountSelectionDialog.tsx`
- Props: `open`, `platform: 'facebook' | 'instagram'`, `onClose`.
- Fetches `social_accounts` filtered by `workspace_id + platform`.
- Renders each row with a checkbox (default checked), account name, followers, avatar.
- "Save" action:
  - For unchecked rows: `delete` from `social_accounts` (and, for Instagram, also deactivate the corresponding `connected_pages` row where possible).
  - For checked rows: leave as-is (`is_connected=true`).
- Toast summary and refetch social accounts hook.

### 4. Minor
- Add a "Manage pages" button next to each connected platform card in `SocialMedia.tsx` that re-opens the same dialog anytime (not just right after OAuth), so the user can revise the selection later.

## Out of scope
- No schema migration (uses existing `is_connected` and delete semantics).
- No changes to ads OAuth flow.
- No changes to webhook subscriptions logic.
