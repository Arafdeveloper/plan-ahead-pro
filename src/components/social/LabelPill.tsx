import { X } from "lucide-react";

interface LabelPillProps {
  name: string;
  color: string;
  icon: string;
  onRemove?: () => void;
  size?: "sm" | "md";
}

export function LabelPill({ name, color, icon, onRemove, size = "sm" }: LabelPillProps) {
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full border font-medium transition-colors ${
        size === "sm" ? "text-[9px] px-1.5 py-0 h-4" : "text-xs px-2 py-0.5 h-5"
      }`}
      style={{
        backgroundColor: `${color}15`,
        borderColor: `${color}40`,
        color: color,
      }}
    >
      <span>{icon}</span>
      <span>{name}</span>
      {onRemove && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="ml-0.5 hover:opacity-70 transition-opacity"
        >
          <X className="h-2.5 w-2.5" />
        </button>
      )}
    </span>
  );
}
