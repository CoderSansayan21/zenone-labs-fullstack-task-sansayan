import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@/test/test-utils";
import type { TaskListResponse } from "@/lib/types/api";
import { TaskBoard } from "./task-board";

const move = vi.fn();
const task = { id: "1", title: "Review brief", description: "Details", status: "TODO" as const, dueDate: null, createdAt: "", updatedAt: "" };
const response = (data: TaskListResponse["data"], total = data.length): TaskListResponse => ({ data, meta: { total, page: 1, limit: 50, totalPages: total ? 1 : 0 } });

vi.mock("../hooks", async () => { const actual = await vi.importActual<typeof import("../hooks")>("../hooks"); return { ...actual, useBoardTasks: vi.fn(), useMoveBoardTask: vi.fn() }; });
import { useBoardTasks, useMoveBoardTask } from "../hooks";

describe("TaskBoard", () => {
  beforeEach(() => { vi.clearAllMocks(); vi.mocked(useMoveBoardTask).mockReturnValue({ mutate: move, isPending: false, variables: undefined } as never); vi.mocked(useBoardTasks).mockReturnValue([{ data: response([task]), isPending: false, isError: false, refetch: vi.fn() }, { data: response([]), isPending: false, isError: false, refetch: vi.fn() }, { data: response([]), isPending: false, isError: false, refetch: vi.fn() }] as never); });
  it("renders all columns and their counts", () => { render(<TaskBoard shared={{ search: undefined, sortBy: "createdAt", order: "desc", scope: "mine" }} onCreate={vi.fn()} onEdit={vi.fn()} onDelete={vi.fn()} />); expect(screen.getByRole("heading", { name: /To Do/ })).toHaveTextContent("(1)"); expect(screen.getByRole("heading", { name: /In Progress/ })).toHaveTextContent("(0)"); expect(screen.getAllByText("No tasks here")).toHaveLength(2); });
  it("opens the create callback with the selected column status", () => { const onCreate = vi.fn(); render(<TaskBoard shared={{ search: undefined, sortBy: "createdAt", order: "desc", scope: "mine" }} onCreate={onCreate} onEdit={vi.fn()} onDelete={vi.fn()} />); fireEvent.click(screen.getByRole("button", { name: "Add task to Completed" })); expect(onCreate).toHaveBeenCalledWith("COMPLETED"); });
  it("uses the accessible status select as a move alternative", () => { render(<TaskBoard shared={{ search: undefined, sortBy: "createdAt", order: "desc", scope: "mine" }} onCreate={vi.fn()} onEdit={vi.fn()} onDelete={vi.fn()} />); fireEvent.keyDown(screen.getByRole("combobox", { name: "Move Review brief to" }), { key: "ArrowDown" }); fireEvent.click(screen.getByRole("option", { name: "Completed" })); expect(move).toHaveBeenCalledWith({ id: "1", fromStatus: "TODO", status: "COMPLETED" }); });
});
