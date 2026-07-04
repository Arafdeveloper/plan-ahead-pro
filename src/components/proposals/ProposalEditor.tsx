import { useState } from "react";
import type { Proposal } from "@/hooks/useProposals";
import { useProposals } from "@/hooks/useProposals";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Sparkles, Download, Copy, Save, Loader2 } from "lucide-react";
import { ProposalPreview } from "./ProposalPreview";
import { toast } from "sonner";
import { TEMPLATE_LIST, DEFAULT_TEMPLATE, INTENSITY_LIST, DEFAULT_INTENSITY, type TemplateId, type IntensityId } from "@/lib/proposal-templates";

interface Props {
  proposal: Proposal;
  onBack: () => void;
  onSave: (patch: Partial<Proposal>) => Promise<void>;
}

export function ProposalEditor({ proposal, onBack, onSave }: Props) {
  const { generateAI } = useProposals();
  const [form, setForm] = useState<Proposal>(proposal);
  const [scopeText, setScopeText] = useState((proposal.scope || []).join("\n"));
  const [extraNotes, setExtraNotes] = useState("");
  const [template, setTemplate] = useState<TemplateId>(
    ((proposal.content?.template as TemplateId) || DEFAULT_TEMPLATE),
  );
  const [intensity, setIntensity] = useState<IntensityId>(
    ((proposal.content?.intensity as IntensityId) || DEFAULT_INTENSITY),
  );
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  const patch = (p: Partial<Proposal>) => setForm((f) => ({ ...f, ...p }));

  const runAI = async () => {
    setGenerating(true);
    const scope = scopeText.split("\n").map((s) => s.trim()).filter(Boolean);
    const content = await generateAI({
      client_name: form.client_name,
      client_company: form.client_company || undefined,
      service_type: form.service_type,
      scope,
      pricing: form.pricing,
      language: form.language,
      extra_notes: extraNotes,
      template,
    });
    setGenerating(false);
    if (content) {
      patch({ content: { ...content, template, intensity }, scope });
      toast.success("Proposal drafted");
    }
  };

  const save = async () => {
    setSaving(true);
    const scope = scopeText.split("\n").map((s) => s.trim()).filter(Boolean);
    await onSave({
      client_name: form.client_name,
      client_company: form.client_company,
      client_email: form.client_email,
      service_type: form.service_type,
      scope,
      pricing: form.pricing,
      language: form.language,
      content: { ...(form.content || {}), template, intensity },
    });
    setSaving(false);
    toast.success("Saved");
  };

  const copyLink = () => {
    const url = `${window.location.origin}/proposal/sign/${form.share_token}`;
    navigator.clipboard.writeText(url);
    toast.success("Sign link copied to clipboard");
  };

  const exportPDF = () => {
    const el = document.getElementById("proposal-print-root");
    if (!el) return;
    const w = window.open("", "_blank", "width=900,height=1200");
    if (!w) { toast.error("Popup blocked — allow popups to export."); return; }
    w.document.write(`<!doctype html><html><head><title>${form.content?.title || form.client_name} — Proposal</title>
<script src="https://cdn.tailwindcss.com"></script>
<style>@media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
body{background:white;padding:24px;font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}</style>
</head><body>${el.outerHTML}<script>window.onload=()=>setTimeout(()=>window.print(),350)<\/script></body></html>`);
    w.document.close();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" onClick={copyLink}><Copy className="h-4 w-4 mr-1" /> Copy sign link</Button>
          <Button variant="outline" onClick={exportPDF}><Download className="h-4 w-4 mr-1" /> Export PDF</Button>
          <Button onClick={save} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />} Save
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <Card className="lg:col-span-2 p-4 space-y-3 h-fit">
          <div className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Client & Service</div>
          <div className="grid grid-cols-2 gap-2">
            <div className="col-span-2">
              <Label>Client name</Label>
              <Input value={form.client_name} onChange={(e) => patch({ client_name: e.target.value })} />
            </div>
            <div>
              <Label>Company</Label>
              <Input value={form.client_company ?? ""} onChange={(e) => patch({ client_company: e.target.value })} />
            </div>
            <div>
              <Label>Email</Label>
              <Input value={form.client_email ?? ""} onChange={(e) => patch({ client_email: e.target.value })} />
            </div>
            <div className="col-span-2">
              <Label>Service</Label>
              <Input value={form.service_type} onChange={(e) => patch({ service_type: e.target.value })} placeholder="e.g. Meta Ads Management" />
            </div>
          </div>

          <div>
            <Label>Scope (one per line)</Label>
            <Textarea rows={4} value={scopeText} onChange={(e) => setScopeText(e.target.value)}
              placeholder="Campaign setup & structure\nCreative direction\nWeekly reporting" />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label>Model</Label>
              <Select value={form.pricing?.model || "monthly"}
                onValueChange={(v) => patch({ pricing: { ...form.pricing, model: v as any } })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="one-time">One-time</SelectItem>
                  <SelectItem value="retainer">Retainer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Amount</Label>
              <Input type="number" value={form.pricing?.amount ?? ""}
                onChange={(e) => patch({ pricing: { ...form.pricing, amount: Number(e.target.value) } })} />
            </div>
            <div>
              <Label>Currency</Label>
              <Input value={form.pricing?.currency || "$"}
                onChange={(e) => patch({ pricing: { ...form.pricing, currency: e.target.value } })} />
            </div>
            <div className="col-span-3">
              <Label>Duration</Label>
              <Input value={form.pricing?.duration ?? ""}
                onChange={(e) => patch({ pricing: { ...form.pricing, duration: e.target.value } })}
                placeholder="e.g. 3 months" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label>Language</Label>
              <Select value={form.language} onValueChange={(v) => patch({ language: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="bn">Bengali</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Template</Label>
              <Select value={template} onValueChange={(v) => { const tv = v as TemplateId; setTemplate(tv); patch({ content: { ...(form.content || {}), template: tv, intensity } }); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TEMPLATE_LIST.map((t) => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="col-span-2 text-xs text-muted-foreground -mt-1">
              {TEMPLATE_LIST.find((t) => t.id === template)?.description}
            </p>
            <div className="col-span-2">
              <Label>Color intensity</Label>
              <Select value={intensity} onValueChange={(v) => { const iv = v as IntensityId; setIntensity(iv); patch({ content: { ...(form.content || {}), intensity: iv, template } }); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {INTENSITY_LIST.map((i) => (
                    <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                {INTENSITY_LIST.find((i) => i.id === intensity)?.description}
              </p>
            </div>
          </div>

          <div>
            <Label>Extra notes for AI (optional)</Label>
            <Textarea rows={3} value={extraNotes} onChange={(e) => setExtraNotes(e.target.value)}
              placeholder="Anything the AI should emphasize, guarantees, brand tone, past results..." />
          </div>

          <Button className="w-full" onClick={runAI} disabled={generating || !form.client_name || !form.service_type}>
            {generating ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {form.content?.executive_summary ? "Regenerate with AI" : "Generate with AI"}
          </Button>
        </Card>

        <div className="lg:col-span-3">
          <ProposalPreview proposal={form} />
        </div>
      </div>
    </div>
  );
}
