import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/domain/errors/app.errors";
import type { IFolderRepository } from "@/domain/repositories/folder.repository.interface";
import type { FolderDTO } from "@/domain/types";

const MAX_FOLDER_NAME_LENGTH = 80;

export class FolderService {
  constructor(private readonly folderRepo: IFolderRepository) {}

  async listForUser(userId: string): Promise<FolderDTO[]> {
    return this.folderRepo.findByOwner(userId);
  }

  async create(input: {
    userId: string;
    name: string;
    parentId?: string | null;
  }): Promise<FolderDTO> {
    const name = input.name.trim();
    if (!name) {
      throw new ValidationError("Folder name is required");
    }
    if (name.length > MAX_FOLDER_NAME_LENGTH) {
      throw new ValidationError(
        `Folder name must be ${MAX_FOLDER_NAME_LENGTH} characters or fewer`
      );
    }

    let resolvedParentId: string | null = null;
    if (input.parentId) {
      const parent = await this.folderRepo.findById(input.parentId);
      if (!parent || parent.ownerId !== input.userId) {
        throw new NotFoundError("Parent folder not found");
      }
      resolvedParentId = parent.id;
    }

    return this.folderRepo.create({
      name,
      ownerId: input.userId,
      parentId: resolvedParentId,
    });
  }

  async rename(input: {
    folderId: string;
    userId: string;
    name: string;
  }): Promise<FolderDTO> {
    const existing = await this.folderRepo.findById(input.folderId);
    if (!existing) {
      throw new NotFoundError("Folder not found");
    }
    if (existing.ownerId !== input.userId) {
      throw new ForbiddenError("Only the folder owner can rename it");
    }

    const name = input.name.trim();
    if (!name) {
      throw new ValidationError("Folder name is required");
    }
    if (name.length > MAX_FOLDER_NAME_LENGTH) {
      throw new ValidationError(
        `Folder name must be ${MAX_FOLDER_NAME_LENGTH} characters or fewer`
      );
    }

    return this.folderRepo.rename(input.folderId, name);
  }

  async delete(folderId: string, userId: string): Promise<void> {
    const existing = await this.folderRepo.findById(folderId);
    if (!existing) {
      throw new NotFoundError("Folder not found");
    }
    if (existing.ownerId !== userId) {
      throw new ForbiddenError("Only the folder owner can delete it");
    }
    await this.folderRepo.delete(folderId);
  }
}
