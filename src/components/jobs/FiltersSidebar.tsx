import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export interface Filters {
  minSalary: number;
  jobTypes: string[];
  experience: string[];
  datePosted: "any" | "24h" | "week" | "month";
  remoteOnly: boolean;
}

export const DEFAULT_FILTERS: Filters = {
  minSalary: 0,
  jobTypes: [],
  experience: [],
  datePosted: "any",
  remoteOnly: false,
};

const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Freelance", "Remote"];
const EXP = ["Entry", "Mid", "Senior"];

interface Props {
  filters: Filters;
  onChange: (f: Filters) => void;
}

export function FiltersSidebar({ filters, onChange }: Props) {
  const toggle = (key: "jobTypes" | "experience", value: string) => {
    const arr = filters[key];
    onChange({
      ...filters,
      [key]: arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value],
    });
  };

  return (
    <Card className="p-4 space-y-6 h-fit sticky top-4">
      <div>
        <Label className="text-xs font-semibold">Min salary (annual)</Label>
        <Slider
          className="mt-3"
          min={0}
          max={200000}
          step={5000}
          value={[filters.minSalary]}
          onValueChange={([v]) => onChange({ ...filters, minSalary: v })}
        />
        <p className="text-xs text-muted-foreground mt-2">
          ${filters.minSalary.toLocaleString()}+
        </p>
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-semibold">Job type</Label>
        {JOB_TYPES.map((t) => (
          <div key={t} className="flex items-center gap-2">
            <Checkbox
              id={`jt-${t}`}
              checked={filters.jobTypes.includes(t)}
              onCheckedChange={() => toggle("jobTypes", t)}
            />
            <label htmlFor={`jt-${t}`} className="text-sm">{t}</label>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-semibold">Experience</Label>
        {EXP.map((e) => (
          <div key={e} className="flex items-center gap-2">
            <Checkbox
              id={`ex-${e}`}
              checked={filters.experience.includes(e)}
              onCheckedChange={() => toggle("experience", e)}
            />
            <label htmlFor={`ex-${e}`} className="text-sm">{e}</label>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-semibold">Date posted</Label>
        <RadioGroup
          value={filters.datePosted}
          onValueChange={(v: Filters["datePosted"]) => onChange({ ...filters, datePosted: v })}
        >
          {[
            ["any", "Any time"],
            ["24h", "Last 24h"],
            ["week", "Past week"],
            ["month", "Past month"],
          ].map(([v, l]) => (
            <div key={v} className="flex items-center gap-2">
              <RadioGroupItem value={v} id={`d-${v}`} />
              <label htmlFor={`d-${v}`} className="text-sm">{l}</label>
            </div>
          ))}
        </RadioGroup>
      </div>

      <div className="flex items-center justify-between">
        <Label className="text-xs font-semibold">Remote only</Label>
        <Switch
          checked={filters.remoteOnly}
          onCheckedChange={(v) => onChange({ ...filters, remoteOnly: v })}
        />
      </div>
    </Card>
  );
}
