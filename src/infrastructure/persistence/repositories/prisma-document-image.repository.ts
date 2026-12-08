import type { IDocumentImageRepository } from "@/domain/repositories/document-image.repository.interface";
import type { DocumentImageDTO } from "@/domain/types";
import { prisma } from "@/lib/prisma";

export class PrismaDocumentImageRepository
  implements IDocumentImageRepository
{
  async create(input: {
    documentId: string;
    url: string;
    fileId: string;
    createdById: string;
  }): Promise<DocumentImageDTO> {
    const created = await prisma.documentImage.create({
      data: {
        documentId: input.documentId,
        url: input.url,
        fileId: input.fileId,
        createdById: input.createdById,
      },
    });
    return {
      ...created,
      thumbnailUrl: created.url,
    };
  }

  async findByDocumentId(documentId: string): Promise<DocumentImageDTO[]> {
    const rows = await prisma.documentImage.findMany({
      where: { documentId },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((row) => ({
      ...row,
      thumbnailUrl: row.url,
    }));
  }

  async findByDocumentAndFileId(
    documentId: string,
    fileId: string
  ): Promise<DocumentImageDTO | null> {
    const row = await prisma.documentImage.findFirst({
      where: { documentId, fileId },
    });
    return row ? { ...row, thumbnailUrl: row.url } : null;
  }

  async deleteById(id: string): Promise<void> {
    await prisma.documentImage.deleteMany({
      where: { id },
    });
  }
}

