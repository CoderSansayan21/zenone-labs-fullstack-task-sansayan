"use client";

import { CheckSquare, LogOut, UserRound } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  if (!user) return null;
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-5 sm:px-8 lg:px-12">
          <div className="flex min-w-0 items-center gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-primary text-primary-foreground"><CheckSquare aria-hidden="true" className="size-5" /></span><span className="truncate text-base font-semibold">TaskFlow</span></div>
          <div className="flex shrink-0 items-center gap-1"><ThemeToggle /><DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" className="max-w-44 px-2 sm:px-3" aria-label="Open account menu"><UserRound aria-hidden="true" className="size-5" /><span className="hidden truncate sm:inline">{user.name}</span></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuLabel><span className="block truncate text-foreground">{user.name}</span><span className="mt-1 block truncate font-normal text-muted-foreground">{user.email}</span><Badge className="mt-2">{user.role}</Badge></DropdownMenuLabel>
              <DropdownMenuSeparator /><DropdownMenuItem onSelect={logout}><LogOut aria-hidden="true" className="size-4" />Log out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu></div>
        </div>
      </header>
      <main id="main-content" className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-10 lg:px-12">{children}</main>
    </div>
  );
}
