import { avatarGradient, initials } from "@/lib/team-utils";
import { cn } from "@/lib/utils";

interface Props {
  name: string;
  avatarUrl?: string | null;
  size?: number;
  online?: boolean;
  className?: string;
}

export function MemberAvatar({ name, avatarUrl, size = 40, online, className }: Props) {
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={`${name} avatar`}
          className="h-full w-full rounded-full object-cover"
          loading="lazy"
        />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center rounded-full font-semibold text-white"
          style={{ background: avatarGradient(name), fontSize: size * 0.36 }}
        >
          {initials(name)}
        </div>
      )}
      {online !== undefined && (
        <span
          className={cn(
            "absolute bottom-0 right-0 rounded-full border-2 border-card",
            online ? "bg-emerald-500" : "bg-muted-foreground"
          )}
          style={{ width: size * 0.28, height: size * 0.28 }}
        />
      )}
    </div>
  );
}
