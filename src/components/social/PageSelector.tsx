import { Check } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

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
  const allSelected = selectedPageIds.length === 0;

  return (
    <div className="space-y-1">
      {/* All Pages option */}
      <button
        onClick={() => onTogglePage("all")}
        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
          allSelected
            ? "bg-primary/10 ring-1 ring-primary/40"
            : "hover:bg-accent/50"
        }`}
      >
        <span className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold text-muted-foreground shrink-0">
          All
        </span>
        <div className="flex-1 min-w-0">
          <span className="text-[13px] font-medium text-foreground">All Pages</span>
        </div>
        {allSelected && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
      </button>

      <ScrollArea className="max-h-[160px]">
        {pages.map((page) => {
          const isSelected = selectedPageIds.includes(page.page_id);
          const unread = unreadCounts[page.page_id] || 0;

          return (
            <button
              key={page.page_id}
              onClick={() => onTogglePage(page.page_id)}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${
                isSelected
                  ? "bg-primary/10 ring-1 ring-primary/40"
                  : "hover:bg-accent/50"
              }`}
            >
              <div className="relative shrink-0">
                {page.page_picture_url ? (
                  <img
                    src={page.page_picture_url}
                    alt={page.page_name || ""}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <span className="h-8 w-8 rounded-full bg-[hsl(220,80%,95%)] text-[hsl(220,80%,52%)] flex items-center justify-center text-xs font-bold">
                    {(page.page_name || "P")[0]}
                  </span>
                )}
                {page.is_active !== false && (
                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-[hsl(142,70%,45%)] border-2 border-card" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[13px] font-medium text-foreground truncate block">
                  {page.page_name || page.page_id}
                </span>
              </div>
              {unread > 0 && (
                <span className="h-5 min-w-[20px] px-1.5 rounded-full bg-primary text-primary-foreground text-[10px] font-semibold flex items-center justify-center shrink-0">
                  {unread}
                </span>
              )}
              {isSelected && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
            </button>
          );
        })}
      </ScrollArea>
    </div>
  );
}
