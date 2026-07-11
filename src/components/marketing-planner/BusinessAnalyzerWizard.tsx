import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { X } from "lucide-react";
import type { BusinessData } from "@/hooks/useMarketingPlan";

const BUSINESS_TYPES = ["E-commerce","SaaS","Local Service","Agency","Coaching/Course","Restaurant","Real Estate","Healthcare","Fashion","Other"];
const REVENUE = ["Under $1K","$1K-$5K","$5K-$20K","$20K+","Not started"];
const STAGES = ["Just started","Growing","Scaling","Established"];
const LOCATIONS = ["Bangladesh","India","USA","UK","UAE","Global","Custom"];
const INCOME = ["Low","Middle","High"];
const PLATFORMS = ["Facebook","Instagram","YouTube","LinkedIn","TikTok","Google","Email"];
const PRICE_POINTS = ["Under $10","$10-$50","$50-$200","$200-$1000","$1000+"];
const DECISION_TIME = ["Impulse","Days","Weeks","Months"];
const CHALLENGES = ["Getting traffic","Converting visitors","Retaining customers","Scaling","Brand awareness"];
const GOALS = ["Generate leads","Drive sales","Build brand","Get app installs","Drive website traffic"];
const TIMELINES = ["1 month","3 months","6 months","1 year"];

interface Props {
  initial: BusinessData;
  onSubmit: (data: BusinessData) => void;
  submitting: boolean;
}

