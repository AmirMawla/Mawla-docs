import { NotFoundError, ValidationError } from "@/domain/errors/app.errors";
import {
  assertCanEdit,
  assertCanView,
  canEdit as canEditRole,
} from "@/domain/policies/document.policy";
import type { ICollabRepository } from "@/domain/repositories/collab.repository.interface";
import type { IDocumentRepository } from "@/domain/repositories/document.repository.interface";
import type {
  CollabSyncInput,
  CollabSyncResultDTO,
  Role,
} from "@/domain/types";

const MAX_UPDATE_BASE64_LEN = 2_000_000;
const MAX_AWARENESS_BASE64_LEN = 65_536;
const MAX_CLIENT_ID_LEN = 64;

export class CollabSyncService {
  constructor(
    private readonly documentRepo: IDocumentRepository,
    private readonly collabRepo: ICollabRepository
  ) {}

  private async assertMember(
    documentId: string,
    userId: string
  ): Promise<Role> {
    const { exists, role } = await this.documentRepo.getUserRole(
      documentId,
      userId
    );
    if (!exists) {
      throw new NotFoundError("Document not found");
    }
    assertCanView(role);
    return role;
  }

  async sync(input: CollabSyncInput): Promise<CollabSyncResultDTO> {
    const clientId = input.clientId.trim();
    if (!clientId || clientId.length > MAX_CLIENT_ID_LEN) {
      throw new ValidationError("Valid clientId is required");
    }
    if (!Number.isInteger(input.epoch) || input.epoch < 0) {
      throw new ValidationError("epoch must be a non-negative integer");
    }
    if (!Number.isInteger(input.sinceSeq) || input.sinceSeq < 0) {
      throw new ValidationError("sinceSeq must be a non-negative integer");
    }
    if (
      input.updateBase64 !== undefined &&
      input.updateBase64.length > MAX_UPDATE_BASE64_LEN
    ) {
      throw new ValidationError("Collab update payload exceeds maximum size");
    }
    if (
      input.awarenessBase64 !== undefined &&
      input.awarenessBase64.length > MAX_AWARENESS_BASE64_LEN
    ) {
      throw new ValidationError("Collab awareness payload exceeds maximum size");
    }

    const effectiveRole = await this.assertMember(
      input.documentId,
      input.userId
    );

    if (input.isSeed || (input.updateBase64 && input.updateBase64.length > 0)) {
      assertCanEdit(effectiveRole);
    }

    return this.collabRepo.sync({
      documentId: input.documentId,
      userId: input.userId,
      effectiveRole,
      canEdit: canEditRole(effectiveRole),
      clientId,
      epoch: input.epoch,
      sinceSeq: input.sinceSeq,
      updateBase64: input.updateBase64,
      awarenessBase64: input.awarenessBase64,
      isSeed: input.isSeed,
      now: new Date(),
    });
  }

  async leave(
    documentId: string,
    userId: string,
    clientId?: string
  ): Promise<void> {
    await this.assertMember(documentId, userId);
    const trimmedClientId = clientId?.trim() || undefined;
    await this.collabRepo.removeClientPresenceAndAwareness(
      documentId,
      userId,
      trimmedClientId
    );
  }

  async resetDocumentCollab(documentId: string): Promise<void> {
    await this.collabRepo.resetEpoch(documentId);
  }
}
