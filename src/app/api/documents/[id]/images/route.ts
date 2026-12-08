import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { mediaService } from "@/lib/container";

export const GET = withErrorHandler<{ id: string }>(
  async (request, context) => {
    const { id } = await context.params;
    const user = await getCurrentUser(request);
    const images = await mediaService.listDocumentImages(id, user.id);
    return NextResponse.json({ images });
  }
);

export const POST = withErrorHandler<{ id: string }>(
  async (request, context) => {
    const { id } = await context.params;
    const user = await getCurrentUser(request);
    const formData = await request.formData().catch(() => null);
    const rawFile = formData?.get("file") ?? formData?.get("image") ?? null;

    if (!(rawFile instanceof File)) {
      throw new ValidationError("No image file provided.");
    }

    const arrayBuffer = await rawFile.arrayBuffer();
    const image = await mediaService.uploadDocumentImage({
      documentId: id,
      userId: user.id,
      file: {
        buffer: Buffer.from(arrayBuffer),
        originalName: rawFile.name,
        mimeType: rawFile.type,
        size: rawFile.size,
      },
    });

    return NextResponse.json({ image }, { status: 201 });
  }
);

