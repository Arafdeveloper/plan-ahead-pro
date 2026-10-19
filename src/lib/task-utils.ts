import { addDays, addMonths, format, parseISO } from "date-fns";

export const localTaskDate = (date = new Date()) => format(date, "yyyy-MM-dd");
export type TaskSection = "overdue" | "today" | "upcoming" | "done";
export function taskSection(task: { status: string; due_date: string | null }, today = localTaskDate()): TaskSection {
  if (task.status === "done") return "done";
  if (!task.due_date || task.due_date > today) return "upcoming";
  return task.due_date < today ? "overdue" : "today";
}
export function nextTaskDueDate(due: string | null, recurrence: string, now = new Date()) {
  const base = due ? parseISO(due) : now;
  return localTaskDate(recurrence === "monthly" ? addMonths(base, 1) : addDays(base, recurrence === "weekly" ? 7 : recurrence === "daily" ? 1 : 0));
}
export function clientMonthTime(entries: { client_id: string | null; start_time: string; duration_minutes: number | null }[], clientId: string, earning: number, now = new Date()) {
  const minutes = entries.filter(e => {
    const date = new Date(e.start_time);
    return e.client_id === clientId && date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  }).reduce((sum, e) => sum + (e.duration_minutes ?? 0), 0);
  return { minutes, hourlyRate: minutes > 0 ? earning / (minutes / 60) : null };
}