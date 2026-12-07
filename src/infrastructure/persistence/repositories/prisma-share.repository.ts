import type { ShareDTO, ShareRole } from "@/domain/types";
import { prisma } from "@/lib/prisma";
import type { IShareRepository } from "@/domain/repositories/share.repository.interface";
import {
  mapShareToDTO,
  toPrismaShareRole,
} from "@/infrastructure/persistence/mappers/share.mapper";
import { PRISMA_USER_SELECT } from "@/infrastructure/persistence/mappers/user.mapper";

export class PrismaShareRepository implements IShareRepository {
  async findByDocumentId(documentId: string): Promise<ShareDTO[]> {
    const shares = await prisma.documentShare.findMany({
      where: { documentId },
      orderBy: { createdAt: "asc" },
      include: { user: { select: PRISMA_USER_SELECT } },
    });
    return shares.map(mapShareToDTO);
  }

  async upsert(input: {
    documentId: string;
    userId: string;
    role: ShareRole;
  }): Promise<ShareDTO> {
    const prismaRole = toPrismaShareRole(input.role);
    const share = await prisma.documentShare.upsert({
      where: {
        documentId_userId: {
          documentId: input.documentId,
          userId: input.userId,
        },
      },
      update: { role: prismaRole },
      create: {
        documentId: input.documentId,
        userId: input.userId,
        role: prismaRole,
      },
      include: { user: { select: PRISMA_USER_SELECT } },
    });
    return mapShareToDTO(share);
  }

  async deleteByDocumentAndUser(
    documentId: string,
    userId: string
  ): Promise<boolean> {
    const deleted = await prisma.documentShare.deleteMany({
      where: { documentId, userId },
    });
    return deleted.count > 0;
  }
}
