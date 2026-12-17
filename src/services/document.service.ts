import {
  sanitizePageSetup,
  type DocumentPageSetup,
} from "@/domain/page-setup";
import { NotFoundError, ValidationError } from "@/domain/errors/app.errors";
import {
  assertCanDelete,
  assertCanEdit,
  assertCanView,
} from "@/domain/policies/document.policy";
import type { IContentSanitizer } from "@/domain/services/content-sanitizer.interface";
import type {
  DocumentDetailDTO,
  DocumentDTO,
  DocumentListItemDTO,
  DocumentListSourceItem,
  Role,
  VersionDTO,
  VersionSummaryDTO,
} from "@/domain/types";
import type { IDocumentRepository } from "@/domain/repositories/document.repository.interface";
import type { IVersionRepository } from "@/domain/repositories/version.repository.interface";
import { extractExcerpt } from "@/services/utils/excerpt.util";

const MAX_TITLE_LENGTH = 120;
const MAX_SUMMARY_LENGTH = 200;

function toListItem(source: DocumentListSourceItem): DocumentListItemDTO {
  const { content, ...rest } = source;
  return {
    ...rest,
    excerpt: extractExcerpt(content, 120),
  };
}

function normalizeTags(rawTags: string[]): string[] {
  return Array.from(
    new Set(
      rawTags
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t.length > 0 && t.length <= 24)
    )
  ).slice(0, 8);
}

export class DocumentService {
  constructor(
    private readonly documentRepo: IDocumentRepository,
    private readonly versionRepo: IVersionRepository,
    private readonly sanitizer: IContentSanitizer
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
    trashed: DocumentListItemDTO[];
  }> {
    const [ownedSources, sharedSources, trashedSources] = await Promise.all([
      this.documentRepo.findOwnedByUser(userId),
      this.documentRepo.findSharedWithUser(userId),
      this.documentRepo.findTrashedByUser(userId),
    ]);
    return {
      owned: ownedSources.map(toListItem),
      shared: sharedSources.map(toListItem),
      trashed: trashedSources.map(toListItem),
    };
  }

  async create(input: {
    userId: string;
    title?: string;
    content?: string;
    summary?: string;
    folderId?: string | null;
    tags?: string[];
  }): Promise<DocumentListItemDTO & { content: string }> {
    const title = input.title?.trim() || "Untitled Document";
    if (title.length > MAX_TITLE_LENGTH) {
      throw new ValidationError(
        `Title must be ${MAX_TITLE_LENGTH} characters or fewer`
      );
    }

    const content = this.sanitizer.sanitize(input.content ?? "<p></p>");
    const summary = (input.summary?.trim() || "Initial version").slice(
      0,
      MAX_SUMMARY_LENGTH
    );

    const cleanTags = normalizeTags(input.tags ?? []);

    const created = await this.documentRepo.createWithInitialVersion({
      title,
      content,
      ownerId: input.userId,
      summary,
      folderId: input.folderId ?? null,
      tags: cleanTags,
    });

    return {
      ...toListItem(created),
      content: created.content,
    };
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
    pageSetup?: Partial<DocumentPageSetup>;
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

    let nextTitle = existing.title;
    if (input.title !== undefined) {
      const trimmedTitle = input.title.trim();
      if (!trimmedTitle) {
        throw new ValidationError("Title cannot be empty");
      }
      if (trimmedTitle.length > MAX_TITLE_LENGTH) {
        throw new ValidationError(
          `Title must be ${MAX_TITLE_LENGTH} characters or fewer`
        );
      }
      nextTitle = trimmedTitle;
    }

    const nextContent =
      input.content !== undefined
        ? this.sanitizer.sanitize(input.content)
        : existing.content;

    const nextPageSetupJson =
      input.pageSetup !== undefined
        ? JSON.stringify(
            sanitizePageSetup({
              ...(existing.pageSetup ?? {}),
              ...input.pageSetup,
            })
          )
        : undefined;

    const updatedDoc = await this.documentRepo.update(input.documentId, {
      title: nextTitle,
      content: nextContent,
      ...(nextPageSetupJson !== undefined
        ? { pageSetupJson: nextPageSetupJson }
        : {}),
    });

    let createdVersion: VersionDTO | null = null;
    if (input.createSnapshot === true) {
      const summary = (input.summary?.trim() || "Saved changes").slice(
        0,
        MAX_SUMMARY_LENGTH
      );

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

  async updateWorkspaceMetadata(input: {
    documentId: string;
    userId: string;
    isStarred?: boolean;
    folderId?: string | null;
    tags?: string[];
    restore?: boolean;
  }): Promise<DocumentDTO> {
    const role = await this.resolveRoleOrThrow(input.documentId, input.userId);
    if (
      input.folderId !== undefined ||
      input.tags !== undefined ||
      input.restore === true
    ) {
      assertCanDelete(role);
    }

    const cleanTags =
      input.tags !== undefined ? normalizeTags(input.tags) : undefined;

    return this.documentRepo.updateMetadata(input.documentId, {
      ...(input.isStarred !== undefined ? { isStarred: input.isStarred } : {}),
      ...(input.folderId !== undefined ? { folderId: input.folderId } : {}),
      ...(cleanTags !== undefined ? { tags: cleanTags } : {}),
      ...(input.restore === true ? { deletedAt: null } : {}),
    });
  }

  async moveToTrash(documentId: string, userId: string): Promise<DocumentDTO> {
    const role = await this.resolveRoleOrThrow(documentId, userId);
    assertCanDelete(role);
    return this.documentRepo.updateMetadata(documentId, {
      deletedAt: new Date(),
    });
  }

  async delete(documentId: string, userId: string): Promise<void> {
    const role = await this.resolveRoleOrThrow(documentId, userId);
    assertCanDelete(role);
    await this.documentRepo.delete(documentId);
  }

  async listVersions(
    documentId: string,
    userId: string,
    limit = 200
  ): Promise<VersionSummaryDTO[]> {
    await this.resolveRoleOrThrow(documentId, userId);
    const boundedLimit = Math.max(1, Math.min(500, Math.floor(limit)));
    return this.versionRepo.findSummariesByDocumentId(documentId, boundedLimit);
  }

  async getVersion(
    documentId: string,
    versionId: string,
    userId: string
  ): Promise<VersionDTO> {
    await this.resolveRoleOrThrow(documentId, userId);
    const version = await this.versionRepo.findByIdForDocument(
      versionId,
      documentId
    );
    if (!version) {
      throw new NotFoundError("Version not found for this document");
    }
    return version;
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

    const [currentDoc, version] = await Promise.all([
      this.documentRepo.findById(input.documentId),
      this.versionRepo.findByIdForDocument(input.versionId, input.documentId),
    ]);

    if (!currentDoc) {
      throw new NotFoundError("Document not found");
    }
    if (!version) {
      throw new NotFoundError("Version not found for this document");
    }

    // Preserve the current state as its own version before restoring (non-destructive)
    const preRestoreSnapshot = await this.versionRepo.create({
      documentId: input.documentId,
      title: currentDoc.title,
      content: currentDoc.content,
      createdById: input.userId,
      summary: "Before restore",
    });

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
      createdAt: new Date(
        Math.max(Date.now(), preRestoreSnapshot.createdAt.getTime() + 1)
      ),
    });

    return { document: updatedDoc, restoredVersion };
  }
}
