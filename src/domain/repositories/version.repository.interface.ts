import type { VersionDTO, VersionSummaryDTO } from "@/domain/types";

export interface IVersionRepository {
  findSummariesByDocumentId(
    documentId: string,
    limit?: number
  ): Promise<VersionSummaryDTO[]>;
  findByIdForDocument(
    versionId: string,
    documentId: string
  ): Promise<VersionDTO | null>;
  create(input: {
    documentId: string;
    title: string;
    content: string;
    createdById: string;
    summary: string;
    createdAt?: Date;
  }): Promise<VersionDTO>;
}
