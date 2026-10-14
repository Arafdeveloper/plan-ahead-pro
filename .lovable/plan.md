# Tasks page upgrade (Adliq)

All changes stay inside the existing Tasks page (tab state, no new URL), keep purple accent + Day/Night mode.

## Features
1. **Today view** – sidebar item "Today" at top: one list with today's + overdue tasks from all clients, personal tasks, and today's routine items. Opens by default each morning.
2. **Personal tasks** – "PERSONAL" section under clients: My Tasks (pending count). Fields: title, priority, due date, category (Learning, Content, Outreach, Admin, Health, Other), notes. Header card with Overdue / Today / Done; sections Overdue, Today, Upcoming, Done.
3. **Recurring tasks** – Repeat option: none / daily / weekly / monthly. Completing a recurring task automatically creates the next one with the next due date. Works for client and personal tasks.
4. **Subtask checklist** – inside the expanded card: add/tick/delete steps; collapsed card shows "2/5".
5. **Expandable task card** – click card to expand (200ms): editable notes (save on blur, clickable links), subtasks, time log, created date, Edit/Delete. Note icon when notes exist.
6. **Time tracking per client** – start/stop timer or manual minutes on each task; client header shows hours this month and effective hourly rate (monthly earning / hours).
7. **Overdue alert** – on first open each day a summary card/toast: "X overdue, Y due today", with jump to Today view. (In-app only; no email/push.)
8. **Task templates** – "Apply template" button on client header; default "New client onboarding" template (Ad account access, Pixel setup, Business Manager, First campaign). Templates editable/addable.
9. **Quick improvements** – quick-add input (Enter), client search in sidebar, pending-only badges, due date shortcuts (Today / Tomorrow / Next week), press N for new task, drag to reorder within a section.

## Technical details
- New tables (workspace-scoped RLS via `is_workspace_member`, personal tasks also `user_id = auth.uid()`), with GRANTs:
  - `personal_tasks` (title, category, priority, status, due_date, notes, position, recurrence, completed_at)
  - `task_subtasks` (parent_type client|personal, parent_id, title, done, position)
  - `task_templates` (workspace_id, name, items jsonb)
- `tasks`: add `recurrence` text default 'none', `position` int, `time_spent_minutes` int.
- Recurrence handled in the hook on completion (insert next occurrence); time stored on task; client hours aggregated client-side and compared with `clients.monthly earning`.
- New components: `TodayView`, `PersonalTasksView`, `ExpandableTaskCard`, `SubtaskList`, `QuickAddTask`, `TemplatePicker`, `OverdueSummary`; hooks `usePersonalTasks`, `useSubtasks`, `useTaskTemplates`.
- Existing `useTasksData` extended, not replaced.

## Phases
1. Migration + hooks  2. Expandable card, subtasks, quick add, recurrence  3. Personal + Today view + overdue summary  4. Time tracking + templates + shortcuts.
