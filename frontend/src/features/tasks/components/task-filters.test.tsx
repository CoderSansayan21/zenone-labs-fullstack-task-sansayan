import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi, afterEach } from "vitest";
import { render } from "@/test/test-utils";
import { TaskFilters } from "./task-filters";

const state = { status: undefined, search: undefined, page: 1, sortBy: "createdAt" as const, order: "desc" as const, scope: "mine" as const, view: "list" as const };
describe("TaskFilters", () => {
  afterEach(() => vi.useRealTimers());
  it("debounces search and exposes pressed status buttons", () => { vi.useFakeTimers(); const onChange = vi.fn(); render(<TaskFilters state={state} isAdmin={false} onChange={onChange} />); act(() => { vi.advanceTimersByTime(1); }); expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true"); fireEvent.change(screen.getByLabelText("Search tasks"), { target: { value: "design" } }); act(() => { vi.advanceTimersByTime(299); }); expect(onChange).not.toHaveBeenCalled(); act(() => { vi.advanceTimersByTime(1); }); expect(onChange).toHaveBeenCalledWith({ search: "design", page: 1 }); });
  it("renders scope controls only for administrators", () => { const onChange = vi.fn(); render(<TaskFilters state={state} isAdmin={false} onChange={onChange} />); expect(screen.queryByRole("button", { name: "All tasks" })).not.toBeInTheDocument(); render(<TaskFilters state={{ ...state, scope: "all" }} isAdmin onChange={onChange} />); expect(screen.getByRole("button", { name: "All tasks" })).toHaveAttribute("aria-pressed", "true"); });
});
