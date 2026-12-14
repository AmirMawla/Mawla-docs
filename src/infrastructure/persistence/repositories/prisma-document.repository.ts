import type {
  DocumentDetailDTO,
  DocumentDTO,
  DocumentListSourceItem,
  Role,
} from "@/domain/types";
import { prisma } from "@/lib/prisma";
import type { IDocumentRepository } from "@/domain/repositories/document.repository.interface";
import {
  mapDocumentDetailToDTO,
  mapDocumentListItemToDTO,
  mapDocumentToDTO,
} from "@/infrastructure/persistence/mappers/document.mapper";
import { toDomainShareRole } from "@/infrastructure/persistence/mappers/share.mapper";
import { PRISMA_USER_SELECT } from "@/infrastructure/persistence/mappers/user.mapper";

export class PrismaDocumentRepository implements IDocumentRepository {
  async findOwnedByUser(userId: string): Promise<DocumentListSourceItem[]> {
    const docs = await prisma.document.findMany({
      where: { ownerId: userId },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        content: true,
        ownerId: true,
        createdAt: true,
        updatedAt: true,
        owner: { select: PRISMA_USER_SELECT },
        _count: { select: { shares: true, comments: true, versions: true } },
      },
    });

    return docs.map((doc) => mapDocumentListItemToDTO(doc, "OWNER"));
  }

  async findSharedWithUser(userId: string): Promise<DocumentListSourceItem[]> {
    const shares = await prisma.documentShare.findMany({
      where: { userId },
      orderBy: { document: { updatedAt: "desc" } },
      select: {
        role: true,
        document: {
          select: {
            id: true,
            title: true,
            content: true,
            ownerId: true,
            createdAt: true,
            updatedAt: true,
            owner: { select: PRISMA_USER_SELECT },
            _count: { select: { shares: true, comments: true, versions: true } },
          },
        },
      },
    });

    return shares.map((share) =>
      mapDocumentListItemToDTO(share.document, toDomainShareRole(share.role))
    );
  }

  async findById(id: string): Promise<DocumentDTO | null> {
    const doc = await prisma.document.findUnique({
      where: { id },
      include: { owner: { select: PRISMA_USER_SELECT } },
    });
    return doc ? mapDocumentToDTO(doc) : null;
  }

  async findDetailById(id: string): Promise<DocumentDetailDTO | null> {
    const doc = await prisma.document.findUnique({
      where: { id },
      include: {
        owner: { select: PRISMA_USER_SELECT },
        shares: {
          orderBy: { createdAt: "asc" },
          include: { user: { select: PRISMA_USER_SELECT } },
        },
        comments: {
          orderBy: { createdAt: "asc" },
          include: { author: { select: PRISMA_USER_SELECT } },
        },
        versions: {
          orderBy: { createdAt: "desc" },
          include: { createdBy: { select: PRISMA_USER_SELECT } },
        },
      },
    });

    return doc ? mapDocumentDetailToDTO(doc) : null;
  }

  async getUserRole(
    documentId: string,
    userId: string
  ): Promise<{ exists: boolean; role: Role | null }> {
    const doc = await prisma.document.findUnique({
      where: { id: documentId },
      select: {
        ownerId: true,
        shares: {
          where: { userId },
          select: { role: true },
          take: 1,
        },
      },
    });

    if (!doc) {
      return { exists: false, role: null };
    }
    if (doc.ownerId === userId) {
      return { exists: true, role: "OWNER" };
    }
    const share = doc.shares[0];
    if (!share) {
      return { exists: true, role: null };
    }
    return { exists: true, role: toDomainShareRole(share.role) };
  }

  async createWithInitialVersion(input: {
    title: string;
    content: string;
    ownerId: string;
    summary: string;
  }): Promise<DocumentListSourceItem> {
    return prisma.$transaction(async (tx) => {
      const created = await tx.document.create({
        data: {
          title: input.title,
          content: input.content,
          ownerId: input.ownerId,
        },
        include: {
          owner: { select: PRISMA_USER_SELECT },
          _count: { select: { shares: true, comments: true, versions: true } },
        },
      });

      await tx.documentVersion.create({
        data: {
          documentId: created.id,
          title: created.title,
          content: created.content,
          createdById: input.ownerId,
          summary: input.summary,
        },
      });

      return {
        ...mapDocumentListItemToDTO(created, "OWNER"),
        versionCount: 1,
      };
    });
  }

  async update(
    id: string,
    data: { title?: string; content?: string; pageSetupJson?: string | null }
  ): Promise<DocumentDTO> {
    const updated = await prisma.document.update({
      where: { id },
      data,
      include: { owner: { select: PRISMA_USER_SELECT } },
    });
    return mapDocumentToDTO(updated);
  }

  async delete(id: string): Promise<void> {
    await prisma.document.delete({ where: { id } });
  }
}
