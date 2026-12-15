import type { FolderDTO } from "@/domain/types";
import type { IFolderRepository } from "@/domain/repositories/folder.repository.interface";
import { mapFolderToDTO } from "@/infrastructure/persistence/mappers/folder.mapper";
import { prisma } from "@/lib/prisma";

export class PrismaFolderRepository implements IFolderRepository {
  async findByOwner(ownerId: string): Promise<FolderDTO[]> {
    const folders = await prisma.folder.findMany({
      where: { ownerId },
      orderBy: [{ name: "asc" }],
      include: {
        _count: {
          select: {
            documents: {
              where: { deletedAt: null },
            },
          },
        },
      },
    });
    return folders.map(mapFolderToDTO);
  }

  async findById(id: string): Promise<FolderDTO | null> {
    const folder = await prisma.folder.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            documents: {
              where: { deletedAt: null },
            },
          },
        },
      },
    });
    return folder ? mapFolderToDTO(folder) : null;
  }

  async create(input: {
    name: string;
    ownerId: string;
    parentId?: string | null;
  }): Promise<FolderDTO> {
    const folder = await prisma.folder.create({
      data: {
        name: input.name,
        ownerId: input.ownerId,
        parentId: input.parentId ?? null,
      },
      include: {
        _count: { select: { documents: true } },
      },
    });
    return mapFolderToDTO(folder);
  }

  async rename(id: string, name: string): Promise<FolderDTO> {
    const folder = await prisma.folder.update({
      where: { id },
      data: { name },
      include: {
        _count: {
          select: {
            documents: {
              where: { deletedAt: null },
            },
          },
        },
      },
    });
    return mapFolderToDTO(folder);
  }

  async delete(id: string): Promise<void> {
    await prisma.folder.delete({ where: { id } });
  }
}
