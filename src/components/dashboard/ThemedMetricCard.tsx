import { useState } from "react";
import { LucideIcon } from "lucide-react";
import { useDesignVariant } from "@/contexts/DesignVariantContext";

export type CardColorTheme =
  | "purple"
  | "green"
  | "amber"
  | "blue"
  | "cyan"
  | "pink"
  | "teal"
  | "red";

interface ThemeColors {
  day: {
    border: string;
    borderTop: string;
    hoverBg: string;
    hoverBorder: string;
    shadow: string;
    iconBg: string;
    iconColor: string;
    label: string;
    value: string;
    barTrack: string;
    barFill: string;
  };
  night: {
    bg: string;
    border: string;
    borderTop: string;
    hoverBg: string;
    hoverBorder: string;
    shadow: string;
    iconBg: string;
    iconColor: string;
    label: string;
    value: string;
    barFill: string;
  };
}

const themes: Record<CardColorTheme, ThemeColors> = {
  purple: {
    day: { border: "#e9d5ff", borderTop: "#7c3aed", hoverBg: "#f5f0ff", hoverBorder: "#7c3aed", shadow: "rgba(124,58,237,0.18)", iconBg: "#ede9fe", iconColor: "#7c3aed", label: "#9333ea", value: "#4c1d95", barTrack: "#f3f0ff", barFill: "#7c3aed" },
    night: { bg: "#1a1535", border: "#4c3d9e", borderTop: "#7c3aed", hoverBg: "#211a45", hoverBorder: "#7c3aed", shadow: "rgba(124,58,237,0.30)", iconBg: "rgba(124,58,237,0.20)", iconColor: "#a78bfa", label: "#7c6fd0", value: "#e9d5ff", barFill: "#7c3aed" },
  },
  green: {
    day: { border: "#bbf7d0", borderTop: "#16a34a", hoverBg: "#f0fdf4", hoverBorder: "#16a34a", shadow: "rgba(22,163,74,0.18)", iconBg: "#dcfce7", iconColor: "#16a34a", label: "#15803d", value: "#14532d", barTrack: "#f0fdf4", barFill: "#16a34a" },
    night: { bg: "#0c1f14", border: "#15803d", borderTop: "#16a34a", hoverBg: "#0f2a1a", hoverBorder: "#16a34a", shadow: "rgba(22,163,74,0.30)", iconBg: "rgba(22,163,74,0.20)", iconColor: "#4ade80", label: "#4ade80", value: "#bbf7d0", barFill: "#16a34a" },
  },
  amber: {
    day: { border: "#fde68a", borderTop: "#d97706", hoverBg: "#fffbeb", hoverBorder: "#d97706", shadow: "rgba(217,119,6,0.18)", iconBg: "#fef9c3", iconColor: "#d97706", label: "#b45309", value: "#78350f", barTrack: "#fffbeb", barFill: "#d97706" },
    night: { bg: "#1f1a0c", border: "#d97706", borderTop: "#f59e0b", hoverBg: "#2a2010", hoverBorder: "#f59e0b", shadow: "rgba(217,119,6,0.30)", iconBg: "rgba(217,119,6,0.20)", iconColor: "#fbbf24", label: "#fbbf24", value: "#fde68a", barFill: "#d97706" },
  },
  blue: {
    day: { border: "#bae6fd", borderTop: "#0891b2", hoverBg: "#f0f9ff", hoverBorder: "#0891b2", shadow: "rgba(8,145,178,0.18)", iconBg: "#e0f2fe", iconColor: "#0891b2", label: "#0369a1", value: "#0c4a6e", barTrack: "#f0f9ff", barFill: "#0891b2" },
    night: { bg: "#0c1f2e", border: "#0891b2", borderTop: "#0891b2", hoverBg: "#0f2a3d", hoverBorder: "#22d3ee", shadow: "rgba(8,145,178,0.30)", iconBg: "rgba(8,145,178,0.20)", iconColor: "#22d3ee", label: "#22d3ee", value: "#bae6fd", barFill: "#0891b2" },
  },
  cyan: {
    day: { border: "#a5f3fc", borderTop: "#0e7490", hoverBg: "#ecfeff", hoverBorder: "#0e7490", shadow: "rgba(14,116,144,0.18)", iconBg: "#cffafe", iconColor: "#0e7490", label: "#0e7490", value: "#164e63", barTrack: "#ecfeff", barFill: "#0e7490" },
    night: { bg: "#0c1c20", border: "#0e7490", borderTop: "#0e7490", hoverBg: "#0f2530", hoverBorder: "#67e8f9", shadow: "rgba(14,116,144,0.30)", iconBg: "rgba(14,116,144,0.20)", iconColor: "#67e8f9", label: "#67e8f9", value: "#a5f3fc", barFill: "#0e7490" },
  },
  pink: {
    day: { border: "#fbcfe8", borderTop: "#be185d", hoverBg: "#fdf2f8", hoverBorder: "#be185d", shadow: "rgba(190,24,93,0.18)", iconBg: "#fce7f3", iconColor: "#be185d", label: "#be185d", value: "#831843", barTrack: "#fdf2f8", barFill: "#be185d" },
    night: { bg: "#1f0c18", border: "#be185d", borderTop: "#be185d", hoverBg: "#2a0f20", hoverBorder: "#f472b6", shadow: "rgba(190,24,93,0.30)", iconBg: "rgba(190,24,93,0.20)", iconColor: "#f472b6", label: "#f472b6", value: "#fbcfe8", barFill: "#be185d" },
  },
  teal: {
    day: { border: "#99f6e4", borderTop: "#0f6e56", hoverBg: "#f0fdfa", hoverBorder: "#0f6e56", shadow: "rgba(15,110,86,0.18)", iconBg: "#ccfbf1", iconColor: "#0f6e56", label: "#0f6e56", value: "#042f21", barTrack: "#f0fdfa", barFill: "#0f6e56" },
    night: { bg: "#041f18", border: "#0f6e56", borderTop: "#0f6e56", hoverBg: "#062a20", hoverBorder: "#34d399", shadow: "rgba(15,110,86,0.30)", iconBg: "rgba(15,110,86,0.20)", iconColor: "#34d399", label: "#34d399", value: "#a7f3d0", barFill: "#0f6e56" },
  },
  red: {
    day: { border: "#fecaca", borderTop: "#dc2626", hoverBg: "#fff5f5", hoverBorder: "#dc2626", shadow: "rgba(220,38,38,0.18)", iconBg: "#fee2e2", iconColor: "#dc2626", label: "#dc2626", value: "#7f1d1d", barTrack: "#fff1f1", barFill: "#dc2626" },
    night: { bg: "#1f0c0c", border: "#dc2626", borderTop: "#dc2626", hoverBg: "#2a1010", hoverBorder: "#f87171", shadow: "rgba(220,38,38,0.30)", iconBg: "rgba(220,38,38,0.20)", iconColor: "#f87171", label: "#f87171", value: "#fecaca", barFill: "#dc2626" },
  },
};

