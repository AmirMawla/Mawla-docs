import type { PresenceDTO } from "@/domain/types";
import {
  mapUserToDTO,
  type RawPrismaUser,
} from "@/infrastructure/persistence/mappers/user.mapper";

export interface RawPrismaPresence {
  lastSeenAt: Date;
  user: RawPrismaUser;
}

export function mapPresenceToDTO(raw: RawPrismaPresence): PresenceDTO {
  return {
    ...mapUserToDTO(raw.user),
    lastSeenAt: raw.lastSeenAt,
  };
}
