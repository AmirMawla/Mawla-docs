import type { DocumentPageSetup } from "@/domain/page-setup";

export type Role = "OWNER" | "EDITOR" | "COMMENTER" | "VIEWER";
export type ShareRole = "EDITOR" | "COMMENTER" | "VIEWER";
export type LinkAccess = "RESTRICTED" | "ANYONE_WITH_LINK";

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  image?: string | null;
}

export interface AuthUserDTO extends UserDTO {
  passwordHash: string | null;
  emailVerified: Date | null;
  imageFileId?: string | null;
}

export interface UserProfileDTO {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  image: string | null;
  imageFileId: string | null;
  hasPassword: boolean;
  createdAt: Date;
}

export interface DocumentImageDTO {
  id: string;
  documentId: string;
  url: string;
  fileId: string;
  thumbnailUrl: string;
  createdById: string;
  createdAt: Date;
}

export interface PasswordResetTokenDTO {
  id: string;
  email: string;
  token: string;
  expires: Date;
  createdAt: Date;
}

export interface FolderDTO {
  id: string;
  name: string;
  ownerId: string;
  parentId: string | null;
  createdAt: Date;
  updatedAt: Date;
  documentCount?: number;
}

export interface DocumentDTO {
  id: string;
  title: string;
  content: string;
  pageSetup?: DocumentPageSetup;
  linkAccess?: LinkAccess;
  linkRole?: ShareRole;
  folderId?: string | null;
  isStarred?: boolean;
  deletedAt?: Date | null;
  tags?: string[];
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
  owner: UserDTO;
}

export interface DocumentListItemDTO {
  id: string;
  title: string;
  excerpt: string;
  folderId?: string | null;
  isStarred?: boolean;
  deletedAt?: Date | null;
  tags?: string[];
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
  owner: UserDTO;
  shareCount: number;
  commentCount: number;
  versionCount: number;
  role: Role;
}

export interface DocumentListSourceItem
  extends Omit<DocumentListItemDTO, "excerpt"> {
  content: string;
}

export interface ShareDTO {
  id: string;
  documentId: string;
  userId: string;
  role: ShareRole;
  createdAt: Date;
  user: UserDTO;
}

export interface VersionDTO {
  id: string;
  documentId: string;
  title: string;
  content: string;
  createdById: string;
  summary: string | null;
  createdAt: Date;
  createdBy: UserDTO;
}

export type VersionSummaryDTO = Omit<VersionDTO, "content">;

export interface CommentDTO {
  id: string;
  documentId: string;
  authorId: string;
  parentId?: string | null;
  anchorText?: string | null;
  body: string;
  resolved: boolean;
  createdAt: Date;
  author: UserDTO;
}

export interface PresenceDTO extends UserDTO {
  lastSeenAt: Date;
}

export interface PresenceHeartbeatDTO {
  collaborators: PresenceDTO[];
  effectiveRole: Role;
}

export interface DocumentDetailDTO extends DocumentDTO {
  shares: ShareDTO[];
  comments: CommentDTO[];
  versions: VersionDTO[];
}

export interface CollabUpdateDTO {
  seq: number;
  clientId: string;
  actorId: string;
  updateBase64: string;
}

export interface CollabAwarenessDTO {
  userId: string;
  clientId: string;
  awarenessBase64: string;
}

export interface CollabSyncInput {
  documentId: string;
  userId: string;
  clientId: string;
  epoch: number;
  sinceSeq: number;
  updateBase64?: string;
  awarenessBase64?: string;
  isSeed?: boolean;
}

export interface CollabSyncResultDTO {
  epoch: number;
  seeded: boolean;
  canSeed: boolean;
  latestSeq: number;
  compactedSeq: number;
  snapshotBase64: string | null;
  updates: CollabUpdateDTO[];
  awareness: CollabAwarenessDTO[];
  collaborators: PresenceDTO[];
  effectiveRole: Role;
  title: string;
  updatedAt: Date;
}
