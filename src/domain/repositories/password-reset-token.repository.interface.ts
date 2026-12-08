import type { PasswordResetTokenDTO } from "@/domain/types";

export interface IPasswordResetTokenRepository {
  create(input: {
    email: string;
    token: string;
    expires: Date;
  }): Promise<PasswordResetTokenDTO>;
  findByToken(tokenHash: string): Promise<PasswordResetTokenDTO | null>;
  deleteById(id: string): Promise<void>;
  deleteByEmail(email: string): Promise<void>;
}

