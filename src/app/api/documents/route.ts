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
  };

  if (body.title !== undefined && typeof body.title !== "string") {
    throw new ValidationError("title must be a string");
  }
  if (body.content !== undefined && typeof body.content !== "string") {
    throw new ValidationError("content must be a string");
  }

  const document = await documentService.create({
    userId: user.id,
    title: body.title,
    content: body.content,
  });

  return NextResponse.json({ document }, { status: 201 });
});
