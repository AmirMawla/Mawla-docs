import { NotFoundError } from "@/domain/errors/app.errors";
import {
  assertCanDelete,
  assertCanEdit,
  assertCanView,
} from "@/domain/policies/document.policy";
import type {
  DocumentDetailDTO,
  DocumentDTO,
  DocumentListItemDTO,
  Role,
  VersionDTO,
} from "@/domain/types";
import type { IDocumentRepository } from "@/domain/repositories/document.repository.interface";
import type { IVersionRepository } from "@/domain/repositories/version.repository.interface";

const SIGNIFICANT_CONTENT_DELTA = 120;

export class DocumentService {
  constructor(
    private readonly documentRepo: IDocumentRepository,
    private readonly versionRepo: IVersionRepository
  ) {}

  private async resolveRoleOrThrow(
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

  async listForUser(userId: string): Promise<{
    owned: DocumentListItemDTO[];
    shared: DocumentListItemDTO[];
  }> {
    const [owned, shared] = await Promise.all([
      this.documentRepo.findOwnedByUser(userId),
      this.documentRepo.findSharedWithUser(userId),
    ]);
    return { owned, shared };
  }

  async create(input: {
    userId: string;
    title?: string;
    content?: string;
    summary?: string;
  }): Promise<DocumentListItemDTO & { content: string }> {
    const title = input.title?.trim() || "Untitled Document";
    const content = input.content ?? "<p></p>";
    const summary = input.summary?.trim() || "Initial version";

    return this.documentRepo.createWithInitialVersion({
      title,
      content,
      ownerId: input.userId,
      summary,
    });
  }

  async getDetail(
    documentId: string,
    userId: string
  ): Promise<{ document: DocumentDetailDTO; effectiveRole: Role }> {
    const effectiveRole = await this.resolveRoleOrThrow(documentId, userId);
    const document = await this.documentRepo.findDetailById(documentId);
    if (!document) {
      throw new NotFoundError("Document not found");
    }
    return { document, effectiveRole };
  }

  async update(input: {
    documentId: string;
    userId: string;
    title?: string;
    content?: string;
    createSnapshot?: boolean;
    summary?: string;
  }): Promise<{
    document: DocumentDTO;
    createdVersion: VersionDTO | null;
  }> {
    const role = await this.resolveRoleOrThrow(input.documentId, input.userId);
    assertCanEdit(role);

    const existing = await this.documentRepo.findById(input.documentId);
    if (!existing) {
      throw new NotFoundError("Document not found");
    }

    const nextTitle =
      input.title !== undefined
        ? input.title.trim() || "Untitled Document"
        : existing.title;
    const nextContent =
      input.content !== undefined ? input.content : existing.content;

    const updatedDoc = await this.documentRepo.update(input.documentId, {
      title: nextTitle,
      content: nextContent,
    });

    const contentChangedSignificantly =
      input.content !== undefined &&
      nextContent !== existing.content &&
      Math.abs(nextContent.length - existing.content.length) >=
        SIGNIFICANT_CONTENT_DELTA;

    let createdVersion: VersionDTO | null = null;
    if (input.createSnapshot || contentChangedSignificantly) {
      const summary =
        input.summary?.trim() ||
        (input.createSnapshot ? "Saved changes" : "Auto-saved milestone");

      createdVersion = await this.versionRepo.create({
        documentId: input.documentId,
        title: updatedDoc.title,
        content: updatedDoc.content,
        createdById: input.userId,
        summary,
      });
    }

    return { document: updatedDoc, createdVersion };
  }

  async delete(documentId: string, userId: string): Promise<void> {
    const role = await this.resolveRoleOrThrow(documentId, userId);
    assertCanDelete(role);
    await this.documentRepo.delete(documentId);
  }

  async restoreVersion(input: {
    documentId: string;
    versionId: string;
    userId: string;
  }): Promise<{
    document: DocumentDTO;
    restoredVersion: VersionDTO;
  }> {
    const role = await this.resolveRoleOrThrow(input.documentId, input.userId);
    assertCanEdit(role);

    const version = await this.versionRepo.findByIdForDocument(
      input.versionId,
      input.documentId
    );
    if (!version) {
      throw new NotFoundError("Version not found for this document");
    }

    const timestampLabel = version.createdAt
      .toISOString()
      .slice(0, 16)
      .replace("T", " ");

    const updatedDoc = await this.documentRepo.update(input.documentId, {
      title: version.title,
      content: version.content,
    });

    const restoredVersion = await this.versionRepo.create({
      documentId: input.documentId,
      title: version.title,
      content: version.content,
      createdById: input.userId,
      summary: `Restored from version (${timestampLabel})`,
    });

    return { document: updatedDoc, restoredVersion };
  }
}
