import { describe, expect, it } from "vitest";
import { clientMonthTime, nextTaskDueDate, taskSection } from "./task-utils";

describe("task rules", () => {
  it("includes overdue and today's pending work in Today", () => {
    expect(taskSection({ status: "pending", due_date: "2026-10-18" }, "2026-10-19")).toBe("overdue");
    expect(taskSection({ status: "pending", due_date: "2026-10-19" }, "2026-10-19")).toBe("today");
    expect(taskSection({ status: "done", due_date: "2026-10-19" }, "2026-10-19")).toBe("done");
    expect(taskSection({ status: "pending", due_date: null }, "2026-10-19")).toBe("upcoming");
  });
  it("daily repeats advance one day", () => expect(nextTaskDueDate("2026-10-19", "daily")).toBe("2026-10-20"));
  it("weekly repeats advance seven days", () => expect(nextTaskDueDate("2026-10-19", "weekly")).toBe("2026-10-26"));
  it("monthly repeats preserve the day or clamp to the last day", () => {
    expect(nextTaskDueDate("2026-10-19", "monthly")).toBe("2026-11-19");
    expect(nextTaskDueDate("2026-01-31", "monthly")).toBe("2026-02-28");
  });
  it("compares this month's client hours with monthly earning", () => {
    const entries = [
      { client_id: "a", start_time: "2026-10-10T12:00:00", duration_minutes: 120 },
      { client_id: "a", start_time: "2026-09-10T12:00:00", duration_minutes: 500 },
      { client_id: "b", start_time: "2026-10-10T12:00:00", duration_minutes: 200 },
    ];
    expect(clientMonthTime(entries, "a", 600, new Date(2026, 9, 19))).toEqual({ minutes: 120, hourlyRate: 300 });
    expect(clientMonthTime([], "a", 600).hourlyRate).toBeNull();
  });
});