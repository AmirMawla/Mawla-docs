import type { AuthUserDTO, UserDTO, UserProfileDTO } from "@/domain/types";

export const PRISMA_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  avatarColor: true,
  image: true,
} as const;

export const PRISMA_AUTH_USER_SELECT = {
  ...PRISMA_USER_SELECT,
  passwordHash: true,
  emailVerified: true,
  imageFileId: true,
} as const;

export const PRISMA_USER_PROFILE_SELECT = {
  ...PRISMA_USER_SELECT,
  imageFileId: true,
  passwordHash: true,
  createdAt: true,
} as const;

export interface RawPrismaUser {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  image?: string | null;
}

export interface RawPrismaAuthUser extends RawPrismaUser {
  passwordHash: string | null;
  emailVerified: Date | null;
  imageFileId?: string | null;
}

export interface RawPrismaUserProfile extends RawPrismaUser {
  imageFileId: string | null;
  passwordHash: string | null;
  createdAt: Date;
}

export function mapUserToDTO(raw: RawPrismaUser): UserDTO {
  return {
    id: raw.id,
    name: raw.name,
    email: raw.email,
    avatarColor: raw.avatarColor,
    image: raw.image ?? null,
  };
}

export function mapAuthUserToDTO(raw: RawPrismaAuthUser): AuthUserDTO {
  return {
    ...mapUserToDTO(raw),
    passwordHash: raw.passwordHash,
    emailVerified: raw.emailVerified,
    imageFileId: raw.imageFileId ?? null,
  };
}

export function mapUserProfileToDTO(raw: RawPrismaUserProfile): UserProfileDTO {
  return {
    id: raw.id,
    name: raw.name,
    email: raw.email,
    avatarColor: raw.avatarColor,
    image: raw.image ?? null,
    imageFileId: raw.imageFileId,
    hasPassword: Boolean(raw.passwordHash),
    createdAt: raw.createdAt,
  };
}
