import { NotFoundError, ValidationError } from "@/domain/errors/app.errors";
import {
  assertCanComment,
  assertCanView,
} from "@/domain/policies/document.policy";
import type {
  CommentDTO,
  PresenceHeartbeatDTO,
  Role,
} from "@/domain/types";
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

  async listComments(documentId: string, userId: string): Promise<CommentDTO[]> {
    await this.assertMember(documentId, userId);
    return this.commentRepo.findByDocumentId(documentId);
  }

  async addComment(input: {
    documentId: string;
    userId: string;
    body: string;
    parentId?: string | null;
    anchorText?: string | null;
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
    if (text.length > 2000) {
      throw new ValidationError("Comment must be 2000 characters or fewer");
    }

    let resolvedParentId: string | null = null;
    if (input.parentId) {
      const parent = await this.commentRepo.findByIdForDocument(
        input.parentId,
        input.documentId
      );
      if (!parent) {
        throw new NotFoundError("Parent comment not found for this document");
      }
      resolvedParentId = parent.parentId ?? parent.id;
    }

    const cleanAnchorText =
      !resolvedParentId && input.anchorText?.trim()
        ? input.anchorText.trim().slice(0, 280)
        : null;

    return this.commentRepo.create({
      documentId: input.documentId,
      authorId: input.userId,
      body: text,
      parentId: resolvedParentId,
      anchorText: cleanAnchorText,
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
  ): Promise<PresenceHeartbeatDTO> {
    const effectiveRole = await this.assertMember(documentId, userId);

    const now = new Date();
    const since = new Date(now.getTime() - PRESENCE_WINDOW_MS);

    await this.presenceRepo.upsertHeartbeat(documentId, userId, now);
    const collaborators = await this.presenceRepo.findActiveCollaborators(
      documentId,
      since
    );

    return { collaborators, effectiveRole };
  }
}
