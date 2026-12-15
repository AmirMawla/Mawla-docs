import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { documentService } from "@/lib/container";

export const GET = withErrorHandler(async (request) => {
  const user = await getCurrentUser(request);
  const result = await documentService.listForUser(user.id);
  return NextResponse.json(result);
});

export const POST = withErrorHandler(async (request) => {
  const user = await getCurrentUser(request);
  const body = (await request.json().catch(() => ({}))) as {
    title?: unknown;
    content?: unknown;
    folderId?: unknown;
    tags?: unknown;
  };

  if (body.title !== undefined && typeof body.title !== "string") {
    throw new ValidationError("title must be a string");
  }
  if (body.content !== undefined && typeof body.content !== "string") {
    throw new ValidationError("content must be a string");
  }
  if (
    body.folderId !== undefined &&
    body.folderId !== null &&
    typeof body.folderId !== "string"
  ) {
    throw new ValidationError("folderId must be a string or null");
  }
  if (
    body.tags !== undefined &&
    (!Array.isArray(body.tags) || body.tags.some((t) => typeof t !== "string"))
  ) {
    throw new ValidationError("tags must be an array of strings");
  }

  const document = await documentService.create({
    userId: user.id,
    title: body.title,
    content: body.content,
    folderId: body.folderId ?? null,
    tags: body.tags as string[] | undefined,
  });

  return NextResponse.json({ document }, { status: 201 });
});
