import type {
  CollabSyncResultDTO,
  Role,
} from "@/domain/types";

export interface CollabSyncRepoInput {
  documentId: string;
  userId: string;
  effectiveRole: Role;
  canEdit: boolean;
  clientId: string;
  epoch: number;
  sinceSeq: number;
  updateBase64?: string;
  awarenessBase64?: string;
  isSeed?: boolean;
  now: Date;
}

export interface ICollabRepository {
  sync(input: CollabSyncRepoInput): Promise<CollabSyncResultDTO>;
  removeClientPresenceAndAwareness(
    documentId: string,
    userId: string,
    clientId?: string
  ): Promise<void>;
  resetEpoch(documentId: string): Promise<void>;
}
