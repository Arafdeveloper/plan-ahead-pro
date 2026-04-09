import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  label: string;
  value: number;
  format: "currency" | "percent" | "number" | "multiplier";
  signal?: "green" | "amber" | "red" | "blue";
  signalLabel?: string;
  delay?: number;
}

const stripeColors = {
  green: "bg-success",
  amber: "bg-warning",
  red: "bg-destructive",
  blue: "bg-primary",
};

const dotColors = {
  green: "bg-success",
  amber: "bg-warning",
  red: "bg-destructive",
  blue: "bg-primary",
};

function formatValue(value: number, format: MetricCardProps["format"]): string {
  switch (format) {
    case "currency":
      return value >= 1000
        ? `$${(value / 1000).toFixed(1)}K`
        : `$${value.toFixed(2)}`;
    case "percent":
      return `${value.toFixed(2)}%`;
    case "multiplier":
      return `${value.toFixed(2)}x`;
    case "number":
      return value >= 1000
        ? `${(value / 1000).toFixed(1)}K`
        : value.toFixed(0);
  }
}

export function MetricCard({ label, value, format, signal = "blue", signalLabel, delay = 0 }: MetricCardProps) {
  const [displayValue, setDisplayValue] = useState(0);
  const [visible, setVisible] = useState(false);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(timer);
  }, [delay]);

  useEffect(() => {
    if (!visible) return;
    const duration = 1200;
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

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-border bg-card p-5 transition-all",
        visible ? "animate-fade-up" : "opacity-0"
      )}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{label}</p>
        {signalLabel && (
          <div className="flex items-center gap-1.5">
            <span className={cn("h-2 w-2 rounded-full animate-signal-pulse", dotColors[signal])} />
            <span className="text-xs text-muted-foreground">{signalLabel}</span>
          </div>
        )}
      </div>
      <p className="mt-2 text-2xl font-bold">{formatValue(displayValue, format)}</p>
      <div className={cn("absolute bottom-0 left-0 right-0 h-[3px]", stripeColors[signal])} />
    </div>
  );
}
