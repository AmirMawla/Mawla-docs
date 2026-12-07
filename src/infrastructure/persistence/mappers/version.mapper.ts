import type { VersionDTO } from "@/domain/types";
import {
  mapUserToDTO,
  type RawPrismaUser,
} from "@/infrastructure/persistence/mappers/user.mapper";

export interface RawPrismaVersion {
  id: string;
  documentId: string;
  title: string;
  content: string;
  createdById: string;
  summary: string | null;
  createdAt: Date;
  createdBy: RawPrismaUser;
}

export function mapVersionToDTO(raw: RawPrismaVersion): VersionDTO {
  return {
    id: raw.id,
    documentId: raw.documentId,
    title: raw.title,
    content: raw.content,
    createdById: raw.createdById,
    summary: raw.summary,
    createdAt: raw.createdAt,
    createdBy: mapUserToDTO(raw.createdBy),
  };
}
