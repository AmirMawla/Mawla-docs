import type { UserDTO } from "@/domain/types";

export interface IUserRepository {
  findById(id: string): Promise<UserDTO | null>;
  findByEmail(email: string): Promise<UserDTO | null>;
  findAll(): Promise<UserDTO[]>;
}
