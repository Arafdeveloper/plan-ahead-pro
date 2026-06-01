## Goal
Sales tab e fixed 10 metric card er bodole user nije select korbe kon metrics dekhabe. Top-right e "Edit" button → modal/sidebar e checkbox list → save korle preference persist hobe.

## Architecture

### 1. Metric Registry (`src/lib/sales-metrics.ts` — new)
Single source of truth for available metrics. Each entry:
```ts
{
  key: string;              // 'total_spend', 'cpr', 'roas', etc.
  labelKey: string;         // i18n key for t()
  icon: LucideIcon;
  colorTheme: 'cyan'|'blue'|'green'|'purple'|'pink'|'amber'|'teal';
  iconLabel: string;
  compute: (m: TabMetrics, helpers) => { value: string; subtitle: string; progressPercent: number };
}
```
~12-15 metrics: Total Spend, Reach, ROAS, CTR, CPC, Frequency, CPM, Cost/Result, Total Sale, Orders Created, Website Purchases, Results, Impressions, Net Profit, Confirmed Orders.

### 2. Preference Storage (`src/hooks/useSalesMetricPrefs.ts` — new)
- Key: `adliq_sales_metrics` in localStorage
- Default: current 10 metrics (backward compatible)
- Returns: `{ selectedKeys, setSelectedKeys }`
- Workspace-scoped not needed (per-user UI pref) — localStorage sufficient, matches existing `adliq-theme`/`adliq_lang` pattern.

### 3. Edit Modal (`src/components/dashboard/SalesMetricsEditor.tsx` — new)
- Dialog (shadcn) triggered by "Edit Metrics" button
- Checkbox list of all registry metrics, grouped optionally (Spend / Performance / Conversion)
- Save → updates pref hook → modal closes → grid re-renders

### 4. SalesTab refactor
- Remove hardcoded two `<div className="grid ...">` blocks of cards
- Replace with single dynamic grid mapping over `selectedKeys` → render `<ThemedMetricCard>` via registry's `compute()`
- Add Edit button (top-right of metrics section) opening the editor
- Keep Profit Breakdown, Goals, Charts untouched

## Out of scope
- Drag-to-reorder (can add later if needed)
- Per-workspace sync to Supabase
- Other tabs (Awareness/Traffic/Engagement/Leads) — only Sales as requested

## Files
- NEW: `src/lib/sales-metrics.ts`
- NEW: `src/hooks/useSalesMetricPrefs.ts`
- NEW: `src/components/dashboard/SalesMetricsEditor.tsx`
- EDIT: `src/components/dashboard/SalesTab.tsx`
- EDIT: `src/contexts/LanguageContext.tsx` (add any missing label keys, if needed)

Confirm korle implement kori.