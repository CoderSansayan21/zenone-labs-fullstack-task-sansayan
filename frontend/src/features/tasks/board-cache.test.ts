import { describe, expect, it } from "vitest";
import type { TaskListResponse } from "@/lib/types/api";
import { moveTaskBetweenColumns } from "./board-cache";

const response = (status: "TODO" | "IN_PROGRESS" | "COMPLETED", ids: string[], total = ids.length): TaskListResponse => ({ data: ids.map((id) => ({ id, title: id, description: null, status, dueDate: null, createdAt: "", updatedAt: "" })), meta: { total, page: 1, limit: 50, totalPages: total ? 1 : 0 } });

describe("moveTaskBetweenColumns", () => {
  it("moves a task and updates both totals", () => {
    const result = moveTaskBetweenColumns({ TODO: response("TODO", ["a", "b"]), IN_PROGRESS: response("IN_PROGRESS", ["c"]) }, "a", "TODO", "IN_PROGRESS");
    expect(result.TODO?.data.map((task) => task.id)).toEqual(["b"]);
    expect(result.IN_PROGRESS?.data[0]).toMatchObject({ id: "a", status: "IN_PROGRESS" });
    expect(result.TODO?.meta.total).toBe(1);
    expect(result.IN_PROGRESS?.meta.total).toBe(2);
  });

  it("leaves caches unchanged for a missing task or same-column move", () => {
    const caches = { TODO: response("TODO", ["a"]), IN_PROGRESS: response("IN_PROGRESS", []) };
    expect(moveTaskBetweenColumns(caches, "missing", "TODO", "IN_PROGRESS")).toBe(caches);
    expect(moveTaskBetweenColumns(caches, "a", "TODO", "TODO")).toBe(caches);
  });
});
