import { describe, expect, it } from "vitest";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/domain/errors/app.errors";
import { TEST_USERS } from "../helpers/builders";
import { buildServices } from "../helpers/fake-repositories";

describe("MediaService", () => {
  it("enforces edit RBAC and validates document image uploads via ImageKit", async () => {
    const { documentService, shareService, mediaService, imageStorage } =
      buildServices();

    const doc = await documentService.create({
      userId: TEST_USERS.amir.id,
      title: "Visual Spec",
    });

    await shareService.grantOrUpdateShare({
      documentId: doc.id,
      ownerId: TEST_USERS.amir.id,
      email: TEST_USERS.omar.email,
      role: "VIEWER",
    });

    await expect(
      mediaService.uploadDocumentImage({
        documentId: doc.id,
        userId: TEST_USERS.omar.id,
        file: {
          buffer: Buffer.from("img"),
          originalName: "chart.png",
          mimeType: "image/png",
          size: 512,
        },
      })
    ).rejects.toThrow(ForbiddenError);

    await expect(
      mediaService.uploadDocumentImage({
        documentId: doc.id,
        userId: TEST_USERS.amir.id,
        file: {
          buffer: Buffer.from("bad"),
          originalName: "file.pdf",
          mimeType: "application/pdf",
          size: 512,
        },
      })
    ).rejects.toThrow(ValidationError);

    const uploaded = await mediaService.uploadDocumentImage({
      documentId: doc.id,
      userId: TEST_USERS.amir.id,
      file: {
        buffer: Buffer.from("png-data"),
        originalName: "diagram.png",
        mimeType: "image/png",
        size: 1024,
      },
    });
    expect(uploaded.url).toContain(`documents/${doc.id}`);
    expect(imageStorage.uploads).toHaveLength(1);

    const list = await mediaService.listDocumentImages(doc.id, TEST_USERS.omar.id);
    expect(list).toHaveLength(1);

    await mediaService.deleteDocumentImage({
      documentId: doc.id,
      userId: TEST_USERS.amir.id,
      fileId: uploaded.fileId,
    });
    expect(imageStorage.deletedFileIds).toEqual([uploaded.fileId]);

    await expect(
      mediaService.deleteDocumentImage({
        documentId: doc.id,
        userId: TEST_USERS.amir.id,
        fileId: uploaded.fileId,
      })
    ).rejects.toThrow(NotFoundError);
  });
});

