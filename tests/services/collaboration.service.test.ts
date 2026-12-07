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
