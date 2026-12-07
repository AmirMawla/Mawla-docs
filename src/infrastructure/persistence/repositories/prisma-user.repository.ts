import type { UserDTO } from "@/domain/types";
import { prisma } from "@/lib/prisma";
import type { IUserRepository } from "@/domain/repositories/user.repository.interface";
import {
  mapUserToDTO,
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

  async findByEmail(email: string): Promise<UserDTO | null> {
    const user = await prisma.user.findUnique({
      where: { email },
      select: PRISMA_USER_SELECT,
    });
    return user ? mapUserToDTO(user) : null;
  }

  async findAll(): Promise<UserDTO[]> {
    const users = await prisma.user.findMany({
      select: PRISMA_USER_SELECT,
      orderBy: { name: "asc" },
    });
    return users.map(mapUserToDTO);
  }
}
