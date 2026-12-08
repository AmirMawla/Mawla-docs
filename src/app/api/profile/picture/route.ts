import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { profileService } from "@/lib/container";

export const POST = withErrorHandler(async (request) => {
  const user = await getCurrentUser(request);
  const formData = await request.formData().catch(() => null);
  const rawFile =
    formData?.get("file") ?? formData?.get("profilePicture") ?? null;

  if (!(rawFile instanceof File)) {
    throw new ValidationError("No image file provided.");
  }

  const arrayBuffer = await rawFile.arrayBuffer();
  const result = await profileService.uploadProfilePicture(user.id, {
    buffer: Buffer.from(arrayBuffer),
    originalName: rawFile.name,
    mimeType: rawFile.type,
    size: rawFile.size,
  });

  return NextResponse.json(result);
});

export const DELETE = withErrorHandler(async (request) => {
  const user = await getCurrentUser(request);
  const updated = await profileService.deleteProfilePicture(user.id);
  return NextResponse.json({ user: updated });
});

