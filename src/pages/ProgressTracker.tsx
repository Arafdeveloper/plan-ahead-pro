import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Plus, Target as TargetIcon } from "lucide-react";
import { usePersonalGoals } from "@/hooks/usePersonalGoals";
import { GoalWizardModal } from "@/components/tracker/GoalWizardModal";
import { GoalProgressCard } from "@/components/tracker/GoalProgressCard";
import { DailyChecklist } from "@/components/tracker/DailyChecklist";
import { AiFeasibilityCard } from "@/components/tracker/AiFeasibilityCard";
import { ContentCalendarView } from "@/components/tracker/ContentCalendarView";
import { WeeklyReviewCard } from "@/components/tracker/WeeklyReviewCard";

export default function ProgressTracker() {
  const { goals, loading, createGoalWithPlan, deleteGoal } = usePersonalGoals();
  const [wizardOpen, setWizardOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeId && goals.length > 0) setActiveId(goals[0].id);
  }, [goals, activeId]);

  const active = goals.find(g => g.id === activeId) ?? null;

  return (
    <div className="min-h-screen bg-background text-foreground p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <TargetIcon className="h-6 w-6 text-primary" /> Personal Progress Tracker
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Set a goal, get an AI-generated daily action plan, and track your progress.
            </p>
          </div>
          <Button onClick={() => setWizardOpen(true)} className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-md">
            <Plus className="h-4 w-4 mr-1" /> New Goal
          </Button>
        </div>

        {loading && <p className="text-muted-foreground">Loading…</p>}

        {!loading && goals.length === 0 && (
          <div className="border border-dashed border-border rounded-xl p-12 text-center bg-card/50">
            <TargetIcon className="h-12 w-12 text-primary/50 mx-auto mb-3" />
            <h3 className="text-lg font-medium text-foreground">No goals yet</h3>
            <p className="text-sm text-muted-foreground mt-1 mb-4">
              Create your first goal — e.g. "5 new clients this month" — and let AI break it into daily actions.
            </p>
            <Button onClick={() => setWizardOpen(true)} className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Plus className="h-4 w-4 mr-1" /> Create your first goal
            </Button>
          </div>
        )}

        {goals.length > 0 && (
          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-12 md:col-span-3 space-y-3">
              <div className="text-xs uppercase text-muted-foreground mb-2">Your Goals</div>
              {goals.map(g => (
                <GoalProgressCard key={g.id} goal={g} active={g.id === activeId}
                  onClick={() => setActiveId(g.id)}
                  onDelete={() => { deleteGoal(g.id); if (g.id === activeId) setActiveId(null); }} />
              ))}
            </div>

            <div className="col-span-12 md:col-span-9">
              {active && (
                <Tabs defaultValue="today">
                  <TabsList className="bg-card border border-border">
                    <TabsTrigger value="today">Today</TabsTrigger>
                    <TabsTrigger value="plan">AI Plan</TabsTrigger>
                    <TabsTrigger value="content">Content Calendar</TabsTrigger>
                    <TabsTrigger value="review">Weekly Review</TabsTrigger>
                  </TabsList>

                  <TabsContent value="today" className="mt-4 space-y-4">
                    <DailyChecklist goal={active} />
                  </TabsContent>

                  <TabsContent value="plan" className="mt-4 space-y-4">
                    {active.ai_plan
                      ? <AiFeasibilityCard plan={active.ai_plan} />
                      : <p className="text-sm text-muted-foreground">No AI plan yet.</p>}
                  </TabsContent>

                  <TabsContent value="content" className="mt-4">
                    <ContentCalendarView goal={active} />
                  </TabsContent>

                  <TabsContent value="review" className="mt-4">
                    <WeeklyReviewCard goal={active} />
                  </TabsContent>
                </Tabs>
              )}
            </div>
          </div>
        )}
      </div>

      <GoalWizardModal open={wizardOpen} onOpenChange={setWizardOpen} onSave={createGoalWithPlan} />
    </div>
  );
}
