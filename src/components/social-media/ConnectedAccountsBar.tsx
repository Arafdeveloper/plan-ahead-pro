import { Facebook, Instagram, Linkedin, Plus, Check, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SocialAccount } from "@/hooks/useSocialAccounts";

const PLATFORMS = [
  { key: "facebook", label: "Facebook Page", Icon: Facebook, accent: "bg-brand-fb text-white" },
  { key: "instagram", label: "Instagram", Icon: Instagram, accent: "bg-gradient-to-br from-[hsl(var(--brand-ig-from))] to-[hsl(var(--brand-ig-to))] text-white" },
  { key: "linkedin", label: "LinkedIn", Icon: Linkedin, accent: "bg-brand-li text-white" },
];

function fmt(n: number) {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return `${n}`;
}

interface Props {
  accounts: SocialAccount[];
  onConnect: (platform: string) => void;
  onManage?: (platform: string) => void;
}

export function ConnectedAccountsBar({ accounts, onConnect, onManage }: Props) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {PLATFORMS.map(({ key, label, Icon, accent }) => {
        const platformAccounts = accounts.filter(a => a.platform === key && a.is_connected);
        const acc = platformAccounts[0];
        const connected = !!acc;
        const multi = platformAccounts.length > 1;
        return (
          <div key={key} className="rounded-xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className={cn("flex h-11 w-11 items-center justify-center rounded-lg", accent)}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-display text-sm font-semibold text-foreground">{label}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {acc?.account_name ?? "Not connected"}
                  {multi && (
                    <span className="ml-1 text-muted-foreground/70">+{platformAccounts.length - 1} more</span>
                  )}
                </div>
              </div>
              {connected ? (
                <div className="flex items-center gap-1">
                  <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                    <Check className="h-3 w-3" /> Connected
                  </span>
                  {(key === "facebook" || key === "instagram") && onManage && (
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => onManage(key)}
                      className="h-7 w-7"
                      title="Manage accounts"
                    >
                      <Settings2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onConnect(key)}
                  className="h-7 gap-1 text-xs"
                >
                  <Plus className="h-3 w-3" /> Connect
                </Button>
              )}
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-xs text-muted-foreground">Followers</span>
              <span className="font-display text-lg font-bold tabular-nums text-foreground">
                {fmt(acc?.followers ?? 0)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
