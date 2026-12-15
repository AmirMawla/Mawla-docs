import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { documentService } from "@/lib/container";

export const PATCH = withErrorHandler<{ id: string }>(
  async (request, context) => {
    const { id } = await context.params;
    const user = await getCurrentUser(request);

    const body = (await request.json().catch(() => null)) as {
      isStarred?: unknown;
      folderId?: unknown;
      tags?: unknown;
      restore?: unknown;
    } | null;

    if (!body) {
      throw new ValidationError("Invalid JSON body");
    }
    if (body.isStarred !== undefined && typeof body.isStarred !== "boolean") {
      throw new ValidationError("isStarred must be a boolean");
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
      (!Array.isArray(body.tags) ||
        body.tags.some((t) => typeof t !== "string"))
    ) {
      throw new ValidationError("tags must be an array of strings");
    }

    const document = await documentService.updateWorkspaceMetadata({
      documentId: id,
      userId: user.id,
      isStarred:
        typeof body.isStarred === "boolean" ? body.isStarred : undefined,
      folderId: body.folderId as string | null | undefined,
      tags: body.tags as string[] | undefined,
      restore: body.restore === true,
    });

    return NextResponse.json({ document });
  }
);
