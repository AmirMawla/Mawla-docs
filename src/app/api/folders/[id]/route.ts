import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { folderService } from "@/lib/container";

export const PATCH = withErrorHandler<{ id: string }>(
  async (request, context) => {
    const { id } = await context.params;
    const user = await getCurrentUser(request);
    const body = (await request.json().catch(() => null)) as {
      name?: unknown;
    } | null;

    if (typeof body?.name !== "string" || !body.name.trim()) {
      throw new ValidationError("Folder name is required");
    }

    const folder = await folderService.rename({
      folderId: id,
      userId: user.id,
      name: body.name,
    });

    return NextResponse.json({ folder });
  }
);

export const DELETE = withErrorHandler<{ id: string }>(
  async (request, context) => {
    const { id } = await context.params;
    const user = await getCurrentUser(request);
    await folderService.delete(id, user.id);
    return NextResponse.json({ deleted: true, id });
  }
);