interface Props {
  label: string;
  value: string;
  icon: LucideIcon;
  colorTheme: CardColorTheme;
  trend?: number;
  subtitle?: string;
  iconLabel?: string;
  progressPercent?: number;
}

export function ThemedMetricCard({
  label,
  value,
  icon: Icon,
  colorTheme,
  trend,
  subtitle,
  iconLabel,
  progressPercent,
}: Props) {
  const { isDark } = useDesignVariant();
  const [hovered, setHovered] = useState(false);
  const t = themes[colorTheme];
  const mode = isDark ? t.night : t.day;

  const cardStyle: React.CSSProperties = {
    borderRadius: 14,
    padding: "16px 18px",
    border: `2px solid ${hovered ? (isDark ? mode.hoverBorder : mode.hoverBorder) : mode.border}`,
    borderTopWidth: 3,
    borderTopColor: isDark ? mode.borderTop : mode.borderTop,
    backgroundColor: hovered
      ? mode.hoverBg
      : isDark
      ? (mode as typeof t.night).bg
      : "#ffffff",
    boxShadow: hovered ? `0 8px ${isDark ? "28px" : "24px"} ${mode.shadow}` : "none",
    transform: hovered ? "translateY(-3px)" : "translateY(0)",
    transition: "all 200ms ease",
    cursor: "pointer",
    overflow: "hidden",
    position: "relative",
  };

  const barPercent = progressPercent ?? (trend !== undefined ? Math.min(Math.abs(trend) * 5, 100) : 50);

  return (
    <div
      style={cardStyle}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Icon */}
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 12,
          backgroundColor: isDark ? (mode as typeof t.night).iconBg : (mode as typeof t.day).iconBg,
          fontSize: 13,
          fontWeight: 600,
          color: isDark ? (mode as typeof t.night).iconColor : (mode as typeof t.day).iconColor,
        }}
      >
        {iconLabel ? (
          <span style={{ fontSize: 11, fontWeight: 700 }}>{iconLabel}</span>
        ) : (
          <Icon style={{ width: 16, height: 16 }} />
        )}
      </div>

      {/* Label */}
      <div
        style={{
          fontSize: 10,
          letterSpacing: "0.8px",
          textTransform: "uppercase",
          marginBottom: 6,
          fontWeight: 500,
          color: isDark ? (mode as typeof t.night).label : (mode as typeof t.day).label,
          transition: "color 250ms",
        }}
      >
        {label}
      </div>

      {/* Value */}
      <div
        style={{
          fontSize: 22,
          fontWeight: 600,
          lineHeight: 1,
          marginBottom: 8,
          color: isDark ? (mode as typeof t.night).value : (mode as typeof t.day).value,
          transition: "color 250ms",
        }}
      >
        {value}
      </div>

      {/* Trend / Subtitle */}
      {trend !== undefined && trend !== 0 && (
        <div style={{ fontSize: 11 }} className={trend > 0 ? "text-green-600" : "text-red-600"}>
          {trend > 0 ? "↑" : "↓"} {Math.abs(trend).toFixed(1)}%
        </div>
      )}
      {subtitle && (
        <div
          style={{
            fontSize: 11,
            color: isDark ? (mode as typeof t.night).label : (mode as typeof t.day).label,
          }}
        >
          {subtitle}
        </div>
      )}

      {/* Mini progress bar */}
      <div
        style={{
          height: 3,
          borderRadius: 2,
          marginTop: 10,
          backgroundColor: isDark ? "rgba(255,255,255,0.06)" : (mode as typeof t.day).barTrack || "#f1f3f8",
          transition: "background 250ms",
        }}
      >
        <div
          style={{
            height: 3,
            borderRadius: 2,
            width: `${barPercent}%`,
            backgroundColor: isDark ? (mode as typeof t.night).barFill : (mode as typeof t.day).barFill,
            transition: "width 300ms",
          }}
        />
      </div>
    </div>
  );
}
