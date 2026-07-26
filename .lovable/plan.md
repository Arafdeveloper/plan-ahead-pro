## Team Management Module for AdliQ

Five pages under a collapsible "Team" sidebar group, all workspace-scoped and theme-aware (day/night via semantic tokens, not hardcoded `#0d0e14`).

### Routes
```text
/admin/team/members         → grid + profile drawer
/admin/team/members/:id     → member profile page
/admin/team/tasks           → Kanban / List / Calendar
/admin/team/time-tracking   → live timer + timesheet
/admin/team/performance     → leaderboard + charts
/admin/team/attendance      → today grid, calendar, leave
```
Sidebar: existing "Team" item becomes an expandable group (Members, Tasks, Time Tracking, Performance, Attendance), auto-open when on a `/admin/team/*` route.

### Database (7 tables)
One migration. **Deviation from your spec:** RLS stays **enabled** on every table, scoped with the existing `is_workspace_member(workspace_id)` function. Disabling RLS would expose every workspace's team, salaries-adjacent data, and leave requests to any logged-in user of the app.

| Table | Key fields |
|---|---|
| `team_members` | full_name, email, avatar_url, role, department, permissions[], assigned_clients[], is_active, status, invited_user_id |
| `team_tasks` | client_id, title, description, assignee_ids[], priority, type, status, due_date, checklist jsonb, attachments jsonb, completed_at |
| `task_comments` | task_id, member_id, comment |
| `task_activity` | task_id, member_id, action, from_value, to_value (powers the activity log) |
| `time_entries` | member_id, client_id, task_id, start_time, end_time, duration_minutes, is_billable, notes |
| `performance_metrics` | member_id, period_start/end, tasks_completed, tasks_on_time, avg_response_minutes, client_rating, hours_logged, performance_score |
| `attendance`, `leave_requests`, `holidays` | as specified, plus workspace scoping |

Each table gets GRANTs, `updated_at` triggers where mutable, and a trigger on `team_tasks` to stamp `completed_at` when status flips to Done.

### Logic layer (`src/lib/team-*.ts`)
- **Performance score** computed client-side from live data so it's never stale:
  `score = onTimeRate*40 + responseScore*20 + (clientRating/5)*25 + hoursConsistency*15`
  where `responseScore` maps avg first-comment latency to 0–1 (≤60min = 1, ≥480min = 0) and `hoursConsistency` = days with ≥1 logged entry / working days in period. `performance_metrics` rows are written as period snapshots for the trend charts.
- **Timer**: clock-in inserts a row with `end_time = null`; a `setInterval` ticks the UI from `start_time`; stop patches `end_time` + `duration_minutes`. An open entry is recovered on page load, so refreshing doesn't lose the session.
- **Permissions**: `usePermissions()` derives the caller's `team_members` row from their auth email. Media Buyer/Designer/Writer/Developer see only their own performance, timesheet, and attendance; Admin/Manager see everyone and get approve/reject on leave.

### Hooks
`useTeamMembers`, `useTeamTasks` (+ comments/activity), `useTimeTracking`, `useTeamPerformance`, `useAttendance`, `usePermissions` — all keyed on `workspaceId`.

### Components
- **Members**: stats row (Total / Active Now / On Leave Today / Avg Performance), search + role/status filters, 3-col card grid with initials-gradient avatar, online dot, circular performance ring, three-dot menu (Edit / Change Role / Deactivate), invite Sheet with role, department, permission checkboxes and multi-select client assignment.
- **Tasks**: `@dnd-kit` Kanban across Backlog → To Do → In Progress → Review → Done with drag-between-columns persistence; List and Calendar views; new-task Sheet with checklist builder; detail modal with sub-task progress, comments thread, activity log, and time logged for that task.
- **Time Tracking**: active timer card (task + client + note), today's summary (total/billable/non-billable + per-task list), filterable timesheet table, weekly bar chart + client pie chart (Recharts), >8h/day overtime alert, CSV export.
- **Performance**: overview cards, ranked leaderboard with medals for top 3, per-member detail with tasks-over-time line chart, on-time vs late bars, hours trend, and a 1–5 star rating control on completed tasks.
- **Attendance**: today's status grid, monthly calendar colored by status with per-day roster, leave request Sheet, admin approvals table with pending highlighted, leave balance card (20/year with per-type breakdown), editable holiday list.

### UI conventions
Semantic tokens throughout so light/dark both work, purple primary accent, skeleton loaders, empty states, `sonner` toasts on every mutation, responsive grids collapsing to single column on mobile.

### Build order
1. Migration (7 tables + grants + RLS + triggers)
2. Logic libs and hooks
3. Members page → Tasks → Time Tracking → Performance → Attendance
4. Routes + sidebar group
