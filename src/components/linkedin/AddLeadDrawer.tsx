import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { LeadInput, LinkedinLead, LinkedinStatus, Temperature } from "@/hooks/useLinkedinLeads";

const STATUSES: LinkedinStatus[] = [
  "To reach out",
  "Request Sent",
  "Connected",
  "Follow-up Sent",
  "In Conversation",
  "Won",
];

const TEMPS: Temperature[] = ["Hot", "Warm", "Cold"];

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSubmit: (input: LeadInput) => Promise<void> | void;
  initial?: LinkedinLead | null;
}

const empty: LeadInput = {
  full_name: "",
  linkedin_url: "",
  company: "",
  position: "",
  location: "",
  email: "",
  notes: "",
  status: "To reach out",
  temperature: "Warm",
  follow_up_date: "",
};

export function AddLeadDrawer({ open, onOpenChange, onSubmit, initial }: Props) {
  const [form, setForm] = useState<LeadInput>(empty);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initial) {
      setForm({
        full_name: initial.full_name,
        linkedin_url: initial.linkedin_url ?? "",
        company: initial.company ?? "",
        position: initial.position ?? "",
        location: initial.location ?? "",
        email: initial.email ?? "",
        notes: initial.notes ?? "",
        status: initial.status,
        temperature: initial.temperature,
        follow_up_date: initial.follow_up_date ?? "",
      });
    } else {
      setForm(empty);
    }
  }, [initial, open]);

  const set = <K extends keyof LeadInput>(k: K, v: LeadInput[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.full_name.trim()) return;
    setSaving(true);
    await onSubmit({
      ...form,
      follow_up_date: form.follow_up_date || null,
    });
    setSaving(false);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{initial ? "Edit Contact" : "Add LinkedIn Contact"}</SheetTitle>
          <SheetDescription>Track your outreach pipeline</SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          <Field label="Full Name *">
            <Input value={form.full_name} onChange={(e) => set("full_name", e.target.value)} placeholder="Jane Doe" />
          </Field>
          <Field label="LinkedIn URL">
            <Input value={form.linkedin_url ?? ""} onChange={(e) => set("linkedin_url", e.target.value)} placeholder="https://linkedin.com/in/..." />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Company">
              <Input value={form.company ?? ""} onChange={(e) => set("company", e.target.value)} />
            </Field>
            <Field label="Position">
              <Input value={form.position ?? ""} onChange={(e) => set("position", e.target.value)} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Location">
              <Input value={form.location ?? ""} onChange={(e) => set("location", e.target.value)} />
            </Field>
            <Field label="Email">
              <Input type="email" value={form.email ?? ""} onChange={(e) => set("email", e.target.value)} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Status">
              <Select value={form.status} onValueChange={(v) => set("status", v as LinkedinStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Temperature">
              <Select value={form.temperature} onValueChange={(v) => set("temperature", v as Temperature)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TEMPS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field label="Follow-up date">
            <Input type="date" value={form.follow_up_date ?? ""} onChange={(e) => set("follow_up_date", e.target.value)} />
          </Field>
          <Field label="Notes">
            <Textarea rows={4} value={form.notes ?? ""} onChange={(e) => set("notes", e.target.value)} />
          </Field>

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={submit} disabled={saving || !form.full_name.trim()} className="bg-[#7c6ff7] hover:bg-[#6a5df0] text-white">
              {saving ? "Saving..." : initial ? "Save" : "Add Contact"}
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
      <Label className="text-xs uppercase tracking-wide text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