export function BusinessAnalyzerWizard({ initial, onSubmit, submitting }: Props) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<BusinessData>({
    ageRange: [18, 65], gender: "All", platforms: [], interests: [],
    hasRunAds: "No", workingChannels: [],
    ...initial,
  });
  const [newInterest, setNewInterest] = useState("");

  const set = (k: string, v: any) => setData(d => ({ ...d, [k]: v }));
  const toggle = (k: string, v: string) => setData(d => {
    const arr = new Set<string>(d[k] || []);
    arr.has(v) ? arr.delete(v) : arr.add(v);
    return { ...d, [k]: Array.from(arr) };
  });

  return (
    <Card className="p-6 bg-card border-border">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-muted-foreground">Step {step} of 4</span>
          <span className="text-sm text-primary font-medium">
            {["Business Info","Target Audience","Product/Service","Goals"][step-1]}
          </span>
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-primary transition-all" style={{ width: `${(step/4)*100}%` }} />
        </div>
      </div>

      {step === 1 && (
        <div className="grid gap-4">
          <Field label="Business Name">
            <Input value={data.businessName || ""} onChange={e => set("businessName", e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Business Type">
              <SelectField value={data.businessType} onChange={v => set("businessType", v)} options={BUSINESS_TYPES} />
            </Field>
            <Field label="Industry/Niche">
              <Input value={data.industry || ""} onChange={e => set("industry", e.target.value)} />
            </Field>
          </div>
          <Field label="Website URL (optional)">
            <Input value={data.website || ""} onChange={e => set("website", e.target.value)} placeholder="https://" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Monthly Revenue">
              <SelectField value={data.revenue} onChange={v => set("revenue", v)} options={REVENUE} />
            </Field>
            <Field label="Business Stage">
              <SelectField value={data.stage} onChange={v => set("stage", v)} options={STAGES} />
            </Field>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="grid gap-4">
          <Field label={`Age Range: ${data.ageRange?.[0]} – ${data.ageRange?.[1]}`}>
            <Slider min={18} max={65} step={1} value={data.ageRange} onValueChange={v => set("ageRange", v)} className="mt-3" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Gender">
              <SelectField value={data.gender} onChange={v => set("gender", v)} options={["All","Male","Female"]} />
            </Field>
            <Field label="Location">
              <SelectField value={data.location} onChange={v => set("location", v)} options={LOCATIONS} />
            </Field>
          </div>
          <Field label="Income Level">
            <SelectField value={data.income} onChange={v => set("income", v)} options={INCOME} />
          </Field>
          <Field label="Interests (press Enter to add)">
            <div className="flex gap-2">
              <Input value={newInterest} onChange={e => setNewInterest(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && newInterest.trim()) { set("interests", [...(data.interests||[]), newInterest.trim()]); setNewInterest(""); e.preventDefault(); } }} />
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {(data.interests || []).map((i: string, idx: number) => (
                <Badge key={idx} variant="secondary" className="gap-1">
                  {i}
                  <button onClick={() => set("interests", data.interests.filter((_: any, k: number) => k !== idx))}><X className="h-3 w-3" /></button>
                </Badge>
              ))}
            </div>
          </Field>
          <Field label="Pain Points">
            <Textarea value={data.painPoints || ""} onChange={e => set("painPoints", e.target.value)} rows={3} />
          </Field>
          <Field label="Where do they spend time online?">
            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map(p => (
                <Badge key={p} onClick={() => toggle("platforms", p)}
                  variant={data.platforms?.includes(p) ? "default" : "outline"}
                  className="cursor-pointer">{p}</Badge>
              ))}
            </div>
          </Field>
        </div>
      )}

      {step === 3 && (
        <div className="grid gap-4">
          <Field label="Product/Service Name">
            <Input value={data.productName || ""} onChange={e => set("productName", e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Price Point">
              <SelectField value={data.pricePoint} onChange={v => set("pricePoint", v)} options={PRICE_POINTS} />
            </Field>
            <Field label="Purchase Decision Time">
              <SelectField value={data.decisionTime} onChange={v => set("decisionTime", v)} options={DECISION_TIME} />
            </Field>
          </div>
          <Field label="Unique Selling Point">
            <Textarea value={data.usp || ""} onChange={e => set("usp", e.target.value)} rows={3} />
          </Field>
          <Field label="Current Biggest Challenge">
            <SelectField value={data.challenge} onChange={v => set("challenge", v)} options={CHALLENGES} />
          </Field>
          <Field label="Have you run ads before?">
            <SelectField value={data.hasRunAds} onChange={v => set("hasRunAds", v)} options={["Yes","No"]} />
          </Field>
          {data.hasRunAds === "Yes" && (
            <Field label="Which channels worked?">
              <div className="flex flex-wrap gap-2">
                {PLATFORMS.map(p => (
                  <Badge key={p} onClick={() => toggle("workingChannels", p)}
                    variant={data.workingChannels?.includes(p) ? "default" : "outline"}
                    className="cursor-pointer">{p}</Badge>
                ))}
              </div>
            </Field>
          )}
        </div>
      )}

      {step === 4 && (
        <div className="grid gap-4">
          <Field label="Primary Goal">
            <SelectField value={data.primaryGoal} onChange={v => set("primaryGoal", v)} options={GOALS} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Monthly Target (revenue or leads)">
              <Input type="number" value={data.monthlyTarget || ""} onChange={e => set("monthlyTarget", Number(e.target.value))} />
            </Field>
            <Field label="Timeline">
              <SelectField value={data.timeline} onChange={v => set("timeline", v)} options={TIMELINES} />
            </Field>
          </div>
          <Field label="Total Monthly Marketing Budget ($)">
            <Input type="number" value={data.monthlyBudget || ""} onChange={e => set("monthlyBudget", Number(e.target.value))} />
          </Field>
        </div>
      )}

      <div className="flex justify-between mt-6">
        <Button variant="outline" disabled={step === 1} onClick={() => setStep(s => s - 1)}>Back</Button>
        {step < 4 ? (
          <Button onClick={() => setStep(s => s + 1)} className="bg-primary text-primary-foreground hover:bg-primary/90">Next</Button>
        ) : (
          <Button onClick={() => onSubmit(data)} disabled={submitting} className="bg-primary text-primary-foreground hover:bg-primary/90">
            {submitting ? "🤖 Analyzing your business..." : "Analyze My Business"}
          </Button>
        )}
      </div>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function SelectField({ value, onChange, options }: { value?: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
      <SelectContent>{options.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
    </Select>
  );
}
