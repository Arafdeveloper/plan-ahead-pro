import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { MemberAvatar } from "@/components/team/MemberAvatar";
import type { ClientInput, ClientRecord } from "@/hooks/useClients";
import type { TeamMember } from "@/hooks/useTeamMembers";
import { CLIENT_STATUSES, CURRENCIES, INDUSTRIES, SERVICES } from "@/lib/client-utils";
import { CLIENT_SOURCES } from "@/lib/client-sources";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  members: TeamMember[];
  client?: ClientRecord | null;
  onSubmit: (input: ClientInput) => Promise<{ error: unknown }>;
}

const empty = {
  name: "",
  industry: "",
  contact_name: "",
  contact_email: "",
  contact_phone: "",
  website_url: "",
  services: [] as string[],
  monthly_value: "",
  contract_start: "",
  contract_end: "",
  assigned_members: [] as string[],
  currency: "USD",
  status: "onboarding",
  platforms: [] as string[],
  notes: "",
  source: "other",
  source_detail: "",
};

export function ClientFormSheet({ open, onOpenChange, members, client, onSubmit }: Props) {
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (client) {
      setForm({
        name: client.name ?? "",
        industry: client.industry ?? "",
        contact_name: client.contact_name ?? "",
        contact_email: client.contact_email ?? "",
        contact_phone: client.contact_phone ?? "",
        website_url: client.website_url ?? "",
        services: client.services ?? [],
        monthly_value: String(client.monthly_value ?? ""),
        contract_start: client.contract_start ?? "",
        contract_end: client.contract_end ?? "",
        assigned_members: client.assigned_members ?? [],
        currency: client.currency ?? "USD",
        status: client.status ?? "active",
        platforms: client.platforms ?? [],
        notes: client.notes ?? "",
        source: client.source ?? "other",
        source_detail: client.source_detail ?? "",
      });
    } else {
      setForm(empty);
    }
  }, [open, client]);

  const set = <K extends keyof typeof empty>(k: K, v: (typeof empty)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const toggle = (key: "services" | "assigned_members" | "platforms", value: string) =>
    setForm((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value],
    }));

  const submit = async () => {
    if (!form.name.trim()) {
      toast.error("Company name is required");
      return;
    }
    setSaving(true);
    const { error } = await onSubmit({
      name: form.name.trim(),
      industry: form.industry || null,
      contact_name: form.contact_name || null,
      contact_email: form.contact_email || null,
      contact_phone: form.contact_phone || null,
      website_url: form.website_url || null,
      services: form.services,
      monthly_value: Number(form.monthly_value) || 0,
      contract_start: form.contract_start || null,
      contract_end: form.contract_end || null,
      assigned_members: form.assigned_members,
      currency: form.currency,
      status: form.status,
      platforms: form.platforms,
      notes: form.notes || null,
      source: form.source,
      source_detail: form.source_detail || null,
    });
    setSaving(false);
    if (error) {
      toast.error("Could not save client");
      return;
    }
    toast.success(client ? "Client updated" : "Client added");
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{client ? "Edit Client" : "Add Client"}</SheetTitle>
          <SheetDescription>
            Company details, services, contract terms and the team looking after them.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-5">
          <Field label="Company name">
            <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Acme Co." />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Industry">
              <Select value={form.industry} onValueChange={(v) => set("industry", v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {INDUSTRIES.map((i) => <SelectItem key={i} value={i}>{i}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Status">
              <Select value={form.status} onValueChange={(v) => set("status", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CLIENT_STATUSES.map((s) => (
                    <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Client source">
              <Select value={form.source} onValueChange={(v) => set("source", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CLIENT_SOURCES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Source detail">
              <Input value={form.source_detail} onChange={(e) => set("source_detail", e.target.value)} placeholder="e.g. referred by Rahim" />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Contact person">
              <Input value={form.contact_name} onChange={(e) => set("contact_name", e.target.value)} />
            </Field>
            <Field label="Phone">
              <Input value={form.contact_phone} onChange={(e) => set("contact_phone", e.target.value)} />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Email">
              <Input type="email" value={form.contact_email} onChange={(e) => set("contact_email", e.target.value)} />
            </Field>
            <Field label="Website">
              <Input value={form.website_url} onChange={(e) => set("website_url", e.target.value)} placeholder="https://" />
            </Field>
          </div>

          <Field label="Ad platforms">
            <div className="flex gap-4">
              {["Facebook Ads", "Google Ads"].map((p) => (
                <label key={p} className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox checked={form.platforms.includes(p)} onCheckedChange={() => toggle("platforms", p)} />
                  {p}
                </label>
              ))}
            </div>
          </Field>

          <Field label="Services">
            <div className="grid grid-cols-2 gap-2">
              {SERVICES.map((s) => (
                <label key={s} className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox checked={form.services.includes(s)} onCheckedChange={() => toggle("services", s)} />
                  {s}
                </label>
              ))}
            </div>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Monthly retainer">
              <Input
                type="number"
                min={0}
                value={form.monthly_value}
                onChange={(e) => set("monthly_value", e.target.value)}
                placeholder="0"
              />
            </Field>
            <Field label="Currency">
              <Select value={form.currency} onValueChange={(v) => set("currency", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((c) => (
                    <SelectItem key={c.code} value={c.code}>{c.symbol} {c.code}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Contract start">
              <Input type="date" value={form.contract_start} onChange={(e) => set("contract_start", e.target.value)} />
            </Field>
            <Field label="Contract end">
              <Input type="date" value={form.contract_end} onChange={(e) => set("contract_end", e.target.value)} />
            </Field>
          </div>

          <Field label="Assigned team members">
            {members.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No team members yet — add them under Team → Members.
              </p>
            ) : (
              <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-md border border-border p-2">
                {members.map((m) => (
                  <label key={m.id} className="flex cursor-pointer items-center gap-2 rounded p-1 text-sm hover:bg-muted">
                    <Checkbox
                      checked={form.assigned_members.includes(m.id)}
                      onCheckedChange={() => toggle("assigned_members", m.id)}
                    />
                    <MemberAvatar name={m.full_name} avatarUrl={m.avatar_url} size={22} />
                    <span className="truncate">{m.full_name}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{m.role}</span>
                  </label>
                ))}
              </div>
            )}
          </Field>

          <Field label="Notes">
            <Textarea rows={3} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </Field>

          <div className="flex justify-end gap-2 pb-6">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={submit} disabled={saving}>
              {saving ? "Saving…" : client ? "Save Changes" : "Add Client"}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
