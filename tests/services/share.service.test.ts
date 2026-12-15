import { describe, expect, it } from "vitest";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/domain/errors/app.errors";
import { TEST_USERS } from "../helpers/builders";
import { buildServices } from "../helpers/fake-repositories";

describe("ShareService", () => {
  it("allows only OWNER to grant, update, and revoke shares", async () => {
    const { documentService, shareService, documentRepo } = buildServices();
    const doc = await documentService.create({
      userId: TEST_USERS.amir.id,
      title: "Roadmap",
    });

    // Case-insensitive + trimmed email grant
    const shares = await shareService.grantOrUpdateShare({
      documentId: doc.id,
      ownerId: TEST_USERS.amir.id,
      email: "  SARA@AJAIA.AI  ",
      role: "VIEWER",
    });
    expect(shares).toHaveLength(1);
    expect(shares[0].role).toBe("VIEWER");

    // Re-sharing updates role without duplicating
    const updatedShares = await shareService.grantOrUpdateShare({
      documentId: doc.id,
      ownerId: TEST_USERS.amir.id,
      email: "sara@ajaia.ai",
      role: "EDITOR",
    });
    expect(updatedShares).toHaveLength(1);
    expect(updatedShares[0].role).toBe("EDITOR");

    // Non-owner (EDITOR) cannot share or revoke
    await expect(
      shareService.grantOrUpdateShare({
        documentId: doc.id,
        ownerId: TEST_USERS.sara.id,
        email: TEST_USERS.omar.email,
        role: "VIEWER",
      })
    ).rejects.toThrow(ForbiddenError);

    await expect(
      shareService.revokeShare({
        documentId: doc.id,
        ownerId: TEST_USERS.sara.id,
        targetUserId: TEST_USERS.sara.id,
      })
    ).rejects.toThrow(ForbiddenError);

    // Owner revokes Sara's access -> role becomes null immediately
    const afterRevoke = await shareService.revokeShare({
      documentId: doc.id,
      ownerId: TEST_USERS.amir.id,
      targetUserId: TEST_USERS.sara.id,
    });
    expect(afterRevoke).toHaveLength(0);

    const roleCheck = await documentRepo.getUserRole(doc.id, TEST_USERS.sara.id);
    expect(roleCheck.role).toBeNull();
  });

  it("rejects sharing with owner, malformed emails, and unknown team emails", async () => {
    const { documentService, shareService } = buildServices();
    const doc = await documentService.create({
      userId: TEST_USERS.amir.id,
      title: "Validation Test",
    });

    await expect(
      shareService.grantOrUpdateShare({
        documentId: doc.id,
        ownerId: TEST_USERS.amir.id,
        email: TEST_USERS.amir.email,
        role: "EDITOR",
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      shareService.grantOrUpdateShare({
        documentId: doc.id,
        ownerId: TEST_USERS.amir.id,
        email: "not-an-email",
        role: "VIEWER",
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      shareService.grantOrUpdateShare({
        documentId: doc.id,
        ownerId: TEST_USERS.amir.id,
        email: "unknown@ajaia.ai",
        role: "VIEWER",
      })
    ).rejects.toThrow(NotFoundError);
  });

  it("supports COMMENTER sharing, link access elevation, and ownership transfer", async () => {
    const { documentService, shareService, documentRepo } = buildServices();
    const doc = await documentService.create({
      userId: TEST_USERS.amir.id,
      title: "Architecture Spec",
    });

    const shares = await shareService.grantOrUpdateShare({
      documentId: doc.id,
      ownerId: TEST_USERS.amir.id,
      email: TEST_USERS.sara.email,
      role: "COMMENTER",
    });
    expect(shares[0].role).toBe("COMMENTER");

    await shareService.updateLinkAccess({
      documentId: doc.id,
      ownerId: TEST_USERS.amir.id,
      linkAccess: "ANYONE_WITH_LINK",
      linkRole: "VIEWER",
    });

    // Non-member Omar receives VIEWER via link, Sara keeps higher COMMENTER
    expect((await documentRepo.getUserRole(doc.id, TEST_USERS.omar.id)).role).toBe("VIEWER");
    expect((await documentRepo.getUserRole(doc.id, TEST_USERS.sara.id)).role).toBe("COMMENTER");

    // Transfer ownership to Sara -> Amir becomes EDITOR, Sara is OWNER
    const transferred = await shareService.transferOwnership({
      documentId: doc.id,
      ownerId: TEST_USERS.amir.id,
      targetUserId: TEST_USERS.sara.id,
    });
    expect(transferred.ownerId).toBe(TEST_USERS.sara.id);
    expect((await documentRepo.getUserRole(doc.id, TEST_USERS.sara.id)).role).toBe("OWNER");
    expect((await documentRepo.getUserRole(doc.id, TEST_USERS.amir.id)).role).toBe("EDITOR");
  });
});
