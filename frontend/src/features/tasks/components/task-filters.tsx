"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import type { TaskStatus } from "@/lib/types/api";
import type { TaskListState, TaskOrder, TaskSortBy } from "../search-params";
import { useDebouncedValue } from "../hooks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const statuses: Array<{ value: TaskStatus | undefined; label: string }> = [{ value: undefined, label: "All" }, { value: "TODO", label: "To Do" }, { value: "IN_PROGRESS", label: "In Progress" }, { value: "COMPLETED", label: "Completed" }];
const sortOptions: Array<{ value: string; label: string; sortBy: TaskSortBy; order: TaskOrder }> = [{ value: "newest", label: "Newest", sortBy: "createdAt", order: "desc" }, { value: "oldest", label: "Oldest", sortBy: "createdAt", order: "asc" }, { value: "dueSoon", label: "Due date (soonest)", sortBy: "dueDate", order: "asc" }, { value: "dueLatest", label: "Due date (latest)", sortBy: "dueDate", order: "desc" }, { value: "title", label: "Title A-Z", sortBy: "title", order: "asc" }];

export function TaskFilters({ state, onChange, isAdmin }: { state: TaskListState; onChange: (next: Partial<TaskListState>) => void; isAdmin: boolean }) {
  const [search, setSearch] = useState(state.search ?? "");
  const debouncedSearch = useDebouncedValue(search, 300);
  useEffect(() => { const timer = window.setTimeout(() => setSearch(state.search ?? ""), 0); return () => window.clearTimeout(timer); }, [state.search]);
  useEffect(() => { if (debouncedSearch !== (state.search ?? "")) onChange({ search: debouncedSearch || undefined, page: 1 }); }, [debouncedSearch, onChange, state.search]);
  const selectedSort = sortOptions.find((option) => option.sortBy === state.sortBy && option.order === state.order)?.value ?? "newest";
  return <div className="space-y-5 rounded-card border border-border bg-surface p-4 sm:p-5"><div className="space-y-2"><Label htmlFor="task-search">Search tasks</Label><div className="relative"><Input id="task-search" value={search} maxLength={100} onChange={(event) => setSearch(event.target.value)} placeholder="Search by title or description" className="pr-12" /><Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2" onClick={() => setSearch("")} disabled={!search} aria-label="Clear search"><X aria-hidden="true" className="size-4" /></Button></div></div><div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"><div className="space-y-2"><span className="text-sm font-medium">Status</span><div className="flex flex-wrap gap-2" role="group" aria-label="Filter by task status">{statuses.map(({ value, label }) => <button key={label} type="button" aria-pressed={state.status === value} onClick={() => onChange({ status: value, page: 1 })} className={`min-h-11 rounded-control border px-3 text-sm font-medium transition-colors motion-reduce:transition-none ${state.status === value ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface text-foreground hover:bg-surface-muted"}`}>{label}</button>)}</div></div>{isAdmin ? <div className="space-y-2"><span className="text-sm font-medium">Scope</span><div className="flex flex-wrap gap-2" role="group" aria-label="Filter by task scope">{[{ value: "mine", label: "My tasks" }, { value: "all", label: "All tasks" }].map(({ value, label }) => <button key={value} type="button" aria-pressed={state.scope === value} onClick={() => onChange({ scope: value as TaskListState["scope"], page: 1 })} className={`min-h-11 rounded-control border px-3 text-sm font-medium transition-colors motion-reduce:transition-none ${state.scope === value ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface text-foreground hover:bg-surface-muted"}`}>{label}</button>)}</div></div> : null}<div className="w-full space-y-2 lg:max-w-xs"><Label htmlFor="task-sort">Sort tasks</Label><Select value={selectedSort} onValueChange={(value) => { const option = sortOptions.find((item) => item.value === value); if (option) onChange({ sortBy: option.sortBy, order: option.order, page: 1 }); }}><SelectTrigger id="task-sort"><SelectValue /></SelectTrigger><SelectContent>{sortOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent></Select></div></div></div>;
}
