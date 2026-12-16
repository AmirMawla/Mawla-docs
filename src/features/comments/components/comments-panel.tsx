"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, Loader2, MessageSquare, Quote, Send, X } from "lucide-react";
import { canComment } from "@/domain/policies/document.policy";
import type { CommentDTO, Role, UserDTO } from "@/domain/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CommentItem } from "@/features/comments/components/comment-item";
import { MentionTextarea } from "@/features/comments/components/mention-textarea";
import {
  filterThreads,
  groupCommentsIntoThreads,
  MAX_COMMENT_LENGTH,
  validateCommentBody,
  type CommentFilter,
} from "@/features/comments/utils/comment-helpers";

export interface PendingCommentAnchor {
  from: number;
  to: number;
  text: string;
}

interface CommentsPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  effectiveRole: Role;
  currentUser: UserDTO | null;
  comments: CommentDTO[];
  counts: { open: number; resolved: number; all: number };
  isLoading: boolean;
  isSubmitting: boolean;
  error: string | null;
  announcement: string;
  activeCommentId?: string | null;
  pendingAnchor?: PendingCommentAnchor | null;
  suggestedUsers?: UserDTO[];
  onSelectComment?: (commentId: string) => void;
  onClearPendingAnchor?: () => void;
  onRetry: () => void;
  onAddComment: (
    body: string,
    author: UserDTO | null,
    options?: { parentId?: string | null; anchorText?: string | null }
  ) => Promise<{ ok: true; comment: CommentDTO } | { ok: false; error: string }>;
  onAnchorCreated?: (comment: CommentDTO, anchor: PendingCommentAnchor) => void;
  onToggleResolved: (comment: CommentDTO) => Promise<boolean>;
}

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return isDesktop;
}

export function CommentsPanel(props: CommentsPanelProps) {
  const isDesktop = useIsDesktop();
  if (!props.open) return null;

  if (isDesktop) {
    return (
      <aside
        aria-label="Document comments"
        className="flex h-full min-h-0 w-80 shrink-0 flex-col border-l border-border/80 bg-background xl:w-96"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border/80 px-4 py-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="size-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Comments</h2>
            <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
              {props.counts.open} open
            </Badge>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Close comments panel"
            onClick={() => props.onOpenChange(false)}
          >
            <X className="size-4" />
          </Button>
        </div>
        <CommentsPanelBody {...props} />
      </aside>
    );
  }

  return (
    <Sheet open={props.open} onOpenChange={props.onOpenChange}>
      <SheetContent side="right" className="flex h-full w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="shrink-0 border-b border-border/80 px-4 py-3 pr-11">
          <SheetTitle className="flex items-center gap-2 text-sm">
            <MessageSquare className="size-4 text-primary" />
            Comments
            <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
              {props.counts.open} open
            </Badge>
          </SheetTitle>
          <SheetDescription className="sr-only">
            Document comments and resolution controls
          </SheetDescription>
        </SheetHeader>
        <CommentsPanelBody {...props} />
      </SheetContent>
    </Sheet>
  );
}

