import { describe, expect, it } from "vitest";
import { formatDueDate, isOverdue } from "./date";

describe("task dates", () => {
  it("keeps date-only values on the same calendar day", () => { expect(formatDueDate("2026-12-31")).toContain("31"); });
  it("detects past unfinished tasks", () => { expect(isOverdue("2020-01-01", "TODO")).toBe(true); });
  it("does not mark today, future, completed, or empty dates overdue", () => { const today = new Date(); const value = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-"); expect(isOverdue(value, "TODO")).toBe(false); expect(isOverdue("2999-01-01", "IN_PROGRESS")).toBe(false); expect(isOverdue("2020-01-01", "COMPLETED")).toBe(false); expect(isOverdue(null, "TODO")).toBe(false); });
});
