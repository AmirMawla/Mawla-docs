"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { FileText, Search, X } from "lucide-react";
import type { UserDTO } from "@/domain/types";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserSwitcher } from "@/features/dashboard/components/user-switcher";

interface AppNavbarProps {
  users: UserDTO[];
  currentUser: UserDTO | null;
  isLoadingUsers?: boolean;
  onUserSwitched: (user: UserDTO) => Promise<void> | void;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
}

export function AppNavbar({
  users,
  currentUser,
  isLoadingUsers = false,
  onUserSwitched,
  searchQuery = "",
  onSearchChange,
}: AppNavbarProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!onSearchChange) return;

    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (event.key === "/" && !isEditable) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onSearchChange]);

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 rounded-lg py-1 pr-2 transition-opacity duration-150 hover:opacity-85 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
            <FileText className="size-4" />
          </span>
          <span className="text-sm font-semibold tracking-tight text-foreground">
            Ajaia Docs
          </span>
        </Link>

        {onSearchChange && (
          <div className="relative hidden max-w-sm flex-1 sm:block">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search documents..."
              aria-label="Global document search"
              className="h-8 bg-muted/50 pr-14 pl-8 text-xs transition-colors duration-150 focus-visible:bg-background"
            />
            {searchQuery ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Clear global search"
                onClick={() => onSearchChange("")}
                className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3" />
              </Button>
            ) : (
              <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                /
              </kbd>
            )}
          </div>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <UserSwitcher
            users={users}
            currentUser={currentUser}
            isLoading={isLoadingUsers}
            onUserSwitched={onUserSwitched}
          />
        </div>
      </div>
    </header>
  );
}
