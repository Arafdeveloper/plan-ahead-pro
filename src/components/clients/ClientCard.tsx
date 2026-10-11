import { Link } from "react-router-dom";
import { AlertTriangle, ExternalLink, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MemberAvatar } from "@/components/team/MemberAvatar";
import { ClientAvatar } from "@/components/clients/ClientAvatar";
import type { ClientRecord } from "@/hooks/useClients";
import type { TeamMember } from "@/hooks/useTeamMembers";
import {
  HEALTH_META,
  STATUS_META,
  daysSince,
  daysUntil,
  formatMoney,
  healthTier,
} from "@/lib/client-utils";
import { cn } from "@/lib/utils";
import { sourceLabel } from "@/lib/client-sources";

interface Props {
  client: ClientRecord;
  members: TeamMember[];
  onEdit?: (client: ClientRecord) => void;
}

export function ClientCard({ client, members, onEdit }: Props) {
  const tier = healthTier(client.health_score);
  const meta = HEALTH_META[tier];
  const endsIn = daysUntil(client.contract_end);
  const lastSeen = daysSince(client.last_activity_at);
  const assigned = members.filter((m) => client.assigned_members?.includes(m.id));

  return (
    <Card className="flex flex-col gap-4 p-5 transition-shadow hover:shadow-md">
      <div className="flex items-start gap-3">
        <ClientAvatar name={client.name} logoUrl={client.logo_url} color={client.color} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-foreground">{client.name}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {client.industry && (
              <Badge variant="secondary" className="text-[10px] font-normal">
                {client.industry}
              </Badge>
            )}
            <Badge variant="outline" className={cn("text-[10px] capitalize", STATUS_META[client.status])}>
              {client.status}
            </Badge>
            <Badge variant="outline" className="text-[10px] font-normal text-muted-foreground">
              {sourceLabel(client.source)}
            </Badge>
          </div>
        </div>
        <Badge variant="outline" className={cn("shrink-0 gap-1 text-[10px]", meta.className)}>
          <span aria-hidden>{meta.dot}</span>
          {client.health_score}
        </Badge>
      </div>

      <div>
        <p className="text-2xl font-semibold text-foreground">
          {formatMoney(client.monthly_value, client.currency)}
          <span className="ml-1 text-xs font-normal text-muted-foreground">/ month</span>
        </p>
      </div>

      {client.services?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {client.services.slice(0, 4).map((s) => (
            <span
              key={s}
              className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] text-primary"
            >
              {s}
            </span>
          ))}
          {client.services.length > 4 && (
            <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
              +{client.services.length - 4}
            </span>
          )}
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex -space-x-2">
          {assigned.slice(0, 4).map((m) => (
            <MemberAvatar
              key={m.id}
              name={m.full_name}
              avatarUrl={m.avatar_url}
              size={26}
              className="rounded-full ring-2 ring-card"
            />
          ))}
          {assigned.length === 0 && (
            <span className="text-xs text-muted-foreground">No team assigned</span>
          )}
          {assigned.length > 4 && (
            <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-muted text-[10px] ring-2 ring-card">
              +{assigned.length - 4}
            </span>
          )}
        </div>

        {endsIn !== null && (
          <span
            className={cn(
              "flex items-center gap-1 text-xs",
              endsIn < 30 ? "font-medium text-amber-600 dark:text-amber-400" : "text-muted-foreground"
            )}
          >
            {endsIn < 30 && <AlertTriangle className="h-3 w-3" />}
            {endsIn < 0 ? "Contract expired" : `Ends in ${endsIn}d`}
          </span>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-border pt-3">
        <span className="text-[11px] text-muted-foreground">
          {lastSeen === null
            ? "No activity"
            : lastSeen === 0
              ? "Active today"
              : `Active ${lastSeen}d ago`}
        </span>
        <div className="flex items-center gap-1.5">
          {onEdit && (
            <Button size="sm" variant="ghost" className="gap-1.5" onClick={() => onEdit(client)}>
              <Pencil className="h-3 w-3" /> Edit
            </Button>
          )}
          <Button asChild size="sm" variant="secondary" className="gap-1.5">
            <Link to={`/admin/clients/${client.id}`}>
              View Profile <ExternalLink className="h-3 w-3" />
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}
