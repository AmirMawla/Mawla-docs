"use client";

import Link from "next/link";
import { Users } from "lucide-react";
import type { DocumentListItemDTO, Role } from "@/domain/types";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { DocumentActionsMenu } from "@/features/dashboard/components/document-actions-menu";
import { RoleBadge } from "@/features/dashboard/components/role-badge";
import {
  formatExactDate,
  formatRelativeTime,
  getInitials,
} from "@/lib/format/date";
import { cn } from "@/lib/utils";

const OWNER_ROLE: Role = "OWNER";

interface DocumentCardProps {
  document: DocumentListItemDTO;
  onRename: (doc: DocumentListItemDTO) => void;
  onDelete: (doc: DocumentListItemDTO) => void;
}

export function DocumentCard({
  document,
  onRename,
  onDelete,
}: DocumentCardProps) {
  const isSharedWithMe = document.role !== OWNER_ROLE;
  const ownerFirstName = document.owner.name.split(" ")[0];

  return (
    <article
      className={cn(
        "group relative flex flex-col justify-between rounded-xl border bg-card p-4 transition-all duration-150 hover:border-foreground/20 hover:shadow-sm",
        isSharedWithMe
          ? "border-border/90 bg-muted/20 dark:bg-muted/15"
          : "border-border/80"
      )}
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <RoleBadge role={document.role} />
            {!isSharedWithMe && document.shareCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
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
          <DocumentActionsMenu
            document={document}
            onRename={onRename}
            onDelete={onDelete}
          />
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
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
        <div className="flex min-w-0 items-center gap-2">
          <Avatar size="sm">
            <AvatarFallback
              style={{ backgroundColor: document.owner.avatarColor }}
              className="text-[10px] font-semibold text-white"
            >
              {getInitials(document.owner.name)}
            </AvatarFallback>
          </Avatar>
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
    </article>
  );
}
