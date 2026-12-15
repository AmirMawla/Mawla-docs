import type { CommentDTO } from "@/domain/types";

export type CommentFilter = "open" | "resolved" | "all";
export const MAX_COMMENT_LENGTH = 2000;

export interface CommentThread {
  root: CommentDTO;
  replies: CommentDTO[];
}

export interface CommentBodySegment {
  type: "text" | "mention";
  value: string;
}

export function validateCommentBody(
  rawBody: string
): { valid: true; body: string } | { valid: false; error: string } {
  const trimmed = rawBody.trim();
  if (!trimmed) {
    return { valid: false, error: "Comment cannot be empty." };
  }
  if (trimmed.length > MAX_COMMENT_LENGTH) {
    return {
      valid: false,
      error: `Comment must be ${MAX_COMMENT_LENGTH} characters or fewer.`,
    };
  }
  return { valid: true, body: trimmed };
}

export function filterComments(
  comments: CommentDTO[],
  filter: CommentFilter
): CommentDTO[] {
  const roots = comments.filter((c) => !c.parentId);
  switch (filter) {
    case "open":
      return roots.filter((c) => !c.resolved);
    case "resolved":
      return roots.filter((c) => c.resolved);
    case "all":
    default:
      return roots;
  }
}

export function groupCommentsIntoThreads(
  comments: CommentDTO[]
): CommentThread[] {
  const sorted = [...comments].sort(
    (a, b) =>
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  const threadMap = new Map<string, CommentThread>();
  const threads: CommentThread[] = [];
  const pendingReplies: CommentDTO[] = [];

  for (const comment of sorted) {
    if (!comment.parentId) {
      const thread: CommentThread = { root: comment, replies: [] };
      threadMap.set(comment.id, thread);
      threads.push(thread);
    } else {
      pendingReplies.push(comment);
    }
  }

  for (const reply of pendingReplies) {
    const parentId = reply.parentId;
    if (parentId && threadMap.has(parentId)) {
      threadMap.get(parentId)!.replies.push(reply);
    } else {
      threads.push({ root: reply, replies: [] });
    }
  }

  return threads;
}

export function filterThreads(
  threads: CommentThread[],
  filter: CommentFilter
): CommentThread[] {
  switch (filter) {
    case "open":
      return threads.filter((t) => !t.root.resolved);
    case "resolved":
      return threads.filter((t) => t.root.resolved);
    case "all":
    default:
      return threads;
  }
}

export function countComments(comments: CommentDTO[]): {
  open: number;
  resolved: number;
  all: number;
} {
  let open = 0;
  let resolved = 0;
  let all = 0;
  for (const comment of comments) {
    if (comment.parentId) continue;
    all += 1;
    if (comment.resolved) resolved += 1;
    else open += 1;
  }
  return { open, resolved, all };
}

const MENTION_TOKEN_REGEX = /(@[A-Za-z0-9._-]+(?:\s[A-Za-z0-9._-]+)?)/g;

export function parseBodyWithMentions(body: string): CommentBodySegment[] {
  if (!body) return [];
  const segments: CommentBodySegment[] = [];
  let lastIndex = 0;

  for (const match of body.matchAll(MENTION_TOKEN_REGEX)) {
    const start = match.index ?? 0;
    const token = match[0];
    if (start > lastIndex) {
      segments.push({ type: "text", value: body.slice(lastIndex, start) });
    }
    segments.push({ type: "mention", value: token });
    lastIndex = start + token.length;
  }

  if (lastIndex < body.length) {
    segments.push({ type: "text", value: body.slice(lastIndex) });
  }
  return segments;
}
