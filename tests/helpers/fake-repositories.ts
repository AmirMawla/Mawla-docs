import type { ICommentRepository } from "@/domain/repositories/comment.repository.interface";
import type { IDocumentImageRepository } from "@/domain/repositories/document-image.repository.interface";
import type { IDocumentRepository } from "@/domain/repositories/document.repository.interface";
import type { IFolderRepository } from "@/domain/repositories/folder.repository.interface";
import type { IHealthRepository } from "@/domain/repositories/health.repository.interface";
import type { IPasswordResetTokenRepository } from "@/domain/repositories/password-reset-token.repository.interface";
import type { IPresenceRepository } from "@/domain/repositories/presence.repository.interface";
import type { IShareRepository } from "@/domain/repositories/share.repository.interface";
import type { IUserRepository } from "@/domain/repositories/user.repository.interface";
import type { IVersionRepository } from "@/domain/repositories/version.repository.interface";
import type { IEmailQueuePublisher } from "@/domain/services/email-queue.interface";
import type {
  IImageStorageService,
  ImageTransformOptions,
  ImageUploadResult,
} from "@/domain/services/image-storage.interface";
import type {
  AuthUserDTO,
  CommentDTO,
  DocumentDetailDTO,
  DocumentDTO,
  DocumentImageDTO,
  DocumentListSourceItem,
  FolderDTO,
  LinkAccess,
  PasswordResetTokenDTO,
  PresenceDTO,
  Role,
  ShareDTO,
  ShareRole,
  UserDTO,
  UserProfileDTO,
  VersionDTO,
  VersionSummaryDTO,
} from "@/domain/types";
import { SanitizeHtmlContentSanitizer } from "@/infrastructure/security/sanitize-html.sanitizer";
import { AiAssistantService } from "@/services/ai-assistant.service";
import { AuthService } from "@/services/auth.service";
import { CollaborationService } from "@/services/collaboration.service";
import { DocumentService } from "@/services/document.service";
import { FolderService } from "@/services/folder.service";
import { HealthService } from "@/services/health.service";
import { ImportService } from "@/services/import.service";
import { MediaService } from "@/services/media.service";
import { DocxFileParser } from "@/services/parsers/docx-file.parser";
import { FileParserRegistry } from "@/services/parsers/file-parser.registry";
import { HtmlFileParser } from "@/services/parsers/html-file.parser";
import { MarkdownFileParser } from "@/services/parsers/markdown-file.parser";
import { PlainTextFileParser } from "@/services/parsers/plain-text-file.parser";
import { ProfileService } from "@/services/profile.service";
import { ShareService } from "@/services/share.service";
import { UserService } from "@/services/user.service";
import { TEST_USERS } from "./builders";

interface StoredDocument {
  id: string;
  title: string;
  content: string;
  pageSetupJson?: string | null;
  linkAccess?: LinkAccess;
  linkRole?: ShareRole;
  folderId?: string | null;
  isStarred?: boolean;
  deletedAt?: Date | null;
  tags?: string[];
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
}

interface StoredShare {
  id: string;
  documentId: string;
  userId: string;
  role: ShareRole;
  createdAt: Date;
}

interface StoredPresence {
  documentId: string;
  userId: string;
  lastSeenAt: Date;
}

export class InMemoryStore {
  users: UserDTO[] = [TEST_USERS.amir, TEST_USERS.sara, TEST_USERS.omar];
  passwordHashes = new Map<string, string | null>();
  imageFileIds = new Map<string, string | null>();
  resetTokens: PasswordResetTokenDTO[] = [];
  documents: StoredDocument[] = [];
  folders: FolderDTO[] = [];
  documentImages: DocumentImageDTO[] = [];
  shares: StoredShare[] = [];
  versions: VersionDTO[] = [];
  comments: CommentDTO[] = [];
  presence: StoredPresence[] = [];
  dbHealthy = true;
  private seq = 1;

  nextId(prefix: string): string {
    return `${prefix}_${this.seq++}`;
  }

  getUserOrThrow(userId: string): UserDTO {
    const user = this.users.find((u) => u.id === userId);
    if (!user) throw new Error(`Missing user ${userId}`);
    return user;
  }
}

export class FakeUserRepository implements IUserRepository {
  constructor(private readonly store: InMemoryStore) {}

  async findById(id: string): Promise<UserDTO | null> {
    return this.store.users.find((u) => u.id === id) ?? null;
  }

