import type {
  DocumentDetailDTO,
  DocumentDTO,
  DocumentListSourceItem,
  LinkAccess,
  Role,
  ShareRole,
} from "@/domain/types";

export interface IDocumentRepository {
  findOwnedByUser(userId: string): Promise<DocumentListSourceItem[]>;
  findSharedWithUser(userId: string): Promise<DocumentListSourceItem[]>;
  findTrashedByUser(userId: string): Promise<DocumentListSourceItem[]>;
  findById(id: string): Promise<DocumentDTO | null>;
  findDetailById(id: string): Promise<DocumentDetailDTO | null>;
  getUserRole(
    documentId: string,
    userId: string
  ): Promise<{ exists: boolean; role: Role | null }>;
  createWithInitialVersion(input: {
    title: string;
    content: string;
    ownerId: string;
    summary: string;
    folderId?: string | null;
    tags?: string[];
  }): Promise<DocumentListSourceItem>;
  update(
    id: string,
    data: { title?: string; content?: string; pageSetupJson?: string | null }
  ): Promise<DocumentDTO>;
  updateMetadata(
    id: string,
    data: {
      isStarred?: boolean;
      folderId?: string | null;
      tags?: string[];
      deletedAt?: Date | null;
    }
  ): Promise<DocumentDTO>;
  updateLinkAccess(
    id: string,
    input: { linkAccess: LinkAccess; linkRole: ShareRole }
  ): Promise<DocumentDTO>;
  transferOwnership(input: {
    documentId: string;
    currentOwnerId: string;
    newOwnerId: string;
  }): Promise<DocumentDetailDTO>;
  delete(id: string): Promise<void>;
}
