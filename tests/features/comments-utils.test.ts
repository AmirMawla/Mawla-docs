import { describe, expect, it } from "vitest";
import {
  countComments,
  filterComments,
  filterThreads,
  groupCommentsIntoThreads,
  MAX_COMMENT_LENGTH,
  parseBodyWithMentions,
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

  it("groups replies under root comment threads and excludes replies from root thread counts", () => {
    const root = buildComment({
      id: "c1",
      resolved: false,
      createdAt: new Date("2026-12-07T10:00:00Z"),
    });
    const reply = buildComment({
      id: "c2",
      parentId: "c1",
      body: "Agreed @Sara",
      createdAt: new Date("2026-12-07T10:01:00Z"),
    });
    const resolvedRoot = buildComment({
      id: "c3",
      resolved: true,
      createdAt: new Date("2026-12-07T10:02:00Z"),
    });

    const threads = groupCommentsIntoThreads([reply, resolvedRoot, root]);
    expect(threads).toHaveLength(2);
    expect(threads[0].root.id).toBe("c1");
    expect(threads[0].replies.map((r) => r.id)).toEqual(["c2"]);
    expect(countComments([root, reply, resolvedRoot])).toEqual({
      open: 1,
      resolved: 1,
      all: 2,
    });
    expect(filterThreads(threads, "open")).toHaveLength(1);
    expect(filterThreads(threads, "resolved")).toHaveLength(1);
  });

  it("parses @mentions cleanly without capturing trailing words or raw HTML", () => {
    expect(parseBodyWithMentions("Hey @SaraMawla check <script>")).toEqual([
      { type: "text", value: "Hey " },
      { type: "mention", value: "@SaraMawla" },
      { type: "text", value: " check <script>" },
    ]);
    expect(parseBodyWithMentions("@AmirBadran shoof daa")).toEqual([
      { type: "mention", value: "@AmirBadran" },
      { type: "text", value: " shoof daa" },
    ]);
  });
});
