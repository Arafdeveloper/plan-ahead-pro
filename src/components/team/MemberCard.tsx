import { MoreVertical, Mail, Building2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MemberAvatar } from "./MemberAvatar";
import { ScoreRing } from "./ScoreRing";
import type { TeamMember } from "@/hooks/useTeamMembers";

interface Props {
  member: TeamMember;
  score: number;
  tasksOpen: number;
  onEdit: () => void;
  onToggleActive: () => void;
  onOpen: () => void;
  canManage: boolean;
}

export function MemberCard({ member, score, tasksOpen, onEdit, onToggleActive, onOpen, canManage }: Props) {
  return (
    <Card className="group relative flex flex-col gap-4 p-5 transition-shadow hover:shadow-md">
      <div className="flex items-start gap-3">
        <MemberAvatar name={member.full_name} avatarUrl={member.avatar_url} size={48} online={member.status === "online"} />
        <div className="min-w-0 flex-1">
          <button onClick={onOpen} className="block truncate text-left font-semibold hover:text-primary">
            {member.full_name}
          </button>
          <p className="truncate text-xs text-muted-foreground">{member.role}</p>
        </div>
        <ScoreRing value={score} size={48} />
        {canManage && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7" aria-label="Member actions">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onEdit}>Edit member</DropdownMenuItem>
              <DropdownMenuItem onClick={onToggleActive}>
                {member.is_active ? "Deactivate" : "Reactivate"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <div className="space-y-1.5 text-xs text-muted-foreground">
        <p className="flex items-center gap-1.5 truncate">
          <Mail className="h-3.5 w-3.5 shrink-0" />
          {member.email}
        </p>
        {member.department && (
          <p className="flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5 shrink-0" />
            {member.department}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <Badge variant={member.is_active ? "secondary" : "outline"}>
          {member.is_active ? "Active" : "Inactive"}
        </Badge>
        <Badge variant="outline">{tasksOpen} open tasks</Badge>
        {member.assigned_clients.length > 0 && (
          <Badge variant="outline">{member.assigned_clients.length} clients</Badge>
        )}
      </div>
    </Card>
  );
}
