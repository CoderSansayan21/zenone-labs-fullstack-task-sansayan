import { z } from "zod";
import type { TaskStatus } from "@/lib/types/api";

const realDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a real date in YYYY-MM-DD format.").refine((value) => {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}, "Enter a real calendar date.");

export const taskFormSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(120, "Title must be 120 characters or fewer."),
  description: z.string().max(1000, "Description must be 1000 characters or fewer.").nullable(),
  status: z.enum(["TODO", "IN_PROGRESS", "COMPLETED"] satisfies [TaskStatus, ...TaskStatus[]]),
  dueDate: realDate.nullable(),
});

export type TaskFormValues = z.infer<typeof taskFormSchema>;
