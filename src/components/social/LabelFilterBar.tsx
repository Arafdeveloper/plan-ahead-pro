import type { Label } from "./LabelPickerDropdown";

interface LabelFilterBarProps {
  labels: Label[];
  activeLabelId: string | null;
  onSelect: (labelId: string | null) => void;
  conversationLabelCounts: Record<string, number>;
}

export function LabelFilterBar({ labels, activeLabelId, onSelect, conversationLabelCounts }: LabelFilterBarProps) {
  if (labels.length === 0) return null;

  return (
    <div className="flex gap-1 flex-wrap">
      <button
        onClick={() => onSelect(null)}
        className={`text-[10px] px-2 py-0.5 rounded-full border transition-colors ${
          activeLabelId === null
            ? "bg-primary text-primary-foreground border-primary"
            : "border-border text-muted-foreground hover:text-foreground hover:border-foreground/30"
        }`}
      >
        All
      </button>
      {labels.map((label) => {
        const count = conversationLabelCounts[label.id] || 0;
        const active = activeLabelId === label.id;
        return (
          <button
            key={label.id}
            onClick={() => onSelect(active ? null : label.id)}
            className="text-[10px] px-2 py-0.5 rounded-full border transition-colors flex items-center gap-0.5"
            style={{
              backgroundColor: active ? `${label.color}20` : "transparent",
              borderColor: active ? label.color : undefined,
              color: active ? label.color : undefined,
            }}
          >
            <span>{label.icon}</span>
            <span>{label.name}</span>
            {count > 0 && (
              <span
                className="ml-0.5 text-[8px] rounded-full px-1"
                style={{ backgroundColor: `${label.color}20` }}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
