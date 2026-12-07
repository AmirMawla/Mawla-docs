import type { ICommentRepository } from "@/domain/repositories/comment.repository.interface";
import type { IDocumentRepository } from "@/domain/repositories/document.repository.interface";
import type { IHealthRepository } from "@/domain/repositories/health.repository.interface";
import type { IPresenceRepository } from "@/domain/repositories/presence.repository.interface";
import type { IShareRepository } from "@/domain/repositories/share.repository.interface";
import type { IUserRepository } from "@/domain/repositories/user.repository.interface";
import type { IVersionRepository } from "@/domain/repositories/version.repository.interface";
import type {
  CommentDTO,
  DocumentDetailDTO,
  DocumentDTO,
  DocumentListSourceItem,
  PresenceDTO,
  Role,
  ShareDTO,
  ShareRole,
  UserDTO,
  VersionDTO,
  VersionSummaryDTO,
} from "@/domain/types";
import { SanitizeHtmlContentSanitizer } from "@/infrastructure/security/sanitize-html.sanitizer";
import { CollaborationService } from "@/services/collaboration.service";
import { DocumentService } from "@/services/document.service";
import { HealthService } from "@/services/health.service";
import { ImportService } from "@/services/import.service";
import { FileParserRegistry } from "@/services/parsers/file-parser.registry";
import { MarkdownFileParser } from "@/services/parsers/markdown-file.parser";
import { PlainTextFileParser } from "@/services/parsers/plain-text-file.parser";
import { ShareService } from "@/services/share.service";
import { UserService } from "@/services/user.service";
import { TEST_USERS } from "./builders";

interface StoredDocument {
  id: string;
  title: string;
  content: string;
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
  documents: StoredDocument[] = [];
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

  async findByEmail(email: string): Promise<UserDTO | null> {
    return (
      this.store.users.find(
        (u) => u.email.toLowerCase() === email.toLowerCase()
      ) ?? null
    );
  }

  async findAll(): Promise<UserDTO[]> {
    return [...this.store.users].sort((a, b) => a.name.localeCompare(b.name));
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
      .filter((d) => d.ownerId === userId)
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .map((d) => this.toListSource(d, "OWNER"));
  }

  async findSharedWithUser(userId: string): Promise<DocumentListSourceItem[]> {
    const userShares = this.store.shares.filter((s) => s.userId === userId);
    const items: DocumentListSourceItem[] = [];
    for (const share of userShares) {
      const doc = this.store.documents.find((d) => d.id === share.documentId);
      if (doc) {
        items.push(this.toListSource(doc, share.role));
      }
    }
    return items.sort(
      (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()
    );
  }

  async findById(id: string): Promise<DocumentDTO | null> {
    const doc = this.store.documents.find((d) => d.id === id);
    if (!doc) return null;
    return { ...doc, owner: this.store.getUserOrThrow(doc.ownerId) };
  }

  async findDetailById(id: string): Promise<DocumentDetailDTO | null> {
    const doc = this.store.documents.find((d) => d.id === id);
    if (!doc) return null;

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
    return { exists: true, role: share ? share.role : null };
  }

  async createWithInitialVersion(input: {
    title: string;
    content: string;
    ownerId: string;
    summary: string;
  }): Promise<DocumentListSourceItem> {
    const now = new Date();
    const doc: StoredDocument = {
      id: this.store.nextId("doc"),
      title: input.title,
      content: input.content,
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
    data: { title?: string; content?: string }
  ): Promise<DocumentDTO> {
    const doc = this.store.documents.find((d) => d.id === id);
    if (!doc) throw new Error(`Missing document ${id}`);
    if (data.title !== undefined) doc.title = data.title;
    if (data.content !== undefined) doc.content = data.content;
    doc.updatedAt = new Date();
    return { ...doc, owner: this.store.getUserOrThrow(doc.ownerId) };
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
  }): Promise<CommentDTO> {
    const comment: CommentDTO = {
      id: this.store.nextId("cmt"),
      documentId: input.documentId,
      authorId: input.authorId,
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

export class FakeHealthRepository implements IHealthRepository {
  constructor(private readonly store: InMemoryStore) {}

  async ping(): Promise<boolean> {
    return this.store.dbHealthy;
  }
}

export function buildServices(store = new InMemoryStore()) {
  const userRepo = new FakeUserRepository(store);
  const documentRepo = new FakeDocumentRepository(store);
  const shareRepo = new FakeShareRepository(store);
  const versionRepo = new FakeVersionRepository(store);
  const commentRepo = new FakeCommentRepository(store);
  const presenceRepo = new FakePresenceRepository(store);
  const healthRepo = new FakeHealthRepository(store);
  const sanitizer = new SanitizeHtmlContentSanitizer();

  const parserRegistry = new FileParserRegistry([
    new MarkdownFileParser(sanitizer),
    new PlainTextFileParser(),
  ]);

  const userService = new UserService(userRepo);
  const documentService = new DocumentService(
    documentRepo,
    versionRepo,
    sanitizer
  );
  const shareService = new ShareService(documentRepo, shareRepo, userRepo);
  const importService = new ImportService(parserRegistry, documentService);
  const collaborationService = new CollaborationService(
    documentRepo,
    commentRepo,
    presenceRepo
  );
  const healthService = new HealthService(healthRepo);

  return {
    store,
    userRepo,
    documentRepo,
    shareRepo,
    versionRepo,
    commentRepo,
    presenceRepo,
    userService,
    documentService,
    shareService,
    importService,
    collaborationService,
    healthService,
  };
}