  async findProfileById(id: string): Promise<UserProfileDTO | null> {
    const user = await this.findById(id);
    if (!user) return null;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarColor: user.avatarColor,
      image: user.image ?? null,
      imageFileId: this.store.imageFileIds.get(user.id) ?? null,
      hasPassword: Boolean(this.store.passwordHashes.get(user.id)),
      createdAt: new Date("2026-12-07T10:00:00.000Z"),
    };
  }

  async findAuthById(id: string): Promise<AuthUserDTO | null> {
    const user = await this.findById(id);
    if (!user) return null;
    return {
      ...user,
      passwordHash: this.store.passwordHashes.get(user.id) ?? null,
      emailVerified: null,
      imageFileId: this.store.imageFileIds.get(user.id) ?? null,
    };
  }

  async findByEmail(email: string): Promise<UserDTO | null> {
    return (
      this.store.users.find(
        (u) => u.email.toLowerCase() === email.trim().toLowerCase()
      ) ?? null
    );
  }

  async findAuthByEmail(email: string): Promise<AuthUserDTO | null> {
    const user = await this.findByEmail(email);
    if (!user) return null;
    return {
      ...user,
      passwordHash: this.store.passwordHashes.get(user.id) ?? null,
      emailVerified: null,
      imageFileId: this.store.imageFileIds.get(user.id) ?? null,
    };
  }

  async findAll(): Promise<UserDTO[]> {
    return [...this.store.users].sort((a, b) => a.name.localeCompare(b.name));
  }

  async searchByQuery(query: string, limit = 10): Promise<UserDTO[]> {
    const trimmed = query.trim().toLowerCase();
    const safeLimit = Math.min(Math.max(limit, 1), 20);
    return [...this.store.users]
      .filter((u) => {
        if (!trimmed) return true;
        return (
          u.name.toLowerCase().includes(trimmed) ||
          u.email.toLowerCase().includes(trimmed)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, safeLimit);
  }

  async createWithPassword(input: {
    name: string;
    email: string;
    passwordHash: string;
    avatarColor: string;
  }): Promise<UserDTO> {
    const user: UserDTO = {
      id: this.store.nextId("usr"),
      name: input.name,
      email: input.email.trim().toLowerCase(),
      avatarColor: input.avatarColor,
      image: "/avatars/default-user.svg",
    };
    this.store.users.push(user);
    this.store.passwordHashes.set(user.id, input.passwordHash);
    return user;
  }

  async updateProfile(
    userId: string,
    input: { name?: string }
  ): Promise<UserDTO> {
    const idx = this.store.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error(`Missing user ${userId}`);
    const updated: UserDTO = {
      ...this.store.users[idx],
      ...(input.name !== undefined ? { name: input.name } : {}),
    };
    this.store.users[idx] = updated;
    return updated;
  }

  async updateProfilePicture(
    userId: string,
    input: { image: string | null; imageFileId: string | null }
  ): Promise<UserDTO> {
    const idx = this.store.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error(`Missing user ${userId}`);
    const updated: UserDTO = {
      ...this.store.users[idx],
      image: input.image,
    };
    this.store.users[idx] = updated;
    this.store.imageFileIds.set(userId, input.imageFileId);
    return updated;
  }

  async updatePasswordHash(
    userId: string,
    passwordHash: string
  ): Promise<void> {
    this.store.passwordHashes.set(userId, passwordHash);
  }
}

export class FakeDocumentImageRepository
  implements IDocumentImageRepository
{
  constructor(private readonly store: InMemoryStore) {}

  async create(input: {
    documentId: string;
    url: string;
    fileId: string;
    createdById: string;
  }): Promise<DocumentImageDTO> {
    const record: DocumentImageDTO = {
      id: this.store.nextId("img"),
      documentId: input.documentId,
      url: input.url,
      fileId: input.fileId,
      thumbnailUrl: input.url,
      createdById: input.createdById,
      createdAt: new Date(),
    };
    this.store.documentImages.push(record);
    return record;
  }

  async findByDocumentId(documentId: string): Promise<DocumentImageDTO[]> {
    return this.store.documentImages.filter((i) => i.documentId === documentId);
  }

  async findByDocumentAndFileId(
    documentId: string,
    fileId: string
  ): Promise<DocumentImageDTO | null> {
    return (
      this.store.documentImages.find(
        (i) => i.documentId === documentId && i.fileId === fileId
      ) ?? null
    );
  }

  async deleteById(id: string): Promise<void> {
    this.store.documentImages = this.store.documentImages.filter(
      (i) => i.id !== id
    );
  }
}

export class FakeImageStorageService implements IImageStorageService {
  uploads: Array<{ fileName: string; folder: string; fileId: string; url: string }> =
    [];
  deletedFileIds: string[] = [];
  private seq = 1;

  isConfigured(): boolean {
    return true;
  }

  async uploadImage(input: {
    buffer: Buffer;
    fileName: string;
    folder: string;
  }): Promise<ImageUploadResult> {
    const id = `ik_file_${this.seq++}`;
    const url = `https://ik.imagekit.io/demo/${input.folder}/${id}_${input.fileName}`;
    this.uploads.push({
      fileName: input.fileName,
      folder: input.folder,
      fileId: id,
      url,
    });
    return {
      url,
      fileId: id,
      thumbnailUrl: this.getThumbnailUrl(url),
    };
  }

  async deleteImage(fileId: string): Promise<void> {
    this.deletedFileIds.push(fileId);
  }

  getOptimizedUrl(url: string, options: ImageTransformOptions = {}): string {
    const parts: string[] = [];
    if (options.width) parts.push(`w-${options.width}`);
    if (options.height) parts.push(`h-${options.height}`);
    if (options.quality) parts.push(`q-${options.quality}`);
    if (options.format) parts.push(`f-${options.format}`);
    parts.push("pr-true");
    return `${url}?tr=${parts.join(",")}`;
  }

  getThumbnailUrl(url: string): string {
    return this.getOptimizedUrl(url, {
      width: 200,
      height: 200,
      quality: 80,
      format: "auto",
    });
  }
}

export class FakePasswordResetTokenRepository
  implements IPasswordResetTokenRepository
{
  constructor(private readonly store: InMemoryStore) {}

  async create(input: {
    email: string;
    token: string;
    expires: Date;
  }): Promise<PasswordResetTokenDTO> {
    const record: PasswordResetTokenDTO = {
      id: this.store.nextId("prt"),
      email: input.email.trim().toLowerCase(),
      token: input.token,
      expires: input.expires,
      createdAt: new Date(),
    };
    this.store.resetTokens.push(record);
    return record;
  }

  async findByToken(tokenHash: string): Promise<PasswordResetTokenDTO | null> {
    return (
      this.store.resetTokens.find((item) => item.token === tokenHash) ?? null
    );
  }

  async deleteById(id: string): Promise<void> {
    this.store.resetTokens = this.store.resetTokens.filter(
      (item) => item.id !== id
    );
  }

  async deleteByEmail(email: string): Promise<void> {
    const normalized = email.trim().toLowerCase();
    this.store.resetTokens = this.store.resetTokens.filter(
      (item) => item.email.toLowerCase() !== normalized
    );
  }
}

export class FakeEmailQueuePublisher implements IEmailQueuePublisher {
  welcomeEmails: Array<{ to: string; name: string }> = [];
  resetEmails: Array<{ to: string; resetLink: string }> = [];
  sharedEmails: Array<{
    to: string;
    recipientName: string;
    sharedByName: string;
    documentTitle: string;
    documentUrl: string;
    role: ShareRole;
  }> = [];

  async publishWelcomeEmail(input: { to: string; name: string }): Promise<void> {
    this.welcomeEmails.push(input);
  }

  async publishPasswordResetEmail(input: {
    to: string;
    resetLink: string;
  }): Promise<void> {
    this.resetEmails.push(input);
  }

  async publishDocumentSharedEmail(input: {
    to: string;
    recipientName: string;
    sharedByName: string;
    documentTitle: string;
    documentUrl: string;
    role: ShareRole;
  }): Promise<void> {
    this.sharedEmails.push(input);
  }
}

export class FakeDocumentRepository implements IDocumentRepository {
  constructor(private readonly store: InMemoryStore) {}

  private toListSource(
    doc: StoredDocument,
    role: Role
  ): DocumentListSourceItem {
    return {
      id: doc.id,
      title: doc.title,
      content: doc.content,
      folderId: doc.folderId ?? null,
      isStarred: doc.isStarred ?? false,
      deletedAt: doc.deletedAt ?? null,
      tags: doc.tags ?? [],
      ownerId: doc.ownerId,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      owner: this.store.getUserOrThrow(doc.ownerId),
      shareCount: this.store.shares.filter((s) => s.documentId === doc.id)
        .length,
      commentCount: this.store.comments.filter((c) => c.documentId === doc.id)
        .length,
      versionCount: this.store.versions.filter((v) => v.documentId === doc.id)
        .length,
      role,
    };
  }

  async findOwnedByUser(userId: string): Promise<DocumentListSourceItem[]> {
    return this.store.documents
      .filter((d) => d.ownerId === userId && !d.deletedAt)
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .map((d) => this.toListSource(d, "OWNER"));
  }

  async findSharedWithUser(userId: string): Promise<DocumentListSourceItem[]> {
    const userShares = this.store.shares.filter((s) => s.userId === userId);
    const items: DocumentListSourceItem[] = [];
    for (const share of userShares) {
      const doc = this.store.documents.find(
        (d) => d.id === share.documentId && !d.deletedAt
      );
      if (doc) {
        items.push(this.toListSource(doc, share.role));
      }
    }
    return items.sort(
      (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()
    );
  }

  async findTrashedByUser(userId: string): Promise<DocumentListSourceItem[]> {
    return this.store.documents
      .filter((d) => d.ownerId === userId && Boolean(d.deletedAt))
      .sort(
        (a, b) =>
          (b.deletedAt?.getTime() ?? 0) - (a.deletedAt?.getTime() ?? 0)
      )
      .map((d) => this.toListSource(d, "OWNER"));
  }

  async findById(id: string): Promise<DocumentDTO | null> {
    const doc = this.store.documents.find((d) => d.id === id);
    if (!doc) return null;
    const { parsePageSetupJson } = await import("@/domain/page-setup");
    return {
      ...doc,
      pageSetup: parsePageSetupJson(doc.pageSetupJson),
      linkAccess: doc.linkAccess ?? "RESTRICTED",
      linkRole: doc.linkRole ?? "VIEWER",
      owner: this.store.getUserOrThrow(doc.ownerId),
    };
  }

  async findDetailById(id: string): Promise<DocumentDetailDTO | null> {
    const doc = this.store.documents.find((d) => d.id === id);
    if (!doc) return null;
    const { parsePageSetupJson } = await import("@/domain/page-setup");

    const shares: ShareDTO[] = this.store.shares
      .filter((s) => s.documentId === id)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((s) => ({ ...s, user: this.store.getUserOrThrow(s.userId) }));

    const comments = this.store.comments
      .filter((c) => c.documentId === id)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

    const versions = this.store.versions
      .filter((v) => v.documentId === id)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return {
      ...doc,
      pageSetup: parsePageSetupJson(doc.pageSetupJson),
      linkAccess: doc.linkAccess ?? "RESTRICTED",
      linkRole: doc.linkRole ?? "VIEWER",
      owner: this.store.getUserOrThrow(doc.ownerId),
      shares,
      comments,
      versions,
    };
  }

  async getUserRole(
    documentId: string,
    userId: string
  ): Promise<{ exists: boolean; role: Role | null }> {
    const doc = this.store.documents.find((d) => d.id === documentId);
    if (!doc) return { exists: false, role: null };
    if (doc.ownerId === userId) return { exists: true, role: "OWNER" };
    const share = this.store.shares.find(
      (s) => s.documentId === documentId && s.userId === userId
    );
    const { resolveHighestRole } = await import("@/domain/policies/document.policy");
    const role = resolveHighestRole(
      share ? share.role : null,
      doc.linkAccess ?? "RESTRICTED",
      doc.linkRole ?? "VIEWER"
    );
    return { exists: true, role };
  }

  async createWithInitialVersion(input: {
    title: string;
    content: string;
    ownerId: string;
    summary: string;
    folderId?: string | null;
    tags?: string[];
  }): Promise<DocumentListSourceItem> {
    const now = new Date();
    const doc: StoredDocument = {
      id: this.store.nextId("doc"),
      title: input.title,
      content: input.content,
      folderId: input.folderId ?? null,
      isStarred: false,
      deletedAt: null,
      tags: input.tags ?? [],
      ownerId: input.ownerId,
      createdAt: now,
      updatedAt: now,
    };
    this.store.documents.push(doc);

    this.store.versions.push({
      id: this.store.nextId("ver"),
      documentId: doc.id,
      title: doc.title,
      content: doc.content,
      createdById: input.ownerId,
      summary: input.summary,
      createdAt: now,
      createdBy: this.store.getUserOrThrow(input.ownerId),
    });

    return this.toListSource(doc, "OWNER");
  }

  async update(
    id: string,
    data: { title?: string; content?: string; pageSetupJson?: string | null }
  ): Promise<DocumentDTO> {
    const doc = this.store.documents.find((d) => d.id === id);
    if (!doc) throw new Error(`Missing document ${id}`);
    if (data.title !== undefined) doc.title = data.title;
    if (data.content !== undefined) doc.content = data.content;
    if (data.pageSetupJson !== undefined) doc.pageSetupJson = data.pageSetupJson;
    doc.updatedAt = new Date();
    const { parsePageSetupJson } = await import("@/domain/page-setup");
    return {
      ...doc,
      pageSetup: parsePageSetupJson(doc.pageSetupJson),
      linkAccess: doc.linkAccess ?? "RESTRICTED",
      linkRole: doc.linkRole ?? "VIEWER",
      owner: this.store.getUserOrThrow(doc.ownerId),
    };
  }

  async updateMetadata(
    id: string,
    data: {
      isStarred?: boolean;
      folderId?: string | null;
      tags?: string[];
      deletedAt?: Date | null;
    }
  ): Promise<DocumentDTO> {
    const doc = this.store.documents.find((d) => d.id === id);
    if (!doc) throw new Error(`Missing document ${id}`);
    if (data.isStarred !== undefined) doc.isStarred = data.isStarred;
    if (data.folderId !== undefined) doc.folderId = data.folderId;
    if (data.tags !== undefined) doc.tags = data.tags;
    if (data.deletedAt !== undefined) doc.deletedAt = data.deletedAt;
    doc.updatedAt = new Date();
    const { parsePageSetupJson } = await import("@/domain/page-setup");
    return {
      ...doc,
      pageSetup: parsePageSetupJson(doc.pageSetupJson),
      owner: this.store.getUserOrThrow(doc.ownerId),
    };
  }

  async updateLinkAccess(
    id: string,
    input: { linkAccess: LinkAccess; linkRole: ShareRole }
  ): Promise<DocumentDTO> {
    const doc = this.store.documents.find((d) => d.id === id);
    if (!doc) throw new Error(`Missing document ${id}`);
    doc.linkAccess = input.linkAccess;
    doc.linkRole = input.linkRole;
    doc.updatedAt = new Date();
    const { parsePageSetupJson } = await import("@/domain/page-setup");
    return {
      ...doc,
      pageSetup: parsePageSetupJson(doc.pageSetupJson),
      linkAccess: doc.linkAccess,
      linkRole: doc.linkRole,
      owner: this.store.getUserOrThrow(doc.ownerId),
    };
  }

  async transferOwnership(input: {
    documentId: string;
    currentOwnerId: string;
    newOwnerId: string;
  }): Promise<DocumentDetailDTO> {
    const doc = this.store.documents.find((d) => d.id === input.documentId);
    if (!doc) throw new Error(`Missing document ${input.documentId}`);
    doc.ownerId = input.newOwnerId;
    doc.updatedAt = new Date();
    this.store.shares = this.store.shares.filter(
      (s) => !(s.documentId === input.documentId && s.userId === input.newOwnerId)
    );
    this.store.shares.push({
      id: this.store.nextId("shr"),
      documentId: input.documentId,
      userId: input.currentOwnerId,
      role: "EDITOR",
      createdAt: new Date(),
    });
    const detail = await this.findDetailById(input.documentId);
    if (!detail) throw new Error(`Missing document ${input.documentId}`);
    return detail;
  }

  async delete(id: string): Promise<void> {
    this.store.documents = this.store.documents.filter((d) => d.id !== id);
    this.store.shares = this.store.shares.filter((s) => s.documentId !== id);
    this.store.versions = this.store.versions.filter(
      (v) => v.documentId !== id
    );
    this.store.comments = this.store.comments.filter(
      (c) => c.documentId !== id
    );
    this.store.presence = this.store.presence.filter(
      (p) => p.documentId !== id
    );
  }
}

export class FakeShareRepository implements IShareRepository {
  constructor(private readonly store: InMemoryStore) {}

  async findByDocumentId(documentId: string): Promise<ShareDTO[]> {
    return this.store.shares
      .filter((s) => s.documentId === documentId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((s) => ({ ...s, user: this.store.getUserOrThrow(s.userId) }));
  }

  async upsert(input: {
    documentId: string;
    userId: string;
    role: ShareRole;
  }): Promise<ShareDTO> {
    const existing = this.store.shares.find(
      (s) =>
        s.documentId === input.documentId && s.userId === input.userId
    );
    if (existing) {
      existing.role = input.role;
      return {
        ...existing,
        user: this.store.getUserOrThrow(existing.userId),
      };
    }
    const created: StoredShare = {
      id: this.store.nextId("share"),
      documentId: input.documentId,
      userId: input.userId,
      role: input.role,
      createdAt: new Date(),
    };
    this.store.shares.push(created);
    return { ...created, user: this.store.getUserOrThrow(created.userId) };
  }

  async deleteByDocumentAndUser(
    documentId: string,
    userId: string
  ): Promise<boolean> {
    const before = this.store.shares.length;
    this.store.shares = this.store.shares.filter(
      (s) => !(s.documentId === documentId && s.userId === userId)
    );
    return this.store.shares.length < before;
  }
}

export class FakeVersionRepository implements IVersionRepository {
  constructor(private readonly store: InMemoryStore) {}

  async findSummariesByDocumentId(
    documentId: string,
    limit = 50
  ): Promise<VersionSummaryDTO[]> {
    return this.store.versions
      .filter((v) => v.documentId === documentId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit)
      .map(({ content: _omit, ...summary }) => {
        void _omit;
        return summary;
      });
  }

  async findByIdForDocument(
    versionId: string,
    documentId: string
  ): Promise<VersionDTO | null> {
    return (
      this.store.versions.find(
        (v) => v.id === versionId && v.documentId === documentId
      ) ?? null
    );
  }

  async create(input: {
    documentId: string;
    title: string;
    content: string;
    createdById: string;
    summary: string;
    createdAt?: Date;
  }): Promise<VersionDTO> {
    const version: VersionDTO = {
      id: this.store.nextId("ver"),
      documentId: input.documentId,
      title: input.title,
      content: input.content,
      createdById: input.createdById,
      summary: input.summary,
      createdAt: input.createdAt ?? new Date(),
      createdBy: this.store.getUserOrThrow(input.createdById),
    };
    this.store.versions.push(version);
    return version;
  }
}

export class FakeCommentRepository implements ICommentRepository {
  constructor(private readonly store: InMemoryStore) {}

  async findByDocumentId(documentId: string): Promise<CommentDTO[]> {
    return this.store.comments
      .filter((c) => c.documentId === documentId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  async create(input: {
    documentId: string;
    authorId: string;
    body: string;
    parentId?: string | null;
    anchorText?: string | null;
  }): Promise<CommentDTO> {
    const comment: CommentDTO = {
      id: this.store.nextId("cmt"),
      documentId: input.documentId,
      authorId: input.authorId,
      parentId: input.parentId ?? null,
      anchorText: input.anchorText ?? null,
      body: input.body,
      resolved: false,
      createdAt: new Date(),
      author: this.store.getUserOrThrow(input.authorId),
    };
    this.store.comments.push(comment);
    return comment;
  }

  async findByIdForDocument(
    commentId: string,
    documentId: string
  ): Promise<CommentDTO | null> {
    return (
      this.store.comments.find(
        (c) => c.id === commentId && c.documentId === documentId
      ) ?? null
    );
  }

  async updateResolved(
    commentId: string,
    resolved: boolean
  ): Promise<CommentDTO> {
    const comment = this.store.comments.find((c) => c.id === commentId);
    if (!comment) throw new Error(`Missing comment ${commentId}`);
    comment.resolved = resolved;
    return comment;
  }
}

export class FakePresenceRepository implements IPresenceRepository {
  constructor(private readonly store: InMemoryStore) {}

  async upsertHeartbeat(
    documentId: string,
    userId: string,
    now: Date
  ): Promise<void> {
    const existing = this.store.presence.find(
      (p) => p.documentId === documentId && p.userId === userId
    );
    if (existing) {
      existing.lastSeenAt = now;
    } else {
      this.store.presence.push({ documentId, userId, lastSeenAt: now });
    }
  }

  async findActiveCollaborators(
    documentId: string,
    since: Date
  ): Promise<PresenceDTO[]> {
    return this.store.presence
      .filter(
        (p) =>
          p.documentId === documentId &&
          p.lastSeenAt.getTime() >= since.getTime()
      )
      .sort((a, b) => b.lastSeenAt.getTime() - a.lastSeenAt.getTime())
      .map((p) => ({
        ...this.store.getUserOrThrow(p.userId),
        lastSeenAt: p.lastSeenAt,
      }));
  }
}

export class FakeFolderRepository implements IFolderRepository {
  constructor(private readonly store: InMemoryStore) {}

  async findByOwner(ownerId: string): Promise<FolderDTO[]> {
    return this.store.folders
      .filter((f) => f.ownerId === ownerId)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((f) => ({
        ...f,
        documentCount: this.store.documents.filter(
          (d) => d.folderId === f.id && !d.deletedAt
        ).length,
      }));
  }

  async findById(id: string): Promise<FolderDTO | null> {
    return this.store.folders.find((f) => f.id === id) ?? null;
  }

  async create(input: {
    name: string;
    ownerId: string;
    parentId?: string | null;
  }): Promise<FolderDTO> {
    const now = new Date();
    const folder: FolderDTO = {
      id: this.store.nextId("fld"),
      name: input.name,
      ownerId: input.ownerId,
      parentId: input.parentId ?? null,
      createdAt: now,
      updatedAt: now,
      documentCount: 0,
    };
    this.store.folders.push(folder);
    return folder;
  }

  async rename(id: string, name: string): Promise<FolderDTO> {
    const folder = this.store.folders.find((f) => f.id === id);
    if (!folder) throw new Error(`Missing folder ${id}`);
    folder.name = name;
    folder.updatedAt = new Date();
    return folder;
  }

  async delete(id: string): Promise<void> {
    this.store.folders = this.store.folders.filter((f) => f.id !== id);
    for (const doc of this.store.documents) {
      if (doc.folderId === id) doc.folderId = null;
    }
  }
}

export class FakeHealthRepository implements IHealthRepository {
  constructor(private readonly store: InMemoryStore) {}

  async ping(): Promise<boolean> {
    return this.store.dbHealthy;
  }
}

export function buildServices(store = new InMemoryStore()) {
  const userRepo = new FakeUserRepository(store);
  const resetTokenRepo = new FakePasswordResetTokenRepository(store);
  const emailQueue = new FakeEmailQueuePublisher();
  const imageStorage = new FakeImageStorageService();
  const documentRepo = new FakeDocumentRepository(store);
  const folderRepo = new FakeFolderRepository(store);
  const documentImageRepo = new FakeDocumentImageRepository(store);
  const shareRepo = new FakeShareRepository(store);
  const versionRepo = new FakeVersionRepository(store);
  const commentRepo = new FakeCommentRepository(store);
  const presenceRepo = new FakePresenceRepository(store);
  const healthRepo = new FakeHealthRepository(store);
  const sanitizer = new SanitizeHtmlContentSanitizer();

  const parserRegistry = new FileParserRegistry([
    new DocxFileParser(sanitizer),
    new HtmlFileParser(sanitizer),
    new MarkdownFileParser(sanitizer),
    new PlainTextFileParser(),
  ]);

  const userService = new UserService(userRepo);
  const authService = new AuthService(userRepo, resetTokenRepo, emailQueue);
  const profileService = new ProfileService(userRepo, imageStorage);
  const mediaService = new MediaService(
    documentRepo,
    documentImageRepo,
    imageStorage
  );
  const documentService = new DocumentService(
    documentRepo,
    versionRepo,
    sanitizer
  );
  const folderService = new FolderService(folderRepo);
  const shareService = new ShareService(
    documentRepo,
    shareRepo,
    userRepo,
    emailQueue
  );
  const importService = new ImportService(parserRegistry, documentService);
  const collaborationService = new CollaborationService(
    documentRepo,
    commentRepo,
    presenceRepo
  );
  const healthService = new HealthService(healthRepo);
  const aiAssistantService = new AiAssistantService(sanitizer);

  return {
    store,
    userRepo,
    resetTokenRepo,
    emailQueue,
    imageStorage,
    documentRepo,
    documentImageRepo,
    shareRepo,
    versionRepo,
    commentRepo,
    presenceRepo,
    userService,
    authService,
    profileService,
    mediaService,
    documentService,
    folderService,
    shareService,
    importService,
    collaborationService,
    healthService,
    aiAssistantService,
  };
}
