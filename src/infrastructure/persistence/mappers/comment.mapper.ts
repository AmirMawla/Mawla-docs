import type { CommentDTO } from "@/domain/types";
import {
  mapUserToDTO,
  type RawPrismaUser,
} from "@/infrastructure/persistence/mappers/user.mapper";

export interface RawPrismaComment {
  id: string;
  documentId: string;
  authorId: string;
  parentId?: string | null;
  anchorText?: string | null;
  body: string;
  resolved: boolean;
  createdAt: Date;
  author: RawPrismaUser;
}

export function mapCommentToDTO(raw: RawPrismaComment): CommentDTO {
  return {
    id: raw.id,
    documentId: raw.documentId,
    authorId: raw.authorId,
    parentId: raw.parentId ?? null,
    anchorText: raw.anchorText ?? null,
    body: raw.body,
    resolved: raw.resolved,
    createdAt: raw.createdAt,
    author: mapUserToDTO(raw.author),
  };
}
