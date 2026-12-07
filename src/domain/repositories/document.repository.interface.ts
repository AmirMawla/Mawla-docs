import type {
  DocumentDetailDTO,
  DocumentDTO,
  DocumentListItemDTO,
  Role,
} from "@/domain/types";

export interface IDocumentRepository {
  findOwnedByUser(userId: string): Promise<DocumentListItemDTO[]>;
  findSharedWithUser(userId: string): Promise<DocumentListItemDTO[]>;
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
  }): Promise<DocumentListItemDTO & { content: string }>;
  update(
    id: string,
    data: { title?: string; content?: string }
  ): Promise<DocumentDTO>;
  delete(id: string): Promise<void>;
}
