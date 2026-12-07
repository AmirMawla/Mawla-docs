import type { PresenceDTO } from "@/domain/types";

export interface IPresenceRepository {
  upsertHeartbeat(documentId: string, userId: string, now: Date): Promise<void>;
  findActiveCollaborators(
    documentId: string,
    since: Date
  ): Promise<PresenceDTO[]>;
}
