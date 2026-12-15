import type { FolderDTO } from "@/domain/types";

export interface IFolderRepository {
  findByOwner(ownerId: string): Promise<FolderDTO[]>;
  findById(id: string): Promise<FolderDTO | null>;
  create(input: {
    name: string;
    ownerId: string;
    parentId?: string | null;
  }): Promise<FolderDTO>;
  rename(id: string, name: string): Promise<FolderDTO>;
  delete(id: string): Promise<void>;
}
