import { Skeleton } from "@/components/ui/skeleton";

export function RouteSkeleton() {
  return <main className="flex min-h-dvh items-center justify-center bg-background px-5"><Skeleton className="h-24 w-full max-w-sm" /></main>;
}
