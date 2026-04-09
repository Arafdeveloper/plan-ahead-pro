import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useDesignVariant, type DesignVariant } from "@/contexts/DesignVariantContext";
import { TrendingUp, TrendingDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface DashboardMetricCardProps {
  label: string;
  value: number;
  format: "currency" | "percent" | "number" | "multiplier";
  trend: number; // percentage change
  icon: LucideIcon;
  accentColor: string; // hex color
  delay?: number;
}

function formatValue(value: number, format: DashboardMetricCardProps["format"]): string {
  switch (format) {
    case "currency":
      return value >= 1000 ? `$${(value / 1000).toFixed(1)}K` : `$${value.toFixed(2)}`;
    case "percent":
      return `${value.toFixed(2)}%`;
    case "multiplier":
      return `${value.toFixed(2)}x`;
    case "number":
      return value >= 1000 ? `${(value / 1000).toFixed(1)}K` : value.toFixed(0);
  }
}

function getVariantStyles(variant: DesignVariant, color: string) {
  switch (variant) {
    case "border":
      return {
        card: "border-t-[3px]",
        cardStyle: { borderTopColor: color } as React.CSSProperties,
      };
    case "filled":
      return {
        card: "",
        cardStyle: { backgroundColor: `${color}0D` } as React.CSSProperties, // 5% opacity
      };
    case "glow":
      return {
        card: "hover:shadow-lg",
        cardStyle: { "--glow-color": color } as React.CSSProperties,
      };
  }
}

export function DashboardMetricCard({
  label,
  value,
  format,
  trend,
  icon: Icon,
  accentColor,
  delay = 0,
}: DashboardMetricCardProps) {
  const [displayValue, setDisplayValue] = useState(0);
  const [visible, setVisible] = useState(false);
  const rafRef = useRef<number>(0);
  const { variant } = useDesignVariant();

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  useEffect(() => {
    if (!visible) return;
    const duration = 1000;
    const start = performance.now();
    const animate = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(value * eased);
      if (progress < 1) rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, visible]);

  const trendPositive = trend >= 0;
  const variantStyles = getVariantStyles(variant, accentColor);

  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-xl border border-border bg-card p-5 transition-all duration-200 ease-out",
        "hover:-translate-y-[3px]",
        variant === "glow" && "hover:ring-2 hover:ring-opacity-50",
        variantStyles.card,
        visible ? "animate-fade-up" : "opacity-0"
      )}
      style={{
        ...variantStyles.cardStyle,
        ...(variant === "glow" ? { "--tw-ring-color": accentColor } as React.CSSProperties : {}),
      }}
      onMouseEnter={(e) => {
        if (variant !== "filled") {
          e.currentTarget.style.borderColor = accentColor;
          e.currentTarget.style.backgroundColor = `${accentColor}0D`;
        }
      }}
      onMouseLeave={(e) => {
        if (variant !== "filled") {
          e.currentTarget.style.borderColor = "";
          if (variant === "border") e.currentTarget.style.backgroundColor = "";
        }
      }}
    >
      <div className="flex items-start justify-between">
        <div
          className="flex h-9 w-9 items-center justify-center rounded-lg"
          style={{ backgroundColor: `${accentColor}1A` }}
        >
          <Icon className="h-4 w-4" style={{ color: accentColor }} />
        </div>
        <div className={cn("flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", trendPositive ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-red-500/10 text-red-600 dark:text-red-400")}>
          {trendPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          {Math.abs(trend).toFixed(1)}%
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-medium tracking-tight">{formatValue(displayValue, format)}</p>
    </div>
  );
}
