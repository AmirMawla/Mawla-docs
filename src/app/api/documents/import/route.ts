import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { importService } from "@/lib/container";

export const POST = withErrorHandler(async (request) => {
  const user = await getCurrentUser(request);
  const formData = await request.formData().catch(() => null);

  if (!formData) {
    throw new ValidationError("Expected multipart/form-data request");
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    throw new ValidationError("A file field is required");
  }

  const isBinary = file.name.toLowerCase().endsWith(".docx");
  const buffer = isBinary ? Buffer.from(await file.arrayBuffer()) : undefined;
  const rawText = isBinary ? "" : await file.text();

  const document = await importService.importFile({
    userId: user.id,
    filename: file.name,
    size: file.size,
    rawText,
    buffer,
  });

  return NextResponse.json({ document }, { status: 201 });
});
