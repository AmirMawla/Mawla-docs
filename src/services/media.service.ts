import { NotFoundError, ValidationError } from "@/domain/errors/app.errors";
import {
  assertCanEdit,
  assertCanView,
} from "@/domain/policies/document.policy";
import type { IDocumentImageRepository } from "@/domain/repositories/document-image.repository.interface";
import type { IDocumentRepository } from "@/domain/repositories/document.repository.interface";
import type { IImageStorageService } from "@/domain/services/image-storage.interface";
import type { DocumentImageDTO } from "@/domain/types";
import type { UploadedImageFile } from "@/services/profile.service";

const MAX_DOCUMENT_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB (mirrors Express uploadPostImages)
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export class MediaService {
  constructor(
    private readonly documentRepo: IDocumentRepository,
    private readonly documentImageRepo: IDocumentImageRepository,
    private readonly imageStorage: IImageStorageService
  ) {}

  async listDocumentImages(
    documentId: string,
    userId: string
  ): Promise<DocumentImageDTO[]> {
    const { exists, role } = await this.documentRepo.getUserRole(
      documentId,
      userId
    );
    if (!exists) {
      throw new NotFoundError("Document not found");
    }
    assertCanView(role);

    const images = await this.documentImageRepo.findByDocumentId(documentId);
    return images.map((img) => ({
      ...img,
      thumbnailUrl: this.imageStorage.getThumbnailUrl(img.url),
    }));
  }

  async uploadDocumentImage(input: {
    documentId: string;
    userId: string;
    file: UploadedImageFile;
  }): Promise<DocumentImageDTO> {
    const { exists, role } = await this.documentRepo.getUserRole(
      input.documentId,
      input.userId
    );
    if (!exists) {
      throw new NotFoundError("Document not found");
    }
    assertCanEdit(role);

    if (!ALLOWED_IMAGE_MIME_TYPES.has(input.file.mimeType)) {
      throw new ValidationError(
        "Invalid file type. Only JPG, PNG, and WebP images are allowed."
      );
    }
    if (input.file.size <= 0) {
      throw new ValidationError("No image file provided.");
    }
    if (input.file.size > MAX_DOCUMENT_IMAGE_BYTES) {
      throw new ValidationError(
        "Document image exceeds maximum allowed size of 5MB."
      );
    }

    const uploaded = await this.imageStorage.uploadImage({
      buffer: input.file.buffer,
      fileName: input.file.originalName || "image.png",
      folder: `documents/${input.documentId}`,
    });

    const record = await this.documentImageRepo.create({
      documentId: input.documentId,
      url: uploaded.url,
      fileId: uploaded.fileId,
      createdById: input.userId,
    });

    return {
      ...record,
      thumbnailUrl: this.imageStorage.getThumbnailUrl(record.url),
    };
  }

  async deleteDocumentImage(input: {
    documentId: string;
    userId: string;
    fileId: string;
  }): Promise<void> {
    const { exists, role } = await this.documentRepo.getUserRole(
      input.documentId,
      input.userId
    );
    if (!exists) {
      throw new NotFoundError("Document not found");
    }
    assertCanEdit(role);

    const record = await this.documentImageRepo.findByDocumentAndFileId(
      input.documentId,
      input.fileId
    );
    if (!record) {
      throw new NotFoundError("Image not found");
    }

    await this.imageStorage.deleteImage(record.fileId);
    await this.documentImageRepo.deleteById(record.id);
  }
}

