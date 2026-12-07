import type { VersionDTO, VersionSummaryDTO } from "@/domain/types";
import type { IVersionRepository } from "@/domain/repositories/version.repository.interface";
import { PRISMA_USER_SELECT } from "@/infrastructure/persistence/mappers/user.mapper";
import {
  mapVersionSummaryToDTO,
  mapVersionToDTO,
} from "@/infrastructure/persistence/mappers/version.mapper";
import { prisma } from "@/lib/prisma";

const DEFAULT_VERSION_LIMIT = 50;

export class PrismaVersionRepository implements IVersionRepository {
  async findSummariesByDocumentId(
    documentId: string,
    limit: number = DEFAULT_VERSION_LIMIT
  ): Promise<VersionSummaryDTO[]> {
    const versions = await prisma.documentVersion.findMany({
      where: { documentId },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        documentId: true,
        title: true,
        createdById: true,
        summary: true,
        createdAt: true,
        createdBy: { select: PRISMA_USER_SELECT },
      },
    });
    return versions.map(mapVersionSummaryToDTO);
  }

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
    createdAt?: Date;
  }): Promise<VersionDTO> {
    const version = await prisma.documentVersion.create({
      data: {
        documentId: input.documentId,
        title: input.title,
        content: input.content,
        createdById: input.createdById,
        summary: input.summary,
        ...(input.createdAt ? { createdAt: input.createdAt } : {}),
      },
      include: { createdBy: { select: PRISMA_USER_SELECT } },
    });
    return mapVersionToDTO(version);
  }
}
