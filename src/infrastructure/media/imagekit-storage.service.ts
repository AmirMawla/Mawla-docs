import ImageKit from "imagekit";
import { ValidationError } from "@/domain/errors/app.errors";
import type {
  IImageStorageService,
  ImageTransformOptions,
  ImageUploadResult,
} from "@/domain/services/image-storage.interface";

export class ImageKitStorageService implements IImageStorageService {
  private client: ImageKit | null = null;

  private getConfig() {
    const publicKey = process.env.IMAGEKIT_PUBLIC_KEY?.trim();
    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY?.trim();
    const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT?.trim();

    if (!publicKey || !privateKey || !urlEndpoint) {
      return null;
    }

    return { publicKey, privateKey, urlEndpoint };
  }

  isConfigured(): boolean {
    return this.getConfig() !== null;
  }

  private getClient(): ImageKit {
    const config = this.getConfig();
    if (!config) {
      throw new ValidationError(
        "ImageKit is not configured. Set IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, and IMAGEKIT_URL_ENDPOINT in .env."
      );
    }

    if (!this.client) {
      this.client = new ImageKit(config);
    }

    return this.client;
  }

  async uploadImage(input: {
    buffer: Buffer;
    fileName: string;
    folder: string;
  }): Promise<ImageUploadResult> {
    const client = this.getClient();
    const response = await client.upload({
      file: input.buffer.toString("base64"),
      fileName: input.fileName,
      folder: input.folder,
      useUniqueFileName: true,
    });

    return {
      url: response.url,
      fileId: response.fileId,
      thumbnailUrl:
        response.thumbnailUrl || this.getThumbnailUrl(response.url),
    };
  }

  async deleteImage(fileId: string): Promise<void> {
    const client = this.getClient();
    await client.deleteFile(fileId);
  }

  getOptimizedUrl(url: string, options: ImageTransformOptions = {}): string {
    if (!url || !url.includes("ik.imagekit.io")) {
      return url;
    }

    const transformations: string[] = [];
    if (options.width) transformations.push(`w-${options.width}`);
    if (options.height) transformations.push(`h-${options.height}`);
    if (options.quality) transformations.push(`q-${options.quality}`);
    if (options.format) transformations.push(`f-${options.format}`);
    transformations.push("pr-true");

    const transformStr = transformations.join(",");
    const urlParts = url.split("/");
    const accountIdIndex =
      urlParts.findIndex((part) => part.includes("ik.imagekit.io")) + 1;

    if (accountIdIndex > 0 && accountIdIndex < urlParts.length) {
      urlParts.splice(accountIdIndex + 1, 0, `tr:${transformStr}`);
      return urlParts.join("/");
    }

    return url;
  }

  getThumbnailUrl(url: string): string {
    return this.getOptimizedUrl(url, {
      width: 200,
      height: 200,
      quality: 80,
      format: "auto",
    });
  }
}

