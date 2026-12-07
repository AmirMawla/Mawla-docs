import type { VersionDTO } from "@/domain/types";
import { prisma } from "@/lib/prisma";
import type { IVersionRepository } from "@/domain/repositories/version.repository.interface";
import { PRISMA_USER_SELECT } from "@/infrastructure/persistence/mappers/user.mapper";
import { mapVersionToDTO } from "@/infrastructure/persistence/mappers/version.mapper";

export class PrismaVersionRepository implements IVersionRepository {
  async findByIdForDocument(
    versionId: string,
    documentId: string
  ): Promise<VersionDTO | null> {
    const version = await prisma.documentVersion.findFirst({
      where: { id: versionId, documentId },
      include: { createdBy: { select: PRISMA_USER_SELECT } },
    });
    return version ? mapVersionToDTO(version) : null;
  }

  async create(input: {
    documentId: string;
    title: string;
    content: string;
    createdById: string;
    summary: string;
  }): Promise<VersionDTO> {
    const version = await prisma.documentVersion.create({
      data: {
        documentId: input.documentId,
        title: input.title,
        content: input.content,
        createdById: input.createdById,
        summary: input.summary,
      },
      include: { createdBy: { select: PRISMA_USER_SELECT } },
    });
    return mapVersionToDTO(version);
  }
}
