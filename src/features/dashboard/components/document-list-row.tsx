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

interface DocumentListRowProps {
  document: DocumentListItemDTO;
  onRename: (doc: DocumentListItemDTO) => void;
  onDelete: (doc: DocumentListItemDTO) => void;
}

export function DocumentListRow({
  document,
  onRename,
  onDelete,
}: DocumentListRowProps) {
  const isSharedWithMe = document.role !== OWNER_ROLE;
  const ownerFirstName = document.owner.name.split(" ")[0];

  return (
    <article
      className={cn(
        "group flex items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-all duration-150 hover:border-foreground/20 hover:shadow-xs",
        isSharedWithMe
          ? "border-border/90 bg-muted/20 dark:bg-muted/15"
          : "border-border/80 bg-card"
      )}
    >
      <Link
        href={`/documents/${document.id}`}
        className="min-w-0 flex-1 rounded-md focus-visible:outline-2 focus-visible:outline-ring"
      >
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate text-sm font-semibold text-foreground transition-colors duration-150 group-hover:text-primary">
            {document.title}
          </h3>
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
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {document.excerpt || (
            <span className="italic opacity-75">No content yet</span>
          )}
        </p>
      </Link>

      <div className="flex shrink-0 items-center gap-3">
        <div className="hidden items-center gap-2 md:flex">
          <Avatar size="sm">
            <AvatarFallback
              style={{ backgroundColor: document.owner.avatarColor }}
              className="text-[10px] font-semibold text-white"
            >
              {getInitials(document.owner.name)}
            </AvatarFallback>
          </Avatar>
          <span className="max-w-[110px] truncate text-xs text-muted-foreground">
            {document.owner.name}
          </span>
        </div>

        <Tooltip>
          <TooltipTrigger
            render={
              <time
                dateTime={new Date(document.updatedAt).toISOString()}
                className="hidden text-xs text-muted-foreground sm:inline"
              />
            }
          >
            Edited {formatRelativeTime(document.updatedAt)}
          </TooltipTrigger>
          <TooltipContent>
            {formatExactDate(document.updatedAt)}
          </TooltipContent>
        </Tooltip>

        <DocumentActionsMenu
          document={document}
          onRename={onRename}
          onDelete={onDelete}
        />
      </div>
    </article>
  );
}
