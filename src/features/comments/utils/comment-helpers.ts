import type { CommentDTO } from "@/domain/types";

export type CommentFilter = "open" | "resolved" | "all";
export const MAX_COMMENT_LENGTH = 2000;

/**
 * Scope decision: Comments are document-level rather than anchored to inline
 * text selections, avoiding fragile ProseMirror range serialization across
 * concurrent edits and version restores.
 */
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
  switch (filter) {
    case "open":
      return comments.filter((c) => !c.resolved);
    case "resolved":
      return comments.filter((c) => c.resolved);
    case "all":
    default:
      return comments;
  }
}

export function countComments(comments: CommentDTO[]): {
  open: number;
  resolved: number;
  all: number;
} {
  let open = 0;
  let resolved = 0;
  for (const comment of comments) {
    if (comment.resolved) resolved += 1;
    else open += 1;
  }
  return { open, resolved, all: comments.length };
}
