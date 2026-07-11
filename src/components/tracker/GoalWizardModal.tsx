import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { X, Plus } from "lucide-react";
import { toast } from "sonner";
import type { GoalInput } from "@/hooks/usePersonalGoals";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSave: (input: GoalInput) => Promise<any>;
}

export function GoalWizardModal({ open, onOpenChange, onSave }: Props) {
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState("");
  const [goalType, setGoalType] = useState("new_clients");
  const [targetValue, setTargetValue] = useState<number>(5);
  const [timeframe, setTimeframe] = useState<GoalInput["timeframe"]>("monthly");
  const [freeHours, setFreeHours] = useState<number>(2);
  const [baselineClients, setBaselineClients] = useState<number>(0);
  const [tasks, setTasks] = useState<{ title: string; minutes: number }[]>([]);
  const [newTask, setNewTask] = useState(""); const [newMinutes, setNewMinutes] = useState(30);
  const [saving, setSaving] = useState(false);

  const addTask = () => {
    if (!newTask.trim()) return;
    setTasks(prev => [...prev, { title: newTask.trim(), minutes: newMinutes }]);
    setNewTask(""); setNewMinutes(30);
  };

  const handleSave = async () => {
    if (!title.trim()) { toast.error("Goal title required"); return; }
    setSaving(true);
    const goal = await onSave({
      title: title.trim(), goal_type: goalType, target_value: targetValue, timeframe,
      baseline: { existing_clients: baselineClients },
      free_hours_per_day: freeHours, current_tasks: tasks,
    });
    setSaving(false);
    if (goal) { onOpenChange(false); reset(); }
  };

  const reset = () => {
    setStep(1); setTitle(""); setGoalType("new_clients"); setTargetValue(5);
    setTimeframe("monthly"); setFreeHours(2); setBaselineClients(0); setTasks([]);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {step === 1 ? "Set Your Goal" : step === 2 ? "Current Situation" : "Time & Tasks"}
          </DialogTitle>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">Goal Title</Label>
              <Input value={title} onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Get 5 new clients this month" className="mt-1" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground">Type</Label>
                <Select value={goalType} onValueChange={setGoalType}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new_clients">New Clients</SelectItem>
                    <SelectItem value="revenue">Revenue ($)</SelectItem>
                    <SelectItem value="followers">Followers</SelectItem>
                    <SelectItem value="leads">Leads</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Target</Label>
                <Input type="number" value={targetValue} onChange={e => setTargetValue(Number(e.target.value))} className="mt-1" />
              </div>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Timeframe</Label>
              <Select value={timeframe} onValueChange={v => setTimeframe(v as any)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly (30 days)</SelectItem>
                  <SelectItem value="90day">90 Days</SelectItem>
                  <SelectItem value="6month">6 Months</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">Current baseline (existing clients / followers / revenue)</Label>
              <Input type="number" value={baselineClients} onChange={e => setBaselineClients(Number(e.target.value))} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Free time available per day: <span className="text-foreground">{freeHours} hrs</span></Label>
              <Slider min={1} max={8} step={0.5} value={[freeHours]} onValueChange={v => setFreeHours(v[0])} className="mt-3" />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <Label className="text-xs text-muted-foreground">What are you already doing daily/weekly? (helps AI plan around it)</Label>
            <div className="flex gap-2">
              <Input value={newTask} onChange={e => setNewTask(e.target.value)} placeholder="e.g. Client meetings" />
              <Input type="number" value={newMinutes} onChange={e => setNewMinutes(Number(e.target.value))} className="w-24" />
              <Button size="icon" onClick={addTask} className="bg-primary text-primary-foreground hover:bg-primary/90"><Plus className="h-4 w-4" /></Button>
            </div>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {tasks.map((t, i) => (
                <div key={i} className="flex items-center justify-between bg-background border border-border rounded p-2 text-sm">
                  <span>{t.title} <span className="text-muted-foreground">— {t.minutes} min</span></span>
                  <button onClick={() => setTasks(prev => prev.filter((_, idx) => idx !== i))} className="text-muted-foreground hover:text-destructive">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {tasks.length === 0 && <p className="text-xs text-muted-foreground">No current tasks added. Skip if you're starting fresh.</p>}
            </div>
          </div>
        )}

        <DialogFooter className="gap-2">
          {step > 1 && <Button variant="ghost" onClick={() => setStep(step - 1)}>Back</Button>}
          {step < 3 && <Button onClick={() => setStep(step + 1)} className="bg-primary text-primary-foreground hover:bg-primary/90">Next</Button>}
          {step === 3 && (
            <Button onClick={handleSave} disabled={saving} className="bg-primary text-primary-foreground hover:bg-primary/90">
              {saving ? "Generating…" : "Generate AI Plan"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
