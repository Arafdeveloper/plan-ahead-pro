import { cn } from "@/lib/utils";

interface SignalBadgeProps {
  signal: "scale" | "pause" | "watch";
  className?: string;
}

const config = {
  scale: { label: "Scale", dotClass: "bg-success", bgClass: "bg-success/10 text-success" },
  pause: { label: "Pause", dotClass: "bg-destructive", bgClass: "bg-destructive/10 text-destructive" },
  watch: { label: "Watch", dotClass: "bg-warning", bgClass: "bg-warning/10 text-warning" },
};

export function SignalBadge({ signal, className }: SignalBadgeProps) {
  const { label, dotClass, bgClass } = config[signal];

  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium", bgClass, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full animate-signal-pulse", dotClass)} />
      {label}
    </span>
  );
}
