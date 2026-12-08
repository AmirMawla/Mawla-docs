import { NotFoundError } from "@/domain/errors/app.errors";
import type { UserDTO } from "@/domain/types";
import type { IUserRepository } from "@/domain/repositories/user.repository.interface";

export class UserService {
  constructor(private readonly userRepo: IUserRepository) {}

  async listAll(): Promise<UserDTO[]> {
    return this.userRepo.findAll();
  }

  async searchUsers(query: string, limit = 10): Promise<UserDTO[]> {
    return this.userRepo.searchByQuery(query, limit);
  }

  async getByIdOrThrow(userId: string): Promise<UserDTO> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError("User not found");
    }
    return user;
  }
}
