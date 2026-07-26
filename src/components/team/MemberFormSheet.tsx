import { useEffect, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DEPARTMENTS, PERMISSION_KEYS, TEAM_ROLES } from "@/lib/team-utils";
import type { TeamMember } from "@/hooks/useTeamMembers";
import { useClientsList } from "@/hooks/useClientsList";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  member?: TeamMember | null;
  onSave: (values: {
    full_name: string;
    email: string;
    role: string;
    department: string | null;
    permissions: string[];
    assigned_clients: string[];
    is_active: boolean;
  }) => Promise<{ error: unknown } | void>;
}

export function MemberFormSheet({ open, onOpenChange, member, onSave }: Props) {
  const clients = useClientsList();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>("Media Buyer");
  const [department, setDepartment] = useState<string>("");
  const [permissions, setPermissions] = useState<string[]>([]);
  const [assigned, setAssigned] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFullName(member?.full_name ?? "");
    setEmail(member?.email ?? "");
    setRole(member?.role ?? "Media Buyer");
    setDepartment(member?.department ?? "");
    setPermissions(member?.permissions ?? []);
    setAssigned(member?.assigned_clients ?? []);
    setIsActive(member?.is_active ?? true);
  }, [open, member]);

  const toggle = (list: string[], value: string, set: (v: string[]) => void) =>
    set(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);

  const submit = async () => {
    if (!fullName.trim()) return toast.error("Name is required");
    if (!email.trim()) return toast.error("Email is required");
    setSaving(true);
    const res = await onSave({
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      role,
      department: department || null,
      permissions,
      assigned_clients: assigned,
      is_active: isActive,
    });
    setSaving(false);
    if (res && (res as any).error) return toast.error("Could not save member");
    toast.success(member ? "Member updated" : "Member invited");
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{member ? "Edit member" : "Invite team member"}</SheetTitle>
        </SheetHeader>

        <ScrollArea className="-mx-6 flex-1 px-6">
          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="tm-name">Full name</Label>
              <Input id="tm-name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Rafiq Hasan" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tm-email">Email</Label>
              <Input id="tm-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@agency.com" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TEAM_ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Select value={department || "none"} onValueChange={(v) => setDepartment(v === "none" ? "" : v)}>
                  <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {DEPARTMENTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Permissions</Label>
              <div className="grid gap-2 rounded-md border border-border p-3">
                {PERMISSION_KEYS.map((p) => (
                  <label key={p.key} className="flex cursor-pointer items-center gap-2 text-sm">
                    <Checkbox
                      checked={permissions.includes(p.key)}
                      onCheckedChange={() => toggle(permissions, p.key, setPermissions)}
                    />
                    {p.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Assigned clients</Label>
              {clients.length === 0 ? (
                <p className="text-xs text-muted-foreground">No clients yet.</p>
              ) : (
                <div className="grid max-h-48 gap-2 overflow-auto rounded-md border border-border p-3">
                  {clients.map((c) => (
                    <label key={c.id} className="flex cursor-pointer items-center gap-2 text-sm">
                      <Checkbox checked={assigned.includes(c.id)} onCheckedChange={() => toggle(assigned, c.id, setAssigned)} />
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
                      {c.name}
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">Inactive members keep history but can't be assigned.</p>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>
          </div>
        </ScrollArea>

        <SheetFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={saving}>{saving ? "Saving…" : member ? "Save changes" : "Send invite"}</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
