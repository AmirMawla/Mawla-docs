import bcrypt from "bcryptjs";
import { NotFoundError, ValidationError } from "@/domain/errors/app.errors";
import type { IUserRepository } from "@/domain/repositories/user.repository.interface";
import type { IImageStorageService } from "@/domain/services/image-storage.interface";
import type { UserDTO, UserProfileDTO } from "@/domain/types";

const BCRYPT_ROUNDS = 12;
const MAX_PROFILE_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB (mirrors Express uploadProfilePicture)
const ALLOWED_PROFILE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export interface UploadedImageFile {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  size: number;
}

export class ProfileService {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly imageStorage: IImageStorageService
  ) {}

  async getMyProfile(userId: string): Promise<UserProfileDTO> {
    const profile = await this.userRepo.findProfileById(userId);
    if (!profile) {
      throw new NotFoundError("User not found");
    }
    return profile;
  }

  async updateMyProfile(
    userId: string,
    input: { name: string }
  ): Promise<UserDTO> {
    const trimmed = input.name.trim();
    if (!trimmed) {
      throw new ValidationError("Display name is required");
    }
    if (trimmed.length < 2) {
      throw new ValidationError("Display name must be at least 2 characters");
    }
    if (trimmed.length > 80) {
      throw new ValidationError("Display name must be 80 characters or fewer");
    }

    const existing = await this.userRepo.findById(userId);
    if (!existing) {
      throw new NotFoundError("User not found");
    }

    return this.userRepo.updateProfile(userId, { name: trimmed });
  }

  async changePassword(
    userId: string,
    input: { currentPassword?: string; newPassword: string }
  ): Promise<{ success: true; message: string }> {
    if (input.newPassword.length < 8) {
      throw new ValidationError("New password must be at least 8 characters");
    }
    if (input.newPassword.length > 128) {
      throw new ValidationError(
        "New password must be 128 characters or fewer"
      );
    }

    const user = await this.userRepo.findAuthById(userId);
    if (!user) {
      throw new NotFoundError("User not found");
    }

    if (user.passwordHash) {
      if (!input.currentPassword) {
        throw new ValidationError("Current password is required");
      }
      const matches = await bcrypt.compare(
        input.currentPassword,
        user.passwordHash
      );
      if (!matches) {
        throw new ValidationError("Incorrect current password");
      }
    }

    const passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);
    await this.userRepo.updatePasswordHash(userId, passwordHash);

    return {
      success: true,
      message: "Password updated successfully",
    };
  }

  async uploadProfilePicture(
    userId: string,
    file: UploadedImageFile
  ): Promise<{
    user: UserDTO;
    profilePicture: { url: string; thumbnailUrl: string; fileId: string };
  }> {
    if (!ALLOWED_PROFILE_MIME_TYPES.has(file.mimeType)) {
      throw new ValidationError(
        "Invalid file type. Only JPG, PNG, and WebP images are allowed."
      );
    }
    if (file.size <= 0) {
      throw new ValidationError("No image file provided.");
    }
    if (file.size > MAX_PROFILE_IMAGE_BYTES) {
      throw new ValidationError(
        "Profile image exceeds maximum allowed size of 2MB."
      );
    }

    const existing = await this.userRepo.findProfileById(userId);
    if (!existing) {
      throw new NotFoundError("User not found");
    }

    const uploaded = await this.imageStorage.uploadImage({
      buffer: file.buffer,
      fileName: file.originalName || "avatar.png",
      folder: "profile-pictures",
    });

    if (existing.imageFileId) {
      try {
        await this.imageStorage.deleteImage(existing.imageFileId);
      } catch (err) {
        console.warn(
          "[ProfileService] Failed to delete previous ImageKit avatar:",
          err
        );
      }
    }

    const user = await this.userRepo.updateProfilePicture(userId, {
      image: uploaded.url,
      imageFileId: uploaded.fileId,
    });

    return {
      user,
      profilePicture: {
        url: uploaded.url,
        thumbnailUrl: this.imageStorage.getThumbnailUrl(uploaded.url),
        fileId: uploaded.fileId,
      },
    };
  }

  async deleteProfilePicture(userId: string): Promise<UserDTO> {
    const existing = await this.userRepo.findProfileById(userId);
    if (!existing) {
      throw new NotFoundError("User not found");
    }

    if (existing.imageFileId) {
      await this.imageStorage.deleteImage(existing.imageFileId);
    }

    return this.userRepo.updateProfilePicture(userId, {
      image: "/avatars/default-user.svg",
      imageFileId: null,
    });
  }
}

