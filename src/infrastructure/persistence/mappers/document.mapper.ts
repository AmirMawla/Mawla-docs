import { parsePageSetupJson } from "@/domain/page-setup";
import type {
  DocumentDetailDTO,
  DocumentDTO,
  DocumentListSourceItem,
  Role,
} from "@/domain/types";
import type {
  LinkAccess as PrismaLinkAccess,
  Role as PrismaRole,
} from "../../../../prisma/generated/client/client";
import {
  mapCommentToDTO,
  type RawPrismaComment,
} from "@/infrastructure/persistence/mappers/comment.mapper";
import {
  mapShareToDTO,
  toDomainLinkAccess,
  toDomainShareRole,
  type RawPrismaShare,
} from "@/infrastructure/persistence/mappers/share.mapper";
import {
  mapUserToDTO,
  type RawPrismaUser,
} from "@/infrastructure/persistence/mappers/user.mapper";
import {
  mapVersionToDTO,
  type RawPrismaVersion,
} from "@/infrastructure/persistence/mappers/version.mapper";

export interface RawPrismaDocument {
  id: string;
  title: string;
  content: string;
  pageSetupJson?: string | null;
  linkAccess?: PrismaLinkAccess;
  linkRole?: PrismaRole;
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
  owner: RawPrismaUser;
}

export interface RawPrismaDocumentListItem {
  id: string;
  title: string;
  content: string;
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
  owner: RawPrismaUser;
  _count: {
    shares: number;
    comments: number;
    versions: number;
  };
}

export interface RawPrismaDocumentDetail extends RawPrismaDocument {
  shares: RawPrismaShare[];
  comments: RawPrismaComment[];
  versions: RawPrismaVersion[];
}

export function mapDocumentToDTO(raw: RawPrismaDocument): DocumentDTO {
  return {
    id: raw.id,
    title: raw.title,
    content: raw.content,
    pageSetup: parsePageSetupJson(raw.pageSetupJson),
    linkAccess: toDomainLinkAccess(raw.linkAccess),
    linkRole: raw.linkRole ? toDomainShareRole(raw.linkRole) : "VIEWER",
    ownerId: raw.ownerId,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    owner: mapUserToDTO(raw.owner),
  };
}

export function mapDocumentListItemToDTO(
  raw: RawPrismaDocumentListItem,
  role: Role
): DocumentListSourceItem {
  return {
    id: raw.id,
    title: raw.title,
    content: raw.content,
    ownerId: raw.ownerId,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    owner: mapUserToDTO(raw.owner),
    shareCount: raw._count.shares,
    commentCount: raw._count.comments,
    versionCount: raw._count.versions,
    role,
  };
}

export function mapDocumentDetailToDTO(
  raw: RawPrismaDocumentDetail
): DocumentDetailDTO {
  return {
    ...mapDocumentToDTO(raw),
    shares: raw.shares.map(mapShareToDTO),
    comments: raw.comments.map(mapCommentToDTO),
    versions: raw.versions.map(mapVersionToDTO),
  };
}
