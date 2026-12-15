import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { folderService } from "@/lib/container";

export const GET = withErrorHandler(async (request) => {
  const user = await getCurrentUser(request);
  const folders = await folderService.listForUser(user.id);
  return NextResponse.json({ folders });
});

export const POST = withErrorHandler(async (request) => {
  const user = await getCurrentUser(request);
  const body = (await request.json().catch(() => null)) as {
    name?: unknown;
    parentId?: unknown;
  } | null;

  if (typeof body?.name !== "string" || !body.name.trim()) {
    throw new ValidationError("Folder name is required");
  }
  if (
    body.parentId !== undefined &&
    body.parentId !== null &&
    typeof body.parentId !== "string"
  ) {
    throw new ValidationError("parentId must be a string or null");
  }

  const folder = await folderService.create({
    userId: user.id,
    name: body.name,
    parentId: body.parentId ?? null,
  });

  return NextResponse.json({ folder }, { status: 201 });
});
