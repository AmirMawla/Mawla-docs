import type {
  DocumentDetailDTO,
  DocumentDTO,
  DocumentListSourceItem,
  LinkAccess,
  Role,
  ShareRole,
} from "@/domain/types";
import { resolveHighestRole } from "@/domain/policies/document.policy";
import { prisma } from "@/lib/prisma";
import type { IDocumentRepository } from "@/domain/repositories/document.repository.interface";
import {
  mapDocumentDetailToDTO,
  mapDocumentListItemToDTO,
  mapDocumentToDTO,
} from "@/infrastructure/persistence/mappers/document.mapper";
import {
  toDomainLinkAccess,
  toDomainShareRole,
  toPrismaLinkAccess,
  toPrismaShareRole,
} from "@/infrastructure/persistence/mappers/share.mapper";
import { PRISMA_USER_SELECT } from "@/infrastructure/persistence/mappers/user.mapper";

export class PrismaDocumentRepository implements IDocumentRepository {
  async findOwnedByUser(userId: string): Promise<DocumentListSourceItem[]> {
    const docs = await prisma.document.findMany({
      where: { ownerId: userId, deletedAt: null },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        content: true,
        folderId: true,
        isStarred: true,
        deletedAt: true,
        tags: true,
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
      where: { userId, document: { deletedAt: null } },
      orderBy: { document: { updatedAt: "desc" } },
      select: {
        role: true,
        document: {
          select: {
            id: true,
            title: true,
            content: true,
            folderId: true,
            isStarred: true,
            deletedAt: true,
            tags: true,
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

  async findTrashedByUser(userId: string): Promise<DocumentListSourceItem[]> {
    const docs = await prisma.document.findMany({
      where: { ownerId: userId, deletedAt: { not: null } },
      orderBy: { deletedAt: "desc" },
      select: {
        id: true,
        title: true,
        content: true,
        folderId: true,
        isStarred: true,
        deletedAt: true,
        tags: true,
        ownerId: true,
        createdAt: true,
        updatedAt: true,
        owner: { select: PRISMA_USER_SELECT },
        _count: { select: { shares: true, comments: true, versions: true } },
      },
    });

    return docs.map((doc) => mapDocumentListItemToDTO(doc, "OWNER"));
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
        linkAccess: true,
        linkRole: true,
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
    const memberRole = share ? toDomainShareRole(share.role) : null;
    const effective = resolveHighestRole(
      memberRole,
      toDomainLinkAccess(doc.linkAccess),
      toDomainShareRole(doc.linkRole)
    );
    return { exists: true, role: effective };
  }

  async createWithInitialVersion(input: {
    title: string;
    content: string;
    ownerId: string;
    summary: string;
    folderId?: string | null;
    tags?: string[];
  }): Promise<DocumentListSourceItem> {
    return prisma.$transaction(async (tx) => {
      const created = await tx.document.create({
        data: {
          title: input.title,
          content: input.content,
          ownerId: input.ownerId,
          folderId: input.folderId ?? null,
          tags: input.tags ?? [],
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

  async updateMetadata(
    id: string,
    data: {
      isStarred?: boolean;
      folderId?: string | null;
      tags?: string[];
      deletedAt?: Date | null;
    }
  ): Promise<DocumentDTO> {
    const updated = await prisma.document.update({
      where: { id },
      data,
      include: { owner: { select: PRISMA_USER_SELECT } },
    });
    return mapDocumentToDTO(updated);
  }

  async updateLinkAccess(
    id: string,
    input: { linkAccess: LinkAccess; linkRole: ShareRole }
  ): Promise<DocumentDTO> {
    const updated = await prisma.document.update({
      where: { id },
      data: {
        linkAccess: toPrismaLinkAccess(input.linkAccess),
        linkRole: toPrismaShareRole(input.linkRole),
      },
      include: { owner: { select: PRISMA_USER_SELECT } },
    });
    return mapDocumentToDTO(updated);
  }

  async transferOwnership(input: {
    documentId: string;
    currentOwnerId: string;
    newOwnerId: string;
  }): Promise<DocumentDetailDTO> {
    return prisma.$transaction(async (tx) => {
      await tx.documentShare.deleteMany({
        where: { documentId: input.documentId, userId: input.newOwnerId },
      });
      await tx.document.update({
        where: { id: input.documentId },
        data: { ownerId: input.newOwnerId },
      });
      await tx.documentShare.upsert({
        where: {
          documentId_userId: {
            documentId: input.documentId,
            userId: input.currentOwnerId,
          },
        },
        update: { role: toPrismaShareRole("EDITOR") },
        create: {
          documentId: input.documentId,
          userId: input.currentOwnerId,
          role: toPrismaShareRole("EDITOR"),
        },
      });
      const detail = await tx.document.findUniqueOrThrow({
        where: { id: input.documentId },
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
      return mapDocumentDetailToDTO(detail);
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.document.delete({ where: { id } });
  }
}
