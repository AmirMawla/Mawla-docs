"use client";

import { useState } from "react";
import { CheckCircle2, CornerDownRight, Quote, RotateCcw, Send } from "lucide-react";
import type { CommentDTO, UserDTO } from "@/domain/types";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { MentionTextarea } from "@/features/comments/components/mention-textarea";
import {
  parseBodyWithMentions,
  validateCommentBody,
} from "@/features/comments/utils/comment-helpers";
import {
  formatExactDate,
  formatRelativeTime,
} from "@/lib/format/date";
import { cn } from "@/lib/utils";

interface CommentItemProps {
  comment: CommentDTO;
  replies?: CommentDTO[];
  isActive?: boolean;
  allowReply?: boolean;
  isSubmitting?: boolean;
  currentUser?: UserDTO | null;
  suggestedUsers?: UserDTO[];
  onSelectThread?: (commentId: string) => void;
  onToggleResolved: (comment: CommentDTO) => void;
  onReply?: (
    parentId: string,
    body: string,
    author: UserDTO | null
  ) => Promise<{ ok: true; comment: CommentDTO } | { ok: false; error: string }>;
}

function FormattedCommentBody({ body }: { body: string }) {
  const segments = parseBodyWithMentions(body);
  return (
    <p className="mt-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words text-foreground/90">
      {segments.map((segment, idx) =>
        segment.type === "mention" ? (
          <span
            key={idx}
            className="mx-0.5 inline-block rounded bg-primary/12 px-1 py-0.2 text-[13px] font-medium text-primary"
          >
            {segment.value}
          </span>
        ) : (
          <span key={idx}>{segment.value}</span>
        )
      )}
    </p>
  );
}

export function CommentItem({
  comment,
  replies = [],
  isActive = false,
  allowReply = false,
  isSubmitting = false,
  currentUser = null,
  suggestedUsers = [],
  onSelectThread,
  onToggleResolved,
  onReply,
}: CommentItemProps) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyBody, setReplyBody] = useState("");
  const [replyError, setReplyError] = useState<string | null>(null);
  const isPending = comment.id.startsWith("temp-");

  async function handleSubmitReply() {
    if (!onReply || !allowReply || isSubmitting || isPending) return;
    const validation = validateCommentBody(replyBody);
    if (!validation.valid) {
      setReplyError(validation.error);
      return;
    }
    setReplyError(null);
    const result = await onReply(comment.id, replyBody, currentUser);
    if (result.ok) {
      setReplyBody("");
      setReplyOpen(false);
    } else {
      setReplyError(result.error);
    }
  }

  return (
    <article
      data-comment-card={comment.id}
      onClick={() => onSelectThread?.(comment.id)}
      className={cn(
        "rounded-xl border p-3 transition-all duration-150",
        onSelectThread && "cursor-pointer",
        isActive
          ? "border-primary/70 ring-2 ring-primary/20 bg-card shadow-sm"
          : comment.resolved
            ? "border-border/60 bg-muted/35 opacity-75"
            : "border-border/80 bg-card hover:border-border"
      )}
    >
      {comment.anchorText && (
        <div className="mb-2 flex items-start gap-1.5 rounded-lg border border-amber-500/25 bg-amber-500/8 px-2.5 py-1.5 text-[11px] text-muted-foreground">
          <Quote className="mt-0.5 size-3 shrink-0 text-amber-600 dark:text-amber-400" />
          <span className="line-clamp-2 italic text-foreground/80">
            &ldquo;{comment.anchorText}&rdquo;
          </span>
        </div>
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <UserAvatar
            name={comment.author.name}
            image={comment.author.image}
            avatarColor={comment.author.avatarColor}
            size="sm"
          />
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

        <div
          className="flex shrink-0 items-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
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

      {/* Plain text only with mention pills; never render raw HTML */}
      <FormattedCommentBody body={comment.body} />

      {replies.length > 0 && (
        <div className="mt-3 space-y-2.5 border-l-2 border-border/70 pl-3">
          {replies.map((reply) => (
            <div key={reply.id} className="text-xs">
              <div className="flex items-center gap-1.5">
                <UserAvatar
                  name={reply.author.name}
                  image={reply.author.image}
                  avatarColor={reply.author.avatarColor}
                  size="sm"
                  className="size-5"
                />
                <span className="font-semibold text-foreground">
                  {reply.author.name}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {formatRelativeTime(reply.createdAt)}
                </span>
              </div>
              <FormattedCommentBody body={reply.body} />
            </div>
          ))}
        </div>
      )}

      {allowReply && onReply && !isPending && (
        <div
          className="mt-2.5 border-t border-border/50 pt-2"
          onClick={(e) => e.stopPropagation()}
        >
          {!replyOpen ? (
            <button
              type="button"
              onClick={() => setReplyOpen(true)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-primary"
            >
              <CornerDownRight className="size-3" />
              Reply{replies.length > 0 ? ` (${replies.length})` : ""}
            </button>
          ) : (
            <div className="space-y-1.5">
              <MentionTextarea
                value={replyBody}
                onChange={(val) => {
                  setReplyBody(val);
                  if (replyError) setReplyError(null);
                }}
                onSubmitShortcut={() => void handleSubmitReply()}
                placeholder="Write a reply... Use @ to mention"
                ariaLabel="Reply to comment"
                rows={2}
                autoFocus
                disabled={isSubmitting}
                suggestedUsers={suggestedUsers}
              />
              {replyError && (
                <p role="alert" className="text-[11px] font-medium text-destructive">
                  {replyError}
                </p>
              )}
              <div className="flex items-center justify-end gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setReplyOpen(false);
                    setReplyBody("");
                    setReplyError(null);
                  }}
                  className="h-6 px-2 text-[11px]"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={() => void handleSubmitReply()}
                  className="h-6 gap-1 px-2 text-[11px]"
                >
                  <Send className="size-3" />
                  Reply
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
