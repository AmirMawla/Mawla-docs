import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { NotFoundError, ValidationError } from "@/domain/errors/app.errors";
import type { IPasswordResetTokenRepository } from "@/domain/repositories/password-reset-token.repository.interface";
import type { IUserRepository } from "@/domain/repositories/user.repository.interface";
import type { IEmailQueuePublisher } from "@/domain/services/email-queue.interface";
import type { UserDTO } from "@/domain/types";

const BCRYPT_ROUNDS = 12;
const RESET_TOKEN_EXPIRY_MS = 60 * 60 * 1000; // 1 hour (matches Elevate)
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const AVATAR_COLORS = [
  "#2563eb",
  "#16a34a",
  "#9333ea",
  "#ea580c",
  "#0891b2",
  "#db2777",
  "#4f46e5",
  "#0d9488",
];

export function pickDeterministicAvatarColor(email: string): string {
  const normalized = email.trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export function hashResetToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export class AuthService {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly resetTokenRepo: IPasswordResetTokenRepository,
    private readonly emailQueue: IEmailQueuePublisher
  ) {}

  async registerUser(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<UserDTO> {
    const name = input.name.trim();
    if (!name) {
      throw new ValidationError("Name is required");
    }
    if (name.length > 80) {
      throw new ValidationError("Name must be 80 characters or fewer");
    }

    const email = input.email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      throw new ValidationError("Please provide a valid email address");
    }

    if (input.password.length < 8) {
      throw new ValidationError("Password must be at least 8 characters");
    }
    if (input.password.length > 128) {
      throw new ValidationError("Password must be 128 characters or fewer");
    }

    const existing = await this.userRepo.findByEmail(email);
    if (existing) {
      throw new ValidationError("An account with this email already exists");
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const avatarColor = pickDeterministicAvatarColor(email);

    const user = await this.userRepo.createWithPassword({
      name,
      email,
      passwordHash,
      avatarColor,
    });

    try {
      await this.emailQueue.publishWelcomeEmail({
        to: user.email,
        name: user.name,
      });
    } catch (err) {
      console.error("[AuthService] Failed to publish welcome email:", err);
    }

    return user;
  }

  async verifyCredentials(
    rawEmail: string,
    password: string
  ): Promise<UserDTO | null> {
    const email = rawEmail.trim().toLowerCase();
    if (!email || !password) {
      return null;
    }

    const user = await this.userRepo.findAuthByEmail(email);
    if (!user || !user.passwordHash) {
      return null;
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return null;
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarColor: user.avatarColor,
      image: user.image ?? null,
    };
  }

  async requestPasswordReset(rawEmail: string): Promise<{
    success: true;
    message: string;
  }> {
    const email = rawEmail.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      throw new ValidationError("Please provide a valid email address");
    }

    const user = await this.userRepo.findByEmail(email);
    if (user) {
      const rawToken = crypto.randomBytes(32).toString("hex");
      const tokenHash = hashResetToken(rawToken);
      const expires = new Date(Date.now() + RESET_TOKEN_EXPIRY_MS);

      await this.resetTokenRepo.deleteByEmail(user.email);
      await this.resetTokenRepo.create({
        email: user.email,
        token: tokenHash,
        expires,
      });

      const baseUrl = (
        process.env.FRONTEND_URL?.trim() ||
        process.env.NEXTAUTH_URL?.trim() ||
        "http://localhost:3000"
      ).replace(/\/$/, "");
      const resetLink = `${baseUrl}/reset-password?token=${rawToken}`;

      await this.emailQueue.publishPasswordResetEmail({
        to: user.email,
        resetLink,
      });
    }

    return {
      success: true,
      message:
        "If an account exists for that email, a password reset link has been sent.",
    };
  }

  async resetPassword(
    rawToken: string,
    newPassword: string
  ): Promise<{ success: true; message: string }> {
    const token = rawToken.trim();
    if (!token) {
      throw new ValidationError("Reset token is required");
    }
    if (newPassword.length < 8) {
      throw new ValidationError("Password must be at least 8 characters");
    }
    if (newPassword.length > 128) {
      throw new ValidationError("Password must be 128 characters or fewer");
    }

    const tokenHash = hashResetToken(token);
    const record = await this.resetTokenRepo.findByToken(tokenHash);
    if (!record || record.expires.getTime() <= Date.now()) {
      if (record) {
        await this.resetTokenRepo.deleteById(record.id);
      }
      throw new ValidationError("Invalid or expired password reset token");
    }

    const user = await this.userRepo.findByEmail(record.email);
    if (!user) {
      throw new NotFoundError("Account not found");
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await this.userRepo.updatePasswordHash(user.id, passwordHash);
    await this.resetTokenRepo.deleteById(record.id);

    return {
      success: true,
      message: "Password reset successfully",
    };
  }
}
