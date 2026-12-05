import { describe, expect, it } from "vitest";
import { taskFormSchema } from "./schemas";

describe("task form schema", () => {
  it("rejects empty titles and oversized fields", () => { expect(taskFormSchema.safeParse({ title: " ", description: null, status: "TODO", dueDate: null }).success).toBe(false); expect(taskFormSchema.safeParse({ title: "a".repeat(121), description: null, status: "TODO", dueDate: null }).success).toBe(false); expect(taskFormSchema.safeParse({ title: "Task", description: "a".repeat(1001), status: "TODO", dueDate: null }).success).toBe(false); });
  it("accepts a complete task and nullable optional fields", () => { expect(taskFormSchema.safeParse({ title: "Task", description: null, status: "IN_PROGRESS", dueDate: "2026-12-31" }).success).toBe(true); });
});
