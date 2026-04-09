import { useState } from "react";
import { Check, ChevronDown, ChevronUp } from "lucide-react";

interface ConnectedPage {
  id: string;
  page_id: string;
  page_name: string | null;
  page_picture_url: string | null;
  platform: string;
  fan_count?: number | null;
  is_active?: boolean;
}

interface PageSelectorProps {
  pages: ConnectedPage[];
  selectedPageIds: string[];
  onTogglePage: (pageId: string) => void;
  unreadCounts: Record<string, number>;
}

export function PageSelector({ pages, selectedPageIds, onTogglePage, unreadCounts }: PageSelectorProps) {
  const [expanded, setExpanded] = useState(false);
  const allSelected = selectedPageIds.length === 0;
  const totalUnread = Object.values(unreadCounts).reduce((a, b) => a + b, 0);

  const selectedLabel = allSelected
    ? "All Pages"
    : selectedPageIds.length === 1
      ? pages.find((p) => p.page_id === selectedPageIds[0])?.page_name || "1 Page"
      : `${selectedPageIds.length} Pages`;

  return (
    <div className="rounded-lg border border-border bg-muted/30 overflow-hidden">
      {/* Compact header — always visible */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2 px-2.5 py-1.5 text-left hover:bg-accent/50 transition-colors"
      >
        {/* Stacked avatars */}
        <div className="flex -space-x-1.5 shrink-0">
          {(allSelected ? pages.slice(0, 3) : pages.filter((p) => selectedPageIds.includes(p.page_id)).slice(0, 3)).map((page) =>
            page.page_picture_url ? (
              <img
                key={page.page_id}
                src={page.page_picture_url}
                alt=""
                className="h-5 w-5 rounded-full object-cover ring-1 ring-card"
              />
            ) : (
              <span
                key={page.page_id}
                className="h-5 w-5 rounded-full bg-primary/15 text-primary flex items-center justify-center text-[8px] font-bold ring-1 ring-card"
              >
                {(page.page_name || "P")[0]}
              </span>
            )
          )}
        </div>
        <span className="text-xs font-medium text-foreground flex-1 truncate">{selectedLabel}</span>
        {totalUnread > 0 && (
          <span className="h-4 min-w-[16px] px-1 rounded-full bg-primary text-primary-foreground text-[9px] font-semibold flex items-center justify-center shrink-0">
            {totalUnread}
          </span>
        )}
        {expanded ? (
          <ChevronUp className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        )}
      </button>

      {/* Expandable page list */}
      {expanded && (
        <div className="border-t border-border/50 py-1 px-1 space-y-0.5 max-h-[180px] overflow-y-auto">
          {/* All Pages */}
          <button
            onClick={() => onTogglePage("all")}
            className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left transition-colors ${
              allSelected ? "bg-primary/10" : "hover:bg-accent/50"
            }`}
          >
            <span className="h-6 w-6 rounded-full bg-muted flex items-center justify-center text-[8px] font-bold text-muted-foreground shrink-0">
              All
            </span>
            <span className="text-xs font-medium text-foreground flex-1">All Pages</span>
            {allSelected && <Check className="h-3 w-3 text-primary shrink-0" />}
          </button>

          {pages.map((page) => {
            const isSelected = selectedPageIds.includes(page.page_id);
            const unread = unreadCounts[page.page_id] || 0;

            return (
              <button
                key={page.page_id}
                onClick={() => onTogglePage(page.page_id)}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left transition-colors ${
                  isSelected ? "bg-primary/10" : "hover:bg-accent/50"
                }`}
              >
                <div className="relative shrink-0">
                  {page.page_picture_url ? (
                    <img src={page.page_picture_url} alt="" className="h-6 w-6 rounded-full object-cover" />
                  ) : (
                    <span className="h-6 w-6 rounded-full bg-primary/15 text-primary flex items-center justify-center text-[9px] font-bold">
                      {(page.page_name || "P")[0]}
                    </span>
                  )}
                  {page.is_active !== false && (
                    <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-[hsl(142,70%,45%)] border border-card" />
                  )}
                </div>
                <span className="text-xs font-medium text-foreground flex-1 truncate">
                  {page.page_name || page.page_id}
                </span>
                {unread > 0 && (
                  <span className="h-4 min-w-[16px] px-1 rounded-full bg-primary text-primary-foreground text-[9px] font-semibold flex items-center justify-center shrink-0">
                    {unread}
                  </span>
                )}
                {isSelected && <Check className="h-3 w-3 text-primary shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
