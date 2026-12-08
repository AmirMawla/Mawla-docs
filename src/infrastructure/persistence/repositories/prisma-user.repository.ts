import type { AuthUserDTO, UserDTO, UserProfileDTO } from "@/domain/types";
import type { IUserRepository } from "@/domain/repositories/user.repository.interface";
import { prisma } from "@/lib/prisma";
import {
  mapAuthUserToDTO,
  mapUserProfileToDTO,
  mapUserToDTO,
  PRISMA_AUTH_USER_SELECT,
  PRISMA_USER_PROFILE_SELECT,
  PRISMA_USER_SELECT,
} from "@/infrastructure/persistence/mappers/user.mapper";

export class PrismaUserRepository implements IUserRepository {
  async findById(id: string): Promise<UserDTO | null> {
    const user = await prisma.user.findUnique({
      where: { id },
      select: PRISMA_USER_SELECT,
    });
    return user ? mapUserToDTO(user) : null;
  }

  async findProfileById(id: string): Promise<UserProfileDTO | null> {
    const user = await prisma.user.findUnique({
      where: { id },
      select: PRISMA_USER_PROFILE_SELECT,
    });
    return user ? mapUserProfileToDTO(user) : null;
  }

  async findAuthById(id: string): Promise<AuthUserDTO | null> {
    const user = await prisma.user.findUnique({
      where: { id },
      select: PRISMA_AUTH_USER_SELECT,
    });
    return user ? mapAuthUserToDTO(user) : null;
  }

  async findByEmail(email: string): Promise<UserDTO | null> {
    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: PRISMA_USER_SELECT,
    });
    return user ? mapUserToDTO(user) : null;
  }

  async findAuthByEmail(email: string): Promise<AuthUserDTO | null> {
    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: PRISMA_AUTH_USER_SELECT,
    });
    return user ? mapAuthUserToDTO(user) : null;
  }

  async findAll(): Promise<UserDTO[]> {
    const users = await prisma.user.findMany({
      select: PRISMA_USER_SELECT,
      orderBy: { name: "asc" },
    });
    return users.map(mapUserToDTO);
  }

  async searchByQuery(query: string, limit = 10): Promise<UserDTO[]> {
    const trimmed = query.trim();
    const safeLimit = Math.min(Math.max(limit, 1), 20);
    const users = await prisma.user.findMany({
      where: trimmed
        ? {
            OR: [
              { name: { contains: trimmed, mode: "insensitive" } },
              { email: { contains: trimmed, mode: "insensitive" } },
            ],
          }
        : undefined,
      select: PRISMA_USER_SELECT,
      orderBy: { name: "asc" },
      take: safeLimit,
    });
    return users.map(mapUserToDTO);
  }

  async createWithPassword(input: {
    name: string;
    email: string;
    passwordHash: string;
    avatarColor: string;
  }): Promise<UserDTO> {
    const created = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email.trim().toLowerCase(),
        passwordHash: input.passwordHash,
        avatarColor: input.avatarColor,
        image: "/avatars/default-user.svg",
      },
      select: PRISMA_USER_SELECT,
    });
    return mapUserToDTO(created);
  }

  async updateProfile(
    userId: string,
    input: { name?: string }
  ): Promise<UserDTO> {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
      },
      select: PRISMA_USER_SELECT,
    });
    return mapUserToDTO(updated);
  }

  async updateProfilePicture(
    userId: string,
    input: { image: string | null; imageFileId: string | null }
  ): Promise<UserDTO> {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        image: input.image,
        imageFileId: input.imageFileId,
      },
      select: PRISMA_USER_SELECT,
    });
    return mapUserToDTO(updated);
  }

  async updatePasswordHash(
    userId: string,
    passwordHash: string
  ): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
  }
}
