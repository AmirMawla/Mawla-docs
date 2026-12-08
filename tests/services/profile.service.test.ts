import { describe, expect, it } from "vitest";
import { NotFoundError, ValidationError } from "@/domain/errors/app.errors";
import { TEST_USERS } from "../helpers/builders";
import { buildServices } from "../helpers/fake-repositories";

describe("ProfileService", () => {
  it("loads profile, updates display name, and manages password changes", async () => {
    const { authService, profileService } = buildServices();
    const user = await authService.registerUser({
      name: "Mina Nabil",
      email: "mina@ajaia.ai",
      password: "InitialPassword1!",
    });

    const profile = await profileService.getMyProfile(user.id);
    expect(profile.hasPassword).toBe(true);
    expect(profile.email).toBe("mina@ajaia.ai");

    const updated = await profileService.updateMyProfile(user.id, {
      name: "  MinaUpdated  ",
    });
    expect(updated.name).toBe("MinaUpdated");

    await expect(
      profileService.changePassword(user.id, {
        currentPassword: "WrongPassword1!",
        newPassword: "NewPassword123!",
      })
    ).rejects.toThrow(ValidationError);

    const changed = await profileService.changePassword(user.id, {
      currentPassword: "InitialPassword1!",
      newPassword: "NewPassword123!",
    });
    expect(changed.success).toBe(true);

    const verified = await authService.verifyCredentials(
      "mina@ajaia.ai",
      "NewPassword123!"
    );
    expect(verified?.id).toBe(user.id);
  });

  it("uploads, replaces, and deletes profile pictures via ImageKit storage", async () => {
    const { profileService, imageStorage } = buildServices();

    await expect(
      profileService.uploadProfilePicture(TEST_USERS.amir.id, {
        buffer: Buffer.from("bad"),
        originalName: "anim.gif",
        mimeType: "image/gif",
        size: 100,
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      profileService.uploadProfilePicture(TEST_USERS.amir.id, {
        buffer: Buffer.from("big"),
        originalName: "large.png",
        mimeType: "image/png",
        size: 3 * 1024 * 1024,
      })
    ).rejects.toThrow(ValidationError);

    const first = await profileService.uploadProfilePicture(TEST_USERS.amir.id, {
      buffer: Buffer.from("png-bytes"),
      originalName: "amir1.png",
      mimeType: "image/png",
      size: 2048,
    });
    expect(first.user.image).toContain("profile-pictures");
    expect(imageStorage.uploads).toHaveLength(1);

    const second = await profileService.uploadProfilePicture(
      TEST_USERS.amir.id,
      {
        buffer: Buffer.from("png-bytes-2"),
        originalName: "amir2.png",
        mimeType: "image/png",
        size: 2048,
      }
    );
    expect(imageStorage.deletedFileIds).toEqual([first.profilePicture.fileId]);
    expect(second.profilePicture.fileId).not.toBe(first.profilePicture.fileId);

    const removed = await profileService.deleteProfilePicture(TEST_USERS.amir.id);
    expect(imageStorage.deletedFileIds).toContain(second.profilePicture.fileId);
    expect(removed.image).toBe("/avatars/default-user.svg");

    await expect(profileService.getMyProfile("missing")).rejects.toThrow(
      NotFoundError
    );
  });
});

