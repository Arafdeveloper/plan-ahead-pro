import { cn } from "@/lib/utils";

interface PlatformTabsProps {
  platforms: string[];
  active: string;
  onChange: (platform: string) => void;
}

export function PlatformTabs({ platforms, active, onChange }: PlatformTabsProps) {
  const tabs = ["All", ...platforms];

  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <button
          key={tab}
          onClick={() => onChange(tab)}
          className={cn(
            "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
            active === tab
              ? "bg-primary text-primary-foreground"
              : "border border-border bg-card text-muted-foreground hover:bg-accent"
          )}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}
