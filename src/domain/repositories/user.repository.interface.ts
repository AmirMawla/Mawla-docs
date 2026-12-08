import type { AuthUserDTO, UserDTO, UserProfileDTO } from "@/domain/types";

export interface IUserRepository {
  findById(id: string): Promise<UserDTO | null>;
  findProfileById(id: string): Promise<UserProfileDTO | null>;
  findAuthById(id: string): Promise<AuthUserDTO | null>;
  findByEmail(email: string): Promise<UserDTO | null>;
  findAuthByEmail(email: string): Promise<AuthUserDTO | null>;
  findAll(): Promise<UserDTO[]>;
  searchByQuery(query: string, limit?: number): Promise<UserDTO[]>;
  createWithPassword(input: {
    name: string;
    email: string;
    passwordHash: string;
    avatarColor: string;
  }): Promise<UserDTO>;
  updateProfile(userId: string, input: { name?: string }): Promise<UserDTO>;
  updateProfilePicture(
    userId: string,
    input: { image: string | null; imageFileId: string | null }
  ): Promise<UserDTO>;
  updatePasswordHash(userId: string, passwordHash: string): Promise<void>;
}
