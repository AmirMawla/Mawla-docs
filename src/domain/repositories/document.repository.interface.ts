import type {
  DocumentDetailDTO,
  DocumentDTO,
  DocumentListSourceItem,
  Role,
} from "@/domain/types";

export interface IDocumentRepository {
  findOwnedByUser(userId: string): Promise<DocumentListSourceItem[]>;
  findSharedWithUser(userId: string): Promise<DocumentListSourceItem[]>;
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
  }): Promise<DocumentListSourceItem>;
  update(
    id: string,
    data: { title?: string; content?: string; pageSetupJson?: string | null }
  ): Promise<DocumentDTO>;
  delete(id: string): Promise<void>;
}
