import type { FolderDTO } from "@/domain/types";

export interface RawPrismaFolder {
  id: string;
  name: string;
  ownerId: string;
  parentId: string | null;
  createdAt: Date;
  updatedAt: Date;
  _count?: {
    documents: number;
  };
}

export function mapFolderToDTO(raw: RawPrismaFolder): FolderDTO {
  return {
    id: raw.id,
    name: raw.name,
    ownerId: raw.ownerId,
    parentId: raw.parentId,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    documentCount: raw._count?.documents ?? 0,
  };
}
