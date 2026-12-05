import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { render } from "@/test/test-utils";
import type { Task } from "@/lib/types/api";
import { TaskCard } from "./task-card";

const task: Task = { id: "1", title: "Review brief", description: "Details", status: "TODO", dueDate: "2020-01-01", createdAt: "", updatedAt: "" };

describe("TaskCard", () => {
  it("shows overdue only for unfinished overdue tasks", () => { render(<TaskCard task={task} pending={false} onEdit={vi.fn()} onDelete={vi.fn()} onStatusChange={vi.fn()} />); expect(screen.getByText("Overdue")).toBeInTheDocument(); render(<TaskCard task={{ ...task, status: "COMPLETED" }} pending={false} onEdit={vi.fn()} onDelete={vi.fn()} onStatusChange={vi.fn()} />); expect(screen.getAllByText("Overdue")).toHaveLength(1); });
  it("shows owner information only when provided", () => { render(<TaskCard task={{ ...task, dueDate: null, owner: { id: "u", name: "Demo User", email: "demo@example.com" } }} pending={false} onEdit={vi.fn()} onDelete={vi.fn()} onStatusChange={vi.fn()} />); expect(screen.getByLabelText("Owner: Demo User, demo@example.com")).toBeInTheDocument(); });
  it("calls the status handler from its accessible select", async () => { const onStatusChange = vi.fn(); render(<TaskCard task={{ ...task, dueDate: null }} pending={false} onEdit={vi.fn()} onDelete={vi.fn()} onStatusChange={onStatusChange} />); fireEvent.keyDown(screen.getByRole("combobox", { name: "Change status for Review brief" }), { key: "ArrowDown" }); fireEvent.click(screen.getByText("Completed")); expect(onStatusChange).toHaveBeenCalledWith("COMPLETED"); });
});
