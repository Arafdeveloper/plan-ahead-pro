import { cn } from "@/lib/utils";
import { initials } from "@/lib/client-utils";

interface Props {
  name: string;
  logoUrl?: string | null;
  color?: string | null;
  size?: number;
  className?: string;
}

export function ClientAvatar({ name, logoUrl, color, size = 44, className }: Props) {
  return (
    <div className={cn("shrink-0", className)} style={{ width: size, height: size }}>
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={`${name} logo`}
          className="h-full w-full rounded-xl border border-border object-cover"
          loading="lazy"
        />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center rounded-xl font-semibold text-white"
          style={{
            background: `linear-gradient(135deg, ${color || "#7c6ff7"}, ${color || "#7c6ff7"}99)`,
            fontSize: size * 0.38,
          }}
        >
          {initials(name) || "?"}
        </div>
      )}
    </div>
  );
}
