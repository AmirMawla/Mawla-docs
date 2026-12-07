import { describe, expect, it } from "vitest";
import {
  countComments,
  filterComments,
  MAX_COMMENT_LENGTH,
  validateCommentBody,
} from "@/features/comments/utils/comment-helpers";
import { buildComment } from "../helpers/builders";

describe("comments utils", () => {
  it("validates comment body length and whitespace", () => {
    expect(validateCommentBody("   ")).toEqual({
      valid: false,
      error: "Comment cannot be empty.",
    });
    expect(validateCommentBody("x".repeat(MAX_COMMENT_LENGTH + 1))).toEqual({
      valid: false,
      error: `Comment must be ${MAX_COMMENT_LENGTH} characters or fewer.`,
    });
    expect(validateCommentBody("  Great point  ")).toEqual({
      valid: true,
      body: "Great point",
    });
  });

  it("filters and counts open vs resolved comments", () => {
    const open1 = buildComment({ id: "1", resolved: false });
    const open2 = buildComment({ id: "2", resolved: false });
    const resolved1 = buildComment({ id: "3", resolved: true });
    const all = [open1, resolved1, open2];

    expect(countComments(all)).toEqual({ open: 2, resolved: 1, all: 3 });
    expect(filterComments(all, "open").map((c) => c.id)).toEqual(["1", "2"]);
    expect(filterComments(all, "resolved").map((c) => c.id)).toEqual(["3"]);
    expect(filterComments(all, "all").map((c) => c.id)).toEqual([
      "1",
      "3",
      "2",
    ]);
  });
});
