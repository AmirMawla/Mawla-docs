import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ValidationError } from "@/domain/errors/app.errors";
import { ImageKitStorageService } from "@/infrastructure/media/imagekit-storage.service";

const uploadMock = vi.fn();
const deleteFileMock = vi.fn();

vi.mock("imagekit", () => ({
  default: vi.fn().mockImplementation(function ImageKitMock() {
    return {
      upload: (...args: unknown[]) => uploadMock(...args),
      deleteFile: (...args: unknown[]) => deleteFileMock(...args),
    };
  }),
}));

describe("ImageKitStorageService", () => {
  const originalPublic = process.env.IMAGEKIT_PUBLIC_KEY;
  const originalPrivate = process.env.IMAGEKIT_PRIVATE_KEY;
  const originalEndpoint = process.env.IMAGEKIT_URL_ENDPOINT;

  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.IMAGEKIT_PUBLIC_KEY;
    delete process.env.IMAGEKIT_PRIVATE_KEY;
    delete process.env.IMAGEKIT_URL_ENDPOINT;
  });

  afterEach(() => {
    if (originalPublic === undefined) delete process.env.IMAGEKIT_PUBLIC_KEY;
    else process.env.IMAGEKIT_PUBLIC_KEY = originalPublic;

    if (originalPrivate === undefined) delete process.env.IMAGEKIT_PRIVATE_KEY;
    else process.env.IMAGEKIT_PRIVATE_KEY = originalPrivate;

    if (originalEndpoint === undefined) delete process.env.IMAGEKIT_URL_ENDPOINT;
    else process.env.IMAGEKIT_URL_ENDPOINT = originalEndpoint;
  });

  it("throws a clear ValidationError when ImageKit env vars are missing", async () => {
    const service = new ImageKitStorageService();
    expect(service.isConfigured()).toBe(false);

    await expect(
      service.uploadImage({
        buffer: Buffer.from("abc"),
        fileName: "pic.png",
        folder: "profile-pictures",
      })
    ).rejects.toThrow(ValidationError);
  });

  it("uploads base64 images, deletes files, and generates Express-compatible thumbnail URLs", async () => {
    process.env.IMAGEKIT_PUBLIC_KEY = "pub_test";
    process.env.IMAGEKIT_PRIVATE_KEY = "priv_test";
    process.env.IMAGEKIT_URL_ENDPOINT = "https://ik.imagekit.io/ajaia";

    uploadMock.mockResolvedValueOnce({
      url: "https://ik.imagekit.io/ajaia/profile-pictures/avatar_abc.png",
      fileId: "file_123",
    });

    const service = new ImageKitStorageService();
    expect(service.isConfigured()).toBe(true);

    const res = await service.uploadImage({
      buffer: Buffer.from("hello"),
      fileName: "avatar.png",
      folder: "profile-pictures",
    });

    expect(uploadMock).toHaveBeenCalledWith({
      file: Buffer.from("hello").toString("base64"),
      fileName: "avatar.png",
      folder: "profile-pictures",
      useUniqueFileName: true,
    });
    expect(res.fileId).toBe("file_123");
    expect(res.thumbnailUrl).toBe(
      "https://ik.imagekit.io/ajaia/tr:w-200,h-200,q-80,f-auto,pr-true/profile-pictures/avatar_abc.png"
    );

    await service.deleteImage("file_123");
    expect(deleteFileMock).toHaveBeenCalledWith("file_123");
  });
});

