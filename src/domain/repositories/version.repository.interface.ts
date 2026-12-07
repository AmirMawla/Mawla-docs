import type { VersionDTO } from "@/domain/types";

export interface IVersionRepository {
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
  }): Promise<VersionDTO>;
}
