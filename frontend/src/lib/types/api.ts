export type Role = "USER" | "ADMIN";

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
};

export type AuthResponse = {
  accessToken: string;
  user: User;
};

export type ApiErrorBody = {
  statusCode: number;
  message: string | string[];
  error: string;
  path: string;
  timestamp: string;
};

export type TaskStatus = "TODO" | "IN_PROGRESS" | "COMPLETED";

export type Task = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  owner?: { id: string; name: string; email: string };
};

export type ListTasksParams = {
  status?: TaskStatus;
  search?: string;
  page: number;
  limit: number;
  sortBy: "createdAt" | "dueDate" | "title";
  order: "asc" | "desc";
  scope: "mine" | "all";
};

export type TaskListResponse = {
  data: Task[];
  meta: { total: number; page: number; limit: number; totalPages: number };
};
