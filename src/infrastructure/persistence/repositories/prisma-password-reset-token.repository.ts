import type { PasswordResetTokenDTO } from "@/domain/types";
import type { IPasswordResetTokenRepository } from "@/domain/repositories/password-reset-token.repository.interface";
import { prisma } from "@/lib/prisma";

export class PrismaPasswordResetTokenRepository
  implements IPasswordResetTokenRepository
{
  async create(input: {
    email: string;
    token: string;
    expires: Date;
  }): Promise<PasswordResetTokenDTO> {
    return prisma.passwordResetToken.create({
      data: {
        email: input.email.trim().toLowerCase(),
        token: input.token,
        expires: input.expires,
      },
    });
  }

  async findByToken(tokenHash: string): Promise<PasswordResetTokenDTO | null> {
    return prisma.passwordResetToken.findUnique({
      where: { token: tokenHash },
    });
  }

  async deleteById(id: string): Promise<void> {
    await prisma.passwordResetToken.deleteMany({
      where: { id },
    });
  }

  async deleteByEmail(email: string): Promise<void> {
    await prisma.passwordResetToken.deleteMany({
      where: { email: email.trim().toLowerCase() },
    });
  }
}
