import type { UserDTO } from "@/domain/types";

export const PRISMA_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  avatarColor: true,
} as const;

export interface RawPrismaUser {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
}

export function mapUserToDTO(raw: RawPrismaUser): UserDTO {
  return {
    id: raw.id,
    name: raw.name,
    email: raw.email,
    avatarColor: raw.avatarColor,
  };
}
