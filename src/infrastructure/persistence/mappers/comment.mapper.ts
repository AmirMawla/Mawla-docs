import type { CommentDTO } from "@/domain/types";
import {
  mapUserToDTO,
  type RawPrismaUser,
} from "@/infrastructure/persistence/mappers/user.mapper";

export interface RawPrismaComment {
  id: string;
  documentId: string;
  authorId: string;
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
    body: raw.body,
    resolved: raw.resolved,
    createdAt: raw.createdAt,
    author: mapUserToDTO(raw.author),
  };
}
