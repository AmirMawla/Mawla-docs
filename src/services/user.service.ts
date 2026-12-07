import { NotFoundError, UnauthorizedError } from "@/domain/errors/app.errors";
import type { UserDTO } from "@/domain/types";
import type { IUserRepository } from "@/domain/repositories/user.repository.interface";

export const DEFAULT_FALLBACK_EMAIL = "amir@ajaia.ai";

export class UserService {
  constructor(private readonly userRepo: IUserRepository) {}

  async listAll(): Promise<UserDTO[]> {
    return this.userRepo.findAll();
  }

  async getByIdOrThrow(userId: string): Promise<UserDTO> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError("User not found");
    }
    return user;
  }

  async resolveActiveUser(requestedUserId: string | null): Promise<UserDTO> {
    if (requestedUserId) {
      const user = await this.userRepo.findById(requestedUserId);
      if (user) return user;
    }

    const fallbackUser = await this.userRepo.findByEmail(DEFAULT_FALLBACK_EMAIL);
    if (!fallbackUser) {
      throw new UnauthorizedError("No active user found");
    }

    return fallbackUser;
  }
}
