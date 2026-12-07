import type { VersionDTO, VersionSummaryDTO } from "@/domain/types";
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

export interface RawPrismaVersionSummary {
  id: string;
  documentId: string;
  title: string;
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

export function mapVersionSummaryToDTO(
  raw: RawPrismaVersionSummary
): VersionSummaryDTO {
  return {
    id: raw.id,
    documentId: raw.documentId,
    title: raw.title,
    createdById: raw.createdById,
    summary: raw.summary,
    createdAt: raw.createdAt,
    createdBy: mapUserToDTO(raw.createdBy),
  };
}
