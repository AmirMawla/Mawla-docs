import type { ShareDTO, ShareRole } from "@/domain/types";

export interface IShareRepository {
  findByDocumentId(documentId: string): Promise<ShareDTO[]>;
  upsert(input: {
    documentId: string;
    userId: string;
    role: ShareRole;
  }): Promise<ShareDTO>;
  deleteByDocumentAndUser(
    documentId: string,
    userId: string
  ): Promise<boolean>;
}
