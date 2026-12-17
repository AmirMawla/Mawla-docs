"use client";

import { Folder as FolderIcon, MoreHorizontal, Trash2 } from "lucide-react";
import type { FolderDTO } from "@/domain/types";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ViewMode } from "@/features/dashboard/components/dashboard-toolbar";
import { formatRelativeTime } from "@/lib/format/date";
import { cn } from "@/lib/utils";

interface FolderItemProps {
  folder: FolderDTO;
  viewMode: ViewMode;
  onOpen: (folderId: string) => void;
  onDelete: (folderId: string) => void;
}

export function FolderItem({
  folder,
  viewMode,
  onOpen,
  onDelete,
}: FolderItemProps) {
  const count = folder.documentCount ?? 0;

  if (viewMode === "list") {
    return (
      <article className="group flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-card px-4 py-2.5 transition-all duration-150 hover:border-primary/35 hover:shadow-xs">
        <button
          type="button"
          onClick={() => onOpen(folder.id)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/12 text-amber-600 dark:text-amber-400">
            <FolderIcon className="size-4 fill-current/15" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
                {folder.name}
              </h3>
              <span className="rounded-full border border-border/80 bg-muted/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                Folder
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {count} {count === 1 ? "document" : "documents"}
            </p>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-3">
          <span className="hidden text-xs text-muted-foreground sm:inline">
            Updated {formatRelativeTime(folder.updatedAt)}
          </span>
          <FolderActionsMenu folder={folder} onOpen={onOpen} onDelete={onDelete} />
        </div>
      </article>
    );
  }

  if (viewMode === "small") {
    return (
      <article className="group flex items-center justify-between gap-2 rounded-xl border border-border/80 bg-card px-3 py-2.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-xs">
        <button
          type="button"
          onClick={() => onOpen(folder.id)}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-amber-500/25 bg-amber-500/12 text-amber-600 dark:text-amber-400">
            <FolderIcon className="size-4 fill-current/15" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground group-hover:text-primary">
              {folder.name}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {count} {count === 1 ? "item" : "items"}
            </p>
          </div>
        </button>
        <FolderActionsMenu folder={folder} onOpen={onOpen} onDelete={onDelete} />
      </article>
    );
  }

  return (
    <article
      className={cn(
        "group relative flex flex-col justify-between rounded-2xl border border-border/80 bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md",
        viewMode === "large" ? "p-4" : "p-3.5"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onOpen(folder.id)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span
            className={cn(
              "flex shrink-0 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/12 text-amber-600 transition-transform duration-200 group-hover:scale-105 dark:text-amber-400",
              viewMode === "large" ? "size-11" : "size-9"
            )}
          >
            <FolderIcon
              className={cn(
                "fill-current/15",
                viewMode === "large" ? "size-5" : "size-4"
              )}
            />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
              {folder.name}
            </h3>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {count} {count === 1 ? "document" : "documents"}
            </p>
          </div>
        </button>

        <FolderActionsMenu folder={folder} onOpen={onOpen} onDelete={onDelete} />
      </div>

      {viewMode === "large" && (
        <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
          <span>Drive folder</span>
          <span>Updated {formatRelativeTime(folder.updatedAt)}</span>
        </div>
      )}
    </article>
  );
}

function FolderActionsMenu({
  folder,
  onOpen,
  onDelete,
}: {
  folder: FolderDTO;
  onOpen: (folderId: string) => void;
  onDelete: (folderId: string) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={`Actions for folder ${folder.name}`}
            className="size-7 shrink-0 text-muted-foreground hover:text-foreground"
          />
        }
      >
        <MoreHorizontal className="size-3.5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem
          onClick={() => onOpen(folder.id)}
          className="cursor-pointer gap-2 text-xs"
        >
          <FolderIcon className="size-3.5 text-muted-foreground" />
          Open folder
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => onDelete(folder.id)}
          className="cursor-pointer gap-2 text-xs text-destructive focus:text-destructive"
        >
          <Trash2 className="size-3.5" />
          Delete folder
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
