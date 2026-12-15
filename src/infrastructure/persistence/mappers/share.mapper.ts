import type { LinkAccess, ShareDTO, ShareRole } from "@/domain/types";
import {
  LinkAccess as PrismaLinkAccess,
  Role as PrismaRole,
} from "../../../../prisma/generated/client/client";
import {
  mapUserToDTO,
  type RawPrismaUser,
} from "@/infrastructure/persistence/mappers/user.mapper";

export function toPrismaShareRole(role: ShareRole): PrismaRole {
  if (role === "EDITOR") return PrismaRole.EDITOR;
  if (role === "COMMENTER") return PrismaRole.COMMENTER;
  return PrismaRole.VIEWER;
}

export function toDomainShareRole(role: PrismaRole): ShareRole {
  if (role === PrismaRole.EDITOR) return "EDITOR";
  if (role === PrismaRole.COMMENTER) return "COMMENTER";
  return "VIEWER";
}

export function toPrismaLinkAccess(linkAccess: LinkAccess): PrismaLinkAccess {
  return linkAccess === "ANYONE_WITH_LINK"
    ? PrismaLinkAccess.ANYONE_WITH_LINK
    : PrismaLinkAccess.RESTRICTED;
}

export function toDomainLinkAccess(
  linkAccess?: PrismaLinkAccess | null
): LinkAccess {
  return linkAccess === PrismaLinkAccess.ANYONE_WITH_LINK
    ? "ANYONE_WITH_LINK"
    : "RESTRICTED";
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
