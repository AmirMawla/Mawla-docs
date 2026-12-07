import type { ShareDTO, ShareRole } from "@/domain/types";
import { Role as PrismaRole } from "../../../../prisma/generated/client/client";
import {
  mapUserToDTO,
  type RawPrismaUser,
} from "@/infrastructure/persistence/mappers/user.mapper";

export function toPrismaShareRole(role: ShareRole): PrismaRole {
  return role === "EDITOR" ? PrismaRole.EDITOR : PrismaRole.VIEWER;
}

export function toDomainShareRole(role: PrismaRole): ShareRole {
  return role === PrismaRole.EDITOR ? "EDITOR" : "VIEWER";
}

export interface RawPrismaShare {
  id: string;
  documentId: string;
  userId: string;
  role: PrismaRole;
  createdAt: Date;
  user: RawPrismaUser;
}

export function mapShareToDTO(raw: RawPrismaShare): ShareDTO {
  return {
    id: raw.id,
    documentId: raw.documentId,
    userId: raw.userId,
    role: toDomainShareRole(raw.role),
    createdAt: raw.createdAt,
    user: mapUserToDTO(raw.user),
  };
}
