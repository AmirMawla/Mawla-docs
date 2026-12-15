import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ForbiddenError, ValidationError } from "@/domain/errors/app.errors";
import { TEST_USERS } from "../helpers/builders";
import { buildServices } from "../helpers/fake-repositories";

describe("CollaborationService", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("validates comment body and allows any document member including VIEWER to comment and toggle resolve", async () => {
    const { documentService, shareService, collaborationService } =
      buildServices();

    const doc = await documentService.create({
      userId: TEST_USERS.amir.id,
      title: "Review Doc",
    });

    await shareService.grantOrUpdateShare({
      documentId: doc.id,
      ownerId: TEST_USERS.amir.id,
      email: TEST_USERS.omar.email,
      role: "VIEWER",
    });

    // Empty & >2000 rejected
    await expect(
      collaborationService.addComment({
        documentId: doc.id,
        userId: TEST_USERS.omar.id,
        body: "   ",
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      collaborationService.addComment({
        documentId: doc.id,
        userId: TEST_USERS.omar.id,
        body: "a".repeat(2001),
      })
    ).rejects.toThrow(ValidationError);

    // Non-member Sara rejected
    await expect(
      collaborationService.addComment({
        documentId: doc.id,
        userId: TEST_USERS.sara.id,
        body: "Cannot comment",
      })
    ).rejects.toThrow(ForbiddenError);

    // Viewer Omar can comment and resolve/reopen
    const comment = await collaborationService.addComment({
      documentId: doc.id,
      userId: TEST_USERS.omar.id,
      body: "  Looks great!  ",
    });
    expect(comment.body).toBe("Looks great!");
    expect(comment.resolved).toBe(false);

    const resolved = await collaborationService.toggleCommentResolved({
      documentId: doc.id,
      commentId: comment.id,
      userId: TEST_USERS.omar.id,
    });
    expect(resolved.resolved).toBe(true);

    const reopened = await collaborationService.toggleCommentResolved({
      documentId: doc.id,
      commentId: comment.id,
      userId: TEST_USERS.amir.id,
    });
    expect(reopened.resolved).toBe(false);
  });

  it("supports anchored root comments, flat thread replies, and cross-document parent rejection", async () => {
    const { documentService, collaborationService } = buildServices();

    const doc = await documentService.create({
      userId: TEST_USERS.amir.id,
      title: "Thread Doc",
    });
    const otherDoc = await documentService.create({
      userId: TEST_USERS.amir.id,
      title: "Other Doc",
    });

    const root = await collaborationService.addComment({
      documentId: doc.id,
      userId: TEST_USERS.amir.id,
      body: "Tighten the SLA language",
      anchorText: "  99.95% uptime guarantee  ",
    });
    expect(root.parentId).toBeNull();
    expect(root.anchorText).toBe("99.95% uptime guarantee");

    const reply1 = await collaborationService.addComment({
      documentId: doc.id,
      userId: TEST_USERS.amir.id,
      body: "Updated to 99.99%",
      parentId: root.id,
    });
    expect(reply1.parentId).toBe(root.id);
    expect(reply1.anchorText).toBeNull();

    // Replying to a reply attaches to root thread for 1-level threading
    const replyToReply = await collaborationService.addComment({
      documentId: doc.id,
      userId: TEST_USERS.amir.id,
      body: "Looks good now",
      parentId: reply1.id,
    });
    expect(replyToReply.parentId).toBe(root.id);

    await expect(
      collaborationService.addComment({
        documentId: otherDoc.id,
        userId: TEST_USERS.amir.id,
        body: "Wrong doc parent",
        parentId: root.id,
      })
    ).rejects.toThrow("Parent comment not found");
  });

  it("tracks presence within a 15-second window and returns caller effectiveRole", async () => {
    const { documentService, shareService, collaborationService } =
      buildServices();

    const doc = await documentService.create({
      userId: TEST_USERS.amir.id,
      title: "Live Doc",
    });

    await shareService.grantOrUpdateShare({
      documentId: doc.id,
      ownerId: TEST_USERS.amir.id,
      email: TEST_USERS.omar.email,
      role: "VIEWER",
    });

    // Amir heartbeats at t=0
    const pAmir = await collaborationService.heartbeatPresence(
      doc.id,
      TEST_USERS.amir.id
    );
    expect(pAmir.effectiveRole).toBe("OWNER");
    expect(pAmir.collaborators.map((c) => c.id)).toEqual([TEST_USERS.amir.id]);

    // Omar heartbeats at t=10s -> both active
    vi.advanceTimersByTime(10_000);
    const pOmar = await collaborationService.heartbeatPresence(
      doc.id,
      TEST_USERS.omar.id
    );
    expect(pOmar.effectiveRole).toBe("VIEWER");
    expect(pOmar.collaborators.map((c) => c.id)).toEqual([
      TEST_USERS.omar.id,
      TEST_USERS.amir.id,
    ]);

    // Advance 6s (total 16s since Amir's heartbeat) -> Amir expired, only Omar active
    vi.advanceTimersByTime(6_000);
    const pOmarLater = await collaborationService.heartbeatPresence(
      doc.id,
      TEST_USERS.omar.id
    );
    expect(pOmarLater.collaborators.map((c) => c.id)).toEqual([
      TEST_USERS.omar.id,
    ]);
  });
});
