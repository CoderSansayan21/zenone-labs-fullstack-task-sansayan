import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { Task } from "@/lib/types/api";
import { render } from "@/test/test-utils";
import { createTask, updateTask } from "../api";
import { TaskFormDialog } from "./task-form-dialog";

vi.mock("../api", () => ({ createTask: vi.fn(), updateTask: vi.fn(), deleteTask: vi.fn(), listTasks: vi.fn() }));
const task: Task = { id: "1", title: "Original", description: "Existing", status: "TODO", dueDate: "2026-12-31", createdAt: "", updatedAt: "" };

describe("TaskFormDialog", () => {
  beforeEach(() => { vi.clearAllMocks(); vi.mocked(createTask).mockResolvedValue(task); vi.mocked(updateTask).mockResolvedValue(task); });
  it("shows validation errors for an empty create", async () => { render(<TaskFormDialog open onOpenChange={vi.fn()} task={null} />); await screen.findByLabelText("Title"); fireEvent.click(screen.getByRole("button", { name: "Create task" })); expect(await screen.findByText("Title is required.")).toBeInTheDocument(); });
  it("omits empty optional fields on create", async () => { const onOpenChange = vi.fn(); render(<TaskFormDialog open onOpenChange={onOpenChange} task={null} />); const title = await screen.findByLabelText("Title"); await new Promise((resolve) => window.setTimeout(resolve, 5)); fireEvent.change(title, { target: { value: "New task" } }); fireEvent.click(screen.getByRole("button", { name: "Create task" })); await waitFor(() => expect(createTask).toHaveBeenCalledWith({ title: "New task" })); });
  it("sends only changed fields on edit and displays server errors", async () => { render(<TaskFormDialog open onOpenChange={vi.fn()} task={task} />); const title = await screen.findByLabelText("Title"); await waitFor(() => expect(title).toHaveValue("Original")); fireEvent.change(title, { target: { value: "Changed" } }); fireEvent.click(screen.getByRole("button", { name: "Save changes" })); await waitFor(() => expect(updateTask).toHaveBeenCalledWith("1", { title: "Changed" })); vi.mocked(updateTask).mockRejectedValueOnce(new ApiError(400, ["Title is invalid"])); fireEvent.change(title, { target: { value: "Again" } }); fireEvent.click(screen.getByRole("button", { name: "Save changes" })); expect(await screen.findByText("Title is invalid")).toBeInTheDocument(); });
  it("closes without a request when an edit has no changes", async () => { const onOpenChange = vi.fn(); render(<TaskFormDialog open onOpenChange={onOpenChange} task={task} />); const title = await screen.findByLabelText("Title"); await waitFor(() => expect(title).toHaveValue("Original")); fireEvent.click(screen.getByRole("button", { name: "Save changes" })); await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false)); expect(updateTask).not.toHaveBeenCalled(); });
});