function CommentsPanelBody({
  effectiveRole,
  currentUser,
  comments,
  counts,
  isLoading,
  isSubmitting,
  error,
  announcement,
  activeCommentId,
  pendingAnchor,
  suggestedUsers = [],
  onSelectComment,
  onClearPendingAnchor,
  onRetry,
  onAddComment,
  onAnchorCreated,
  onToggleResolved,
}: CommentsPanelProps) {
  const [filter, setFilter] = useState<CommentFilter>("open");
  const [body, setBody] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const allowComment = canComment(effectiveRole);
  const allThreads = useMemo(
    () => groupCommentsIntoThreads(comments),
    [comments]
  );
  const visibleThreads = useMemo(
    () => filterThreads(allThreads, filter),
    [allThreads, filter]
  );

  // Deduplicate suggested users including existing commenters
  const mentionCandidates = useMemo(() => {
    const map = new Map<string, UserDTO>();
    for (const user of suggestedUsers) {
      map.set(user.id, user);
    }
    for (const c of comments) {
      map.set(c.author.id, c.author);
    }
    return Array.from(map.values());
  }, [suggestedUsers, comments]);

  useEffect(() => {
    if (!activeCommentId) return;
    const targetThread = allThreads.find((t) => t.root.id === activeCommentId);
    if (targetThread?.root.resolved && filter === "open") {
      setFilter("all");
    }
    requestAnimationFrame(() => {
      const card = document.querySelector<HTMLElement>(
        `[data-comment-card="${CSS.escape(activeCommentId)}"]`
      );
      card?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }, [activeCommentId, allThreads, filter]);

  async function handleSubmit() {
    if (!allowComment || isSubmitting) return;

    const validation = validateCommentBody(body);
    if (!validation.valid) {
      setFormError(validation.error);
      return;
    }

    const activeDraftAnchor = pendingAnchor ?? null;
    setFormError(null);
    const result = await onAddComment(body, currentUser, {
      anchorText: activeDraftAnchor?.text ?? null,
    });
    if (result.ok) {
      if (activeDraftAnchor && onAnchorCreated) {
        onAnchorCreated(result.comment, activeDraftAnchor);
      }
      onClearPendingAnchor?.();
      setBody("");
      if (filter === "resolved") setFilter("open");
      requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      });
    } else {
      setFormError(result.error);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <span aria-live="polite" className="sr-only">
        {announcement}
      </span>

      <div className="shrink-0 border-b border-border/60 px-4 py-2.5">
        <Tabs
          value={filter}
          onValueChange={(v) => setFilter(v as CommentFilter)}
        >
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="open" className="text-xs">
              Open ({counts.open})
            </TabsTrigger>
            <TabsTrigger value="resolved" className="text-xs">
              Resolved ({counts.resolved})
            </TabsTrigger>
            <TabsTrigger value="all" className="text-xs">
              All ({counts.all})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <ScrollArea className="min-h-0 flex-1 px-4 py-3">
        {isLoading ? (
          <div className="space-y-3" aria-label="Loading comments">
            {Array.from({ length: 3 }, (_, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-xl border border-border/60 p-3"
              >
                <div className="h-3.5 w-28 animate-pulse rounded bg-muted" />
                <div className="h-3 w-full animate-pulse rounded bg-muted/70" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <AlertCircle className="size-5 text-destructive" />
            <p className="text-xs text-muted-foreground">{error}</p>
            <Button variant="outline" size="sm" onClick={onRetry}>
              Retry
            </Button>
          </div>
        ) : visibleThreads.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center">
            <MessageSquare className="mb-2 size-6 text-muted-foreground/60" />
            <p className="text-xs font-medium text-foreground">
              {filter === "open"
                ? "No open comments"
                : filter === "resolved"
                  ? "No resolved comments"
                  : "No comments yet"}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {filter === "open"
                ? "Select text or start a thread below."
                : "Comments will appear here."}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleThreads.map((thread) => (
              <CommentItem
                key={thread.root.id}
                comment={thread.root}
                replies={thread.replies}
                isActive={activeCommentId === thread.root.id}
                allowReply={allowComment}
                isSubmitting={isSubmitting}
                currentUser={currentUser}
                suggestedUsers={mentionCandidates}
                onSelectThread={onSelectComment}
                onToggleResolved={(c) => {
                  void onToggleResolved(c);
                }}
                onReply={(parentId, replyText, author) =>
                  onAddComment(replyText, author, { parentId })
                }
              />
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </ScrollArea>

      {allowComment && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSubmit();
          }}
          className="shrink-0 border-t border-border/80 bg-muted/20 p-3"
        >
          {pendingAnchor && (
            <div className="mb-2 flex items-start justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px]">
              <div className="flex min-w-0 items-start gap-1.5">
                <Quote className="mt-0.5 size-3 shrink-0 text-amber-600 dark:text-amber-400" />
                <span className="line-clamp-2 italic text-foreground/85">
                  &ldquo;{pendingAnchor.text}&rdquo;
                </span>
              </div>
              <button
                type="button"
                aria-label="Clear selected text anchor"
                onClick={() => onClearPendingAnchor?.()}
                className="shrink-0 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            </div>
          )}

          <MentionTextarea
            value={body}
            disabled={isSubmitting}
            placeholder={
              pendingAnchor
                ? "Comment on selected text... (@ to mention)"
                : "Add a comment... (@ to mention)"
            }
            ariaLabel="Add a comment"
            ariaInvalid={formError ? true : undefined}
            rows={2}
            suggestedUsers={mentionCandidates}
            onChange={(val) => {
              setBody(val);
              if (formError) setFormError(null);
            }}
            onSubmitShortcut={() => void handleSubmit()}
          />
          {formError && (
            <p role="alert" className="mt-1 text-xs font-medium text-destructive">
              {formError}
            </p>
          )}
          <div className="mt-2 flex items-center justify-between gap-2">
            <span
              className={
                body.trim().length > MAX_COMMENT_LENGTH
                  ? "text-[11px] font-medium text-destructive"
                  : "text-[11px] text-muted-foreground"
              }
            >
              {body.trim().length} / {MAX_COMMENT_LENGTH}
            </span>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="h-7 gap-1.5 px-2.5 text-xs"
            >
              {isSubmitting ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Send className="size-3.5" />
              )}
              Comment
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
