"use client";

import Link from "next/link";
import { FileText, Star, Users } from "lucide-react";
import type { DocumentListItemDTO, FolderDTO, Role } from "@/domain/types";
import { RoleBadge } from "@/components/shared/role-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { DocumentActionsMenu } from "@/features/dashboard/components/document-actions-menu";
import {
  formatExactDate,
  formatRelativeTime,
} from "@/lib/format/date";
import { cn } from "@/lib/utils";

const OWNER_ROLE: Role = "OWNER";

interface DocumentCardProps {
  document: DocumentListItemDTO;
  folders?: FolderDTO[];
  isTrashView?: boolean;
  onRename: (doc: DocumentListItemDTO) => void;
  onDelete: (doc: DocumentListItemDTO) => void;
  onToggleStar?: (doc: DocumentListItemDTO) => void;
  onMoveToFolder?: (doc: DocumentListItemDTO, folderId: string | null) => void;
  onEditTags?: (doc: DocumentListItemDTO) => void;
  onRestore?: (doc: DocumentListItemDTO) => void;
}

export function DocumentCard({
  document,
  folders = [],
  isTrashView = false,
  onRename,
  onDelete,
  onToggleStar,
  onMoveToFolder,
  onEditTags,
  onRestore,
}: DocumentCardProps) {
  const isSharedWithMe = document.role !== OWNER_ROLE;
  const ownerFirstName = document.owner.name.split(" ")[0];

  return (
    <article
      className={cn(
        "group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-md",
        isSharedWithMe
          ? "border-border/90 bg-card/90"
          : "border-border/80 shadow-2xs"
      )}
    >
      {/* Clean Google-Docs-inspired top paper thumbnail bar */}
      <Link
        href={`/documents/${document.id}`}
        tabIndex={-1}
        aria-hidden="true"
        className="relative flex h-24 items-end justify-center overflow-hidden border-b border-border/60 bg-[var(--doc-canvas)] px-5 pt-4 transition-colors duration-200 group-hover:bg-primary/[0.06]"
      >
        <div className="w-full max-w-[190px] translate-y-1.5 rounded-t-md border border-[var(--doc-paper-border)] bg-[var(--doc-paper)] px-3.5 py-2.5 shadow-xs transition-transform duration-200 group-hover:translate-y-0.5">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex size-4 shrink-0 items-center justify-center rounded bg-primary/12 text-primary">
              <FileText className="size-2.5" />
            </span>
            <span className="h-1.5 w-2/3 rounded-full bg-foreground/20" />
          </div>
          <div className="mt-2 space-y-1.5">
            <div className="h-1 w-full rounded-full bg-foreground/10" />
            <div className="h-1 w-5/6 rounded-full bg-foreground/10" />
            <div className="h-1 w-3/5 rounded-full bg-foreground/10" />
          </div>
        </div>
        <span className="absolute top-2.5 right-3 rounded border border-border/60 bg-background/85 px-1.5 py-0.5 font-mono text-[9px] font-medium text-muted-foreground backdrop-blur-xs">
          8.5&quot; × 11&quot;
        </span>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <RoleBadge role={document.role} />
              {!isSharedWithMe && document.shareCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-muted/70 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                  <Users className="size-3" />
                  Shared · {document.shareCount}
                </span>
              )}
              {isSharedWithMe && (
                <span className="text-[11px] font-medium text-muted-foreground">
                  Shared by {ownerFirstName}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {!isTrashView && onToggleStar && (
                <button
                  type="button"
                  aria-label={
                    document.isStarred
                      ? `Unstar ${document.title}`
                      : `Star ${document.title}`
                  }
                  onClick={() => onToggleStar(document)}
                  className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-amber-500"
                >
                  <Star
                    className={cn(
                      "size-3.5",
                      document.isStarred && "fill-amber-400 text-amber-500"
                    )}
                  />
                </button>
              )}
              <DocumentActionsMenu
                document={document}
                folders={folders}
                isTrashView={isTrashView}
                onRename={onRename}
                onDelete={onDelete}
                onToggleStar={onToggleStar}
                onMoveToFolder={onMoveToFolder}
                onEditTags={onEditTags}
                onRestore={onRestore}
              />
            </div>
          </div>

          <Link
            href={`/documents/${document.id}`}
            className="block rounded-md focus-visible:outline-2 focus-visible:outline-ring"
          >
            <h3 className="line-clamp-1 text-base font-semibold tracking-tight text-foreground transition-colors duration-150 group-hover:text-primary">
              {document.title}
            </h3>
            <p className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-muted-foreground">
              {document.excerpt || (
                <span className="italic opacity-75">No content yet</span>
              )}
            </p>
          </Link>

          {(document.tags?.length ?? 0) > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {document.tags!.slice(0, 3).map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="h-4.5 px-1.5 text-[10px] font-normal"
                >
                  #{tag}
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
          <div className="flex min-w-0 items-center gap-2">
            <UserAvatar
              name={document.owner.name}
              image={document.owner.image}
              avatarColor={document.owner.avatarColor}
              size="sm"
            />
            <span className="truncate font-medium text-foreground/80">
              {document.owner.name}
            </span>
          </div>

          <Tooltip>
            <TooltipTrigger
              render={
                <time
                  dateTime={new Date(document.updatedAt).toISOString()}
                  className="shrink-0 text-[11px] text-muted-foreground"
                />
              }
            >
              Edited {formatRelativeTime(document.updatedAt)}
            </TooltipTrigger>
            <TooltipContent>
              {formatExactDate(document.updatedAt)}
            </TooltipContent>
          </Tooltip>
        </div>
      </div>
    </article>
  );
}
