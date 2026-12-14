import { describe, expect, it } from "vitest";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/domain/errors/app.errors";
import type {
  CollabSyncRepoInput,
  ICollabRepository,
} from "@/domain/repositories/collab.repository.interface";
import type { CollabSyncResultDTO } from "@/domain/types";
import { CollabSyncService } from "@/services/collab-sync.service";
import { TEST_USERS } from "../helpers/builders";
import { buildServices } from "../helpers/fake-repositories";

class InMemoryCollabRepo implements ICollabRepository {
  lastSyncInput: CollabSyncRepoInput | null = null;
  removedCalls: Array<{
    documentId: string;
    userId: string;
    clientId?: string;
  }> = [];
  resetCount = 0;

  async sync(input: CollabSyncRepoInput): Promise<CollabSyncResultDTO> {
    this.lastSyncInput = input;
    return {
      epoch: 1,
      seeded: Boolean(input.isSeed),
      canSeed: !input.isSeed && input.canEdit,
      latestSeq: input.updateBase64 ? 1 : 0,
      compactedSeq: 0,
      snapshotBase64: null,
      updates: [],
      awareness: [],
      collaborators: [],
      effectiveRole: input.effectiveRole,
      title: "Live Doc",
      updatedAt: input.now,
    };
  }

  async removeClientPresenceAndAwareness(
    documentId: string,
    userId: string,
    clientId?: string
  ): Promise<void> {
    this.removedCalls.push({ documentId, userId, clientId });
  }

  async resetEpoch(): Promise<void> {
    this.resetCount += 1;
  }
}

describe("CollabSyncService", () => {
  it("enforces document RBAC and rejects VIEWER or non-member writes", async () => {
    const { documentRepo, documentService, shareService } = buildServices();
    const collabRepo = new InMemoryCollabRepo();
    const collabSyncService = new CollabSyncService(documentRepo, collabRepo);

    const doc = await documentService.create({
      userId: TEST_USERS.amir.id,
      title: "Shared Sync Doc",
    });

    await shareService.grantOrUpdateShare({
      documentId: doc.id,
      ownerId: TEST_USERS.amir.id,
      email: TEST_USERS.omar.email,
      role: "VIEWER",
    });

    // Missing document -> 404
    await expect(
      collabSyncService.sync({
        documentId: "missing-doc",
        userId: TEST_USERS.amir.id,
        clientId: "101",
        epoch: 0,
        sinceSeq: 0,
      })
    ).rejects.toThrow(NotFoundError);

    // Non-member -> 403
    await expect(
      collabSyncService.sync({
        documentId: doc.id,
        userId: TEST_USERS.sara.id,
        clientId: "102",
        epoch: 0,
        sinceSeq: 0,
      })
    ).rejects.toThrow(ForbiddenError);

    // Invalid clientId -> ValidationError
    await expect(
      collabSyncService.sync({
        documentId: doc.id,
        userId: TEST_USERS.amir.id,
        clientId: "   ",
        epoch: 0,
        sinceSeq: 0,
      })
    ).rejects.toThrow(ValidationError);

    // VIEWER can poll read-only + awareness
    const viewerPoll = await collabSyncService.sync({
      documentId: doc.id,
      userId: TEST_USERS.omar.id,
      clientId: "201",
      epoch: 1,
      sinceSeq: 0,
      awarenessBase64: "AQ==",
    });
    expect(viewerPoll.effectiveRole).toBe("VIEWER");
    expect(viewerPoll.canSeed).toBe(false);

    // VIEWER attempting to push document edit delta -> 403
    await expect(
      collabSyncService.sync({
        documentId: doc.id,
        userId: TEST_USERS.omar.id,
        clientId: "201",
        epoch: 1,
        sinceSeq: 0,
        updateBase64: "AQ==",
      })
    ).rejects.toThrow(ForbiddenError);

    // OWNER can seed and edit
    const ownerSeed = await collabSyncService.sync({
      documentId: doc.id,
      userId: TEST_USERS.amir.id,
      clientId: "101",
      epoch: 1,
      sinceSeq: 0,
      updateBase64: "AQ==",
      isSeed: true,
    });
    expect(ownerSeed.effectiveRole).toBe("OWNER");
    expect(ownerSeed.seeded).toBe(true);

    // Leave cleans up client awareness & presence
    await collabSyncService.leave(doc.id, TEST_USERS.omar.id, " 201 ");
    expect(collabRepo.removedCalls).toEqual([
      { documentId: doc.id, userId: TEST_USERS.omar.id, clientId: "201" },
    ]);
  });
});
