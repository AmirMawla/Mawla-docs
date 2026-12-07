import { NotFoundError, ValidationError } from "@/domain/errors/app.errors";
import {
  assertCanComment,
  assertCanView,
} from "@/domain/policies/document.policy";
import type { CommentDTO, PresenceDTO } from "@/domain/types";
import type { ICommentRepository } from "@/domain/repositories/comment.repository.interface";
import type { IDocumentRepository } from "@/domain/repositories/document.repository.interface";
import type { IPresenceRepository } from "@/domain/repositories/presence.repository.interface";

const PRESENCE_WINDOW_MS = 15_000;

export class CollaborationService {
  constructor(
    private readonly documentRepo: IDocumentRepository,
    private readonly commentRepo: ICommentRepository,
    private readonly presenceRepo: IPresenceRepository
  ) {}

  private async assertMember(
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
    assertCanView(role);
  }

  async addComment(input: {
    documentId: string;
    userId: string;
    body: string;
  }): Promise<CommentDTO> {
    const { exists, role } = await this.documentRepo.getUserRole(
      input.documentId,
      input.userId
    );
    if (!exists) {
      throw new NotFoundError("Document not found");
    }
    assertCanComment(role);

    const text = input.body.trim();
    if (!text) {
      throw new ValidationError("Comment body is required");
    }

    return this.commentRepo.create({
      documentId: input.documentId,
      authorId: input.userId,
      body: text,
    });
  }

  async toggleCommentResolved(input: {
    documentId: string;
    commentId: string;
    userId: string;
    resolved?: boolean;
  }): Promise<CommentDTO> {
    await this.assertMember(input.documentId, input.userId);

    const existing = await this.commentRepo.findByIdForDocument(
      input.commentId,
      input.documentId
    );
    if (!existing) {
      throw new NotFoundError("Comment not found for this document");
    }

    const nextResolved =
      typeof input.resolved === "boolean"
        ? input.resolved
        : !existing.resolved;

    return this.commentRepo.updateResolved(input.commentId, nextResolved);
  }

  async heartbeatPresence(
    documentId: string,
    userId: string
  ): Promise<PresenceDTO[]> {
    await this.assertMember(documentId, userId);

    const now = new Date();
    const since = new Date(now.getTime() - PRESENCE_WINDOW_MS);

    await this.presenceRepo.upsertHeartbeat(documentId, userId, now);
    return this.presenceRepo.findActiveCollaborators(documentId, since);
  }
}
