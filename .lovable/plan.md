## Goal
Enable users to (1) resize any column by dragging its right edge, and (2) reorder columns by dragging headers — including moving to the very start or end of the scrollable column area.

## Scope
File: `src/components/ads/AdsPerformanceTable.tsx` only. No schema, no hooks changes required for a first pass; widths persist in `localStorage` (keyed per workspace) so users don't lose sizing on reload. Order changes are saved via existing `applyColumns()` from `useColumnPresets` so they behave like a Custom preset (already wired).

Sticky columns (checkbox, Score, Campaign Name pinned block) stay pinned and are NOT reorderable/resizable in this pass — only `scrollColumns` are affected. This keeps the sticky-offset math (`PINNED_BASE_WIDTH + slice.reduce…`) untouched and avoids regressions in the horizontal-scroll layout we just fixed.

## UX
- **Resize**: 4px hit area on the right edge of every scrollable `<th>`. Hover shows `col-resize` cursor + a faint vertical line. Drag updates width live; min 60px, max 600px. Double-click resets to the column's default width from `ALL_COLUMNS`.
- **Reorder**: whole `<th>` becomes draggable (`draggable={true}`). While dragging, other headers show a drop indicator (left/right blue bar) based on cursor x-position within the target header. Dropping commits the new order via `applyColumns(newKeys)`. To move to the extreme start of the scroll area, drop on the left half of the first scroll column; to move to the end, drop on the right half of the last scroll column (or on an empty "end zone" spacer we add after the last header).

## Technical notes
1. **State**
   - `columnWidths: Record<string, number>` — local, hydrated from `localStorage["adliq.colw." + workspaceId]`, persisted on drag-end.
   - `dragKey: string | null`, `dropTarget: { key: string; side: "left" | "right" } | null` — transient.
2. **Width resolution** — replace every `col.width || 120` in scroll-column render paths with `getWidth(col)` that returns `columnWidths[col.key] ?? col.width ?? 120`. Sticky columns keep original widths.
3. **Resize handle** — absolutely-positioned `<div>` inside each scroll `<th>` (header already `whitespace-nowrap`; add `relative`). `onMouseDown` records startX + startWidth, attaches window `mousemove` / `mouseup` listeners, updates state on move, persists on up.
4. **Reorder** — HTML5 DnD:
   - `onDragStart` sets `dragKey`, `e.dataTransfer.effectAllowed = "move"`.
   - `onDragOver` computes `side` from `e.clientX` vs. header's bounding rect midpoint; sets `dropTarget`; calls `preventDefault`.
   - `onDrop` builds `newKeys` by removing `dragKey` from `columnKeys` then inserting before/after `dropTarget.key`, then calls `applyColumns(newKeys)` (already updates active preset to "Custom" and persists to Supabase).
   - Drop indicator = a 2px `bg-primary` overlay on the chosen edge via conditional class.
5. **End-zone drop target** — a final `<th style={{width: 24}}>` with drag handlers that append the dragged key to the end. Same trick on a leading spacer if we want "drop to very start" without hovering the first column's left half; the left-half of the first scroll column already covers this, so we can skip the leading spacer.
6. **Nested rows / breakdown rows** — they iterate the same `scrollColumns` array and use `col.width`; swap to `getWidth(col)` there too so widths stay aligned.
7. **CSV export / sticky columns / signal filters** — unaffected.

## Out of scope
- Resizing/reordering sticky (pinned) columns.
- Cross-user syncing of widths (localStorage only for now).
- Touch-drag support (HTML5 DnD only; fine on desktop).

## Verification
- Build passes.
- Drag a column header onto another — order updates and preset switches to "Custom".
- Drag right-edge handle — width changes live and persists after reload.
- Double-click handle — width resets.
- Horizontal scroll still works; sticky columns still align (no overlap regression).
