import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  label: string;
  value: string;
  trend?: number;
  icon: LucideIcon;
  borderColor: string;
  subtitle?: string;
}

export function GoalMetricCard({ label, value, trend, icon: Icon, borderColor, subtitle }: Props) {
  return (
    <div
      className="rounded-xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:shadow-md"
      style={{ borderTopWidth: "3px", borderTopColor: borderColor }}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <Icon className="w-4 h-4 text-muted-foreground" />
      </div>
      <p className="text-xl font-bold leading-none">{value}</p>
      {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
      {trend !== undefined && trend !== 0 && (
        <p className={cn("text-xs mt-1 font-medium", trend > 0 ? "text-green-600" : "text-red-500")}>
          {trend > 0 ? "↑" : "↓"} {Math.abs(trend).toFixed(1)}%
        </p>
      )}
    </div>
  );
}
