"use client";

import { CheckCircle2, RotateCcw } from "lucide-react";
import type { CommentDTO } from "@/domain/types";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  formatExactDate,
  formatRelativeTime,
  getInitials,
} from "@/lib/format/date";
import { cn } from "@/lib/utils";

interface CommentItemProps {
  comment: CommentDTO;
  onToggleResolved: (comment: CommentDTO) => void;
}

export function CommentItem({ comment, onToggleResolved }: CommentItemProps) {
  const isPending = comment.id.startsWith("temp-");

  return (
    <article
      className={cn(
        "rounded-xl border p-3 transition-colors duration-150",
        comment.resolved
          ? "border-border/60 bg-muted/35 opacity-75"
          : "border-border/80 bg-card"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Avatar size="sm">
            <AvatarFallback
              style={{ backgroundColor: comment.author.avatarColor }}
              className="text-[10px] font-semibold text-white"
            >
              {getInitials(comment.author.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-foreground">
              {comment.author.name}
            </p>
            <Tooltip>
              <TooltipTrigger
                render={
                  <span className="text-[11px] text-muted-foreground" />
                }
              >
                {formatRelativeTime(comment.createdAt)}
              </TooltipTrigger>
              <TooltipContent>
                {formatExactDate(comment.createdAt)}
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {comment.resolved && (
            <Badge
              variant="secondary"
              className="h-5 px-1.5 text-[10px] text-emerald-700 dark:text-emerald-300"
            >
              Resolved
            </Badge>
          )}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  disabled={isPending}
                  aria-label={
                    comment.resolved ? "Reopen comment" : "Resolve comment"
                  }
                  onClick={() => onToggleResolved(comment)}
                  className="text-muted-foreground hover:text-foreground"
                />
              }
            >
              {comment.resolved ? (
                <RotateCcw className="size-3.5" />
              ) : (
                <CheckCircle2 className="size-3.5" />
              )}
            </TooltipTrigger>
            <TooltipContent>
              {comment.resolved ? "Reopen" : "Resolve"}
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Plain text only with preserved line breaks; never render HTML */}
      <p className="mt-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words text-foreground/90">
        {comment.body}
      </p>
    </article>
  );
}
