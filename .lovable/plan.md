## Ha, bujhechi 👍

Tumi chao ekta **Personal Progress Tracker** — jekhane tumi ekta boro goal set korba (monthly / 90-day / 6-month / yearly), AI tomake seta break down kore **daily action steps** dibe (koto mail, koto post, koto video, koto outreach), tumi protidin check korba ki korecho, ar system tomake dekhabe kotota improve korcho ebong goal achieve korte parba kina.

Ekta example: "Monthly 4-5 notun client" → AI daily plan: 10 cold emails, 2 LinkedIn posts, 1 short video, 5 DM outreach — daily tracker, weekly review, AI content calendar.

---

## Feature scope

**1. Goal Wizard**
- Goal type: New Clients / Revenue / Followers / Leads / Custom
- Target value + timeframe (Monthly / 90-day / 6-month / Yearly)
- Current baseline (existing clients, posts/week, avg hours free/day)
- Current workload input: "ki ki kaj already korcho + koto time lage" (chip-based list)
- Free time available per day (slider: 1–8 hrs)

**2. AI Plan Generator (Lovable AI – `openai/gpt-5.5`)**
- Input: goal + timeframe + baseline + free time + current tasks
- Output (structured JSON):
  - `dailyActions[]` — {task, count, estMinutes, category: outreach/content/branding/learning}
  - `weeklyMilestones[]`
  - `contentCalendar[]` — 30-day post/video ideas with topic + platform + hook
  - `feasibilityScore` (0–100) + reasoning ("tomar 2hr/day te 5 client/month realistic na, 3 realistic")

**3. Daily Tracker**
- Today's checklist auto-generated from `dailyActions`
- Check off each item → logs to `progress_logs`
- Streak counter, completion %, time spent
- End-of-day quick note

**4. Progress Dashboard**
- Goal progress bar (actual vs required pace)
- Streak, consistency %, weekly trend chart (Recharts)
- AI weekly review: "ei week e X% complete, Y te lag korcho, next week Z te focus koro"
- On-pace / behind / ahead badge

**5. AI Content Planner (bonus tab)**
- Generate monthly post/video plan from goal
- Editable, exportable, feeds into daily tasks

---

## Database (new tables)

```
personal_goals
  id, workspace_id, user_id, title, goal_type, target_value, current_value,
  timeframe (monthly|90day|6month|yearly), start_date, end_date,
  baseline jsonb, free_hours_per_day, current_tasks jsonb,
  ai_plan jsonb  -- {dailyActions, weeklyMilestones, feasibilityScore, reasoning}
  status, created_at

daily_action_items
  id, goal_id, user_id, workspace_id, date,
  task_title, category, target_count, completed_count, est_minutes,
  done bool, notes, created_at

content_calendar_items
  id, goal_id, user_id, workspace_id, scheduled_date,
  platform, content_type (post|video|email|dm), topic, hook, status
```

All tables: RLS via `is_workspace_member()`, plus grants for `authenticated` + `service_role`.

---

## Edge functions

- `generate-goal-plan` — takes goal input, calls Lovable AI, returns structured JSON plan + saves to `personal_goals.ai_plan`, seeds `daily_action_items` for today
- `generate-content-calendar` — generates 30-day content plan for a goal
- `weekly-review` — analyzes last 7 days of logs, returns AI feedback + adjustments

---

## Files

**New:**
- `src/pages/ProgressTracker.tsx` — main page with 3 tabs (Today / Goals / Content Plan)
- `src/components/tracker/GoalWizardModal.tsx` — multi-step goal setup
- `src/components/tracker/DailyChecklist.tsx`
- `src/components/tracker/GoalProgressCard.tsx`
- `src/components/tracker/AiFeasibilityCard.tsx`
- `src/components/tracker/ContentCalendarView.tsx`
- `src/components/tracker/WeeklyReviewCard.tsx`
- `src/hooks/usePersonalGoals.ts`
- `src/hooks/useDailyActions.ts`
- `supabase/functions/generate-goal-plan/index.ts`
- `supabase/functions/generate-content-calendar/index.ts`
- `supabase/functions/weekly-review/index.ts`

**Edit:**
- `src/App.tsx` — route `/progress`
- `src/components/AppSidebar.tsx` — new nav item "Progress Tracker" (Target icon)

---

## UI direction

Match existing dark theme (`#0d0f1a` bg, `#111327` cards, `#7c3aed` accent, `#e9d5ff` headings). Card-based, day/night compatible via existing tokens.

---

## Build order

1. Migration (3 tables + grants + RLS)
2. `generate-goal-plan` edge function + test
3. Goal wizard + hook
4. Daily checklist + tracker
5. Progress dashboard + weekly review
6. Content calendar tab
7. Sidebar + route

---

Approve korle build shuru kori. Kono adjustment lagbe? (e.g. shudhu monthly goal, ba content calendar bad, ba more platforms)