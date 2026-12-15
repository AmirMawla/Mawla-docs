import { NotFoundError, ValidationError } from "@/domain/errors/app.errors";
import { assertCanManageShares } from "@/domain/policies/document.policy";
import type { IDocumentRepository } from "@/domain/repositories/document.repository.interface";
import type { IShareRepository } from "@/domain/repositories/share.repository.interface";
import type { IUserRepository } from "@/domain/repositories/user.repository.interface";
import type { IEmailQueuePublisher } from "@/domain/services/email-queue.interface";
import type {
  DocumentDetailDTO,
  DocumentDTO,
  LinkAccess,
  ShareDTO,
  ShareRole,
} from "@/domain/types";

export class ShareService {
  constructor(
    private readonly documentRepo: IDocumentRepository,
    private readonly shareRepo: IShareRepository,
    private readonly userRepo: IUserRepository,
    private readonly emailQueue?: IEmailQueuePublisher
  ) {}

  private async assertOwner(
    documentId: string,
    userId: string
  ): Promise<void> {
    const { exists, role } = await this.documentRepo.getUserRole(
      documentId,
      userId
    );
    if (!exists) {
      throw new NotFoundError("Document not found");
    }
    assertCanManageShares(role);
  }

  async grantOrUpdateShare(input: {
    documentId: string;
    ownerId: string;
    email: string;
    role: ShareRole;
  }): Promise<ShareDTO[]> {
    await this.assertOwner(input.documentId, input.ownerId);

    const normalizedEmail = input.email.trim().toLowerCase();
    if (!normalizedEmail) {
      throw new ValidationError("email is required");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      throw new ValidationError("Please provide a valid email address");
    }

    const targetUser = await this.userRepo.findByEmail(normalizedEmail);
    if (!targetUser) {
      throw new NotFoundError(`No user found with email ${normalizedEmail}`);
    }

    if (targetUser.id === input.ownerId) {
      throw new ValidationError("Cannot share a document with its owner");
    }

    await this.shareRepo.upsert({
      documentId: input.documentId,
      userId: targetUser.id,
      role: input.role,
    });

    if (this.emailQueue?.publishDocumentSharedEmail) {
      const [doc, owner] = await Promise.all([
        this.documentRepo.findById(input.documentId),
        this.userRepo.findById(input.ownerId),
      ]);

      if (doc && owner) {
        const baseUrl = (
          process.env.FRONTEND_URL?.trim() ||
          process.env.NEXTAUTH_URL?.trim() ||
          "http://localhost:3000"
        ).replace(/\/$/, "");

        this.emailQueue
          .publishDocumentSharedEmail({
            to: targetUser.email,
            recipientName: targetUser.name,
            sharedByName: owner.name,
            documentTitle: doc.title,
            documentUrl: `${baseUrl}/documents/${doc.id}`,
            role: input.role,
          })
          .catch((err) => {
            console.error("[ShareService] Failed to queue share email:", err);
          });
      }
    }

    return this.shareRepo.findByDocumentId(input.documentId);
  }

  async revokeShare(input: {
    documentId: string;
    ownerId: string;
    targetUserId: string;
  }): Promise<ShareDTO[]> {
    await this.assertOwner(input.documentId, input.ownerId);

    const removed = await this.shareRepo.deleteByDocumentAndUser(
      input.documentId,
      input.targetUserId
    );
    if (!removed) {
      throw new NotFoundError("Share entry not found");
    }

    return this.shareRepo.findByDocumentId(input.documentId);
  }

  async updateLinkAccess(input: {
    documentId: string;
    ownerId: string;
    linkAccess: LinkAccess;
    linkRole: ShareRole;
  }): Promise<DocumentDTO> {
    await this.assertOwner(input.documentId, input.ownerId);
    return this.documentRepo.updateLinkAccess(input.documentId, {
      linkAccess: input.linkAccess,
      linkRole: input.linkRole,
    });
  }

  async transferOwnership(input: {
    documentId: string;
    ownerId: string;
    targetUserId: string;
  }): Promise<DocumentDetailDTO> {
    await this.assertOwner(input.documentId, input.ownerId);
    if (input.targetUserId === input.ownerId) {
      throw new ValidationError("You are already the owner of this document");
    }
    const targetUser = await this.userRepo.findById(input.targetUserId);
    if (!targetUser) {
      throw new NotFoundError("Target user not found");
    }
    return this.documentRepo.transferOwnership({
      documentId: input.documentId,
      currentOwnerId: input.ownerId,
      newOwnerId: input.targetUserId,
    });
  }
}
