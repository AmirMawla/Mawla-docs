export type Role = "OWNER" | "EDITOR" | "VIEWER";
export type ShareRole = "EDITOR" | "VIEWER";

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
}

export interface DocumentDTO {
  id: string;
  title: string;
  content: string;
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
  owner: UserDTO;
}

export interface DocumentListItemDTO {
  id: string;
  title: string;
  excerpt: string;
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
