import type { DocumentImageDTO } from "@/domain/types";

export interface IDocumentImageRepository {
  create(input: {
    documentId: string;
    url: string;
    fileId: string;
    createdById: string;
  }): Promise<DocumentImageDTO>;
  findByDocumentId(documentId: string): Promise<DocumentImageDTO[]>;
  findByDocumentAndFileId(
    documentId: string,
    fileId: string
  ): Promise<DocumentImageDTO | null>;
  deleteById(id: string): Promise<void>;
}

