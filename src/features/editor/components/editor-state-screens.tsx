"use client";

import Link from "next/link";
import { AlertCircle, ArrowLeft, FileX2, Lock } from "lucide-react";
import type { UserDTO } from "@/domain/types";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { UserSwitcher } from "@/features/dashboard";

export function EditorLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-muted/30 dark:bg-background">
      <div className="h-14 border-b border-border/80 bg-background/90 px-4 sm:px-6">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-8 animate-pulse rounded-md bg-muted" />
            <div className="space-y-1.5">
              <div className="h-4 w-44 animate-pulse rounded bg-muted" />
              <div className="h-3 w-24 animate-pulse rounded bg-muted/70" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-20 animate-pulse rounded-md bg-muted" />
            <div className="h-8 w-32 animate-pulse rounded-md bg-muted" />
          </div>
        </div>
      </div>

      <div className="px-4 py-8 sm:px-6 sm:py-10">
        <div className="mx-auto min-h-[60vh] max-w-[760px] space-y-4 rounded-xl border border-border/80 bg-card px-6 py-10 sm:px-10">
          <div className="h-8 w-2/3 animate-pulse rounded bg-muted" />
          <div className="h-4 w-full animate-pulse rounded bg-muted/70" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-muted/70" />
          <div className="h-4 w-4/6 animate-pulse rounded bg-muted/70" />
        </div>
      </div>
    </div>
  );
}

interface EditorErrorScreenProps {
  variant: "not-found" | "forbidden" | "error";
  message?: string | null;
  users: UserDTO[];
  currentUser: UserDTO | null;
  isLoadingUsers: boolean;
  onUserSwitched: (user: UserDTO) => Promise<void>;
  onRetry?: () => void;
}

export function EditorErrorScreen({
  variant,
  message,
  users,
  currentUser,
  isLoadingUsers,
  onUserSwitched,
  onRetry,
}: EditorErrorScreenProps) {
  const config =
    variant === "not-found"
      ? {
          icon: FileX2,
          title: "Document not found",
          description:
            message ||
            "This document may have been deleted or the link is invalid.",
          iconClass: "bg-muted text-muted-foreground",
        }
      : variant === "forbidden"
        ? {
            icon: Lock,
            title: "You don't have access",
            description:
              message ||
              "Ask the document owner to share it with you, or switch to another demo account above.",
            iconClass:
              "bg-amber-500/10 text-amber-600 dark:text-amber-400",
          }
        : {
            icon: AlertCircle,
            title: "Unable to load document",
            description:
              message || "Something went wrong while opening this document.",
            iconClass: "bg-destructive/10 text-destructive",
          };

  const Icon = config.icon;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border/80 bg-background/90">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Button
            variant="ghost"
            size="sm"
            render={<Link href="/" />}
            className="gap-1.5 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to dashboard
          </Button>
          <div className="flex items-center gap-2">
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

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="flex max-w-md flex-col items-center rounded-xl border border-border bg-card px-6 py-10 text-center shadow-xs">
          <div
            className={`mb-4 flex size-12 items-center justify-center rounded-full ${config.iconClass}`}
          >
            <Icon className="size-5" />
          </div>
          <h1 className="text-lg font-semibold text-foreground">
            {config.title}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {config.description}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Button render={<Link href="/" />}>Back to dashboard</Button>
            {variant === "error" && onRetry && (
              <Button variant="outline" onClick={onRetry}>
                Retry
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
