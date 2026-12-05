import { Skeleton } from "@/components/ui/skeleton";

export function TaskListSkeleton() { return <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 9 }, (_, index) => <div key={index} className="min-h-56 rounded-card border border-border bg-surface p-5"><Skeleton className="h-7 w-28" /><Skeleton className="mt-4 h-6 w-4/5" /><Skeleton className="mt-4 h-16 w-full" /><Skeleton className="mt-6 h-10 w-32" /></div>)}</div>; }
