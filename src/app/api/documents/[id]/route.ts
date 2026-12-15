import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { broadcastDocControl, isCollabHubRegistered } from "@/lib/collab-events";
import { documentService } from "@/lib/container";

export const GET = withErrorHandler<{ id: string }>(async (request, context) => {
  const { id } = await context.params;
  const user = await getCurrentUser(request);
  const result = await documentService.getDetail(id, user.id);
  const wsCollabAvailable =
    process.env.NEXT_PUBLIC_COLLAB_WS_ENABLED !== "false" &&
    (isCollabHubRegistered() ||
      Boolean(process.env.NEXT_PUBLIC_COLLAB_WS_URL?.trim()));

  return NextResponse.json({
    ...result,
    wsCollabAvailable,
  });
});

export const PATCH = withErrorHandler<{ id: string }>(
  async (request, context) => {
    const { id } = await context.params;
    const user = await getCurrentUser(request);

    const body = (await request.json().catch(() => null)) as {
      title?: unknown;
      content?: unknown;
      pageSetup?: unknown;
      createSnapshot?: unknown;
      summary?: unknown;
    } | null;

    if (!body) {
      throw new ValidationError("Invalid JSON body");
    }
    if (body.title !== undefined && typeof body.title !== "string") {
      throw new ValidationError("title must be a string");
    }
    if (body.content !== undefined && typeof body.content !== "string") {
      throw new ValidationError("content must be a string");
    }
    if (
      body.pageSetup !== undefined &&
      (typeof body.pageSetup !== "object" || body.pageSetup === null)
    ) {
      throw new ValidationError("pageSetup must be an object");
    }
    if (body.summary !== undefined && typeof body.summary !== "string") {
      throw new ValidationError("summary must be a string");
    }

    const result = await documentService.update({
      documentId: id,
      userId: user.id,
      title: body.title,
      content: body.content,
      pageSetup:
        body.pageSetup !== undefined
          ? (body.pageSetup as Record<string, unknown>)
          : undefined,
      createSnapshot: body.createSnapshot === true,
      summary: body.summary,
    });

    const updatedAtIso = new Date(result.document.updatedAt).toISOString();
    if (body.title !== undefined) {
      broadcastDocControl(id, {
        type: "title-updated",
        title: result.document.title,
        updatedAt: updatedAtIso,
        actorId: user.id,
      });
    } else {
      broadcastDocControl(id, {
        type: "doc-saved",
        updatedAt: updatedAtIso,
        actorId: user.id,
      });
    }

    return NextResponse.json(result);
  }
);

export const DELETE = withErrorHandler<{ id: string }>(
  async (request, context) => {
    const { id } = await context.params;
    const user = await getCurrentUser(request);
    const permanent =
      new URL(request.url).searchParams.get("permanent") === "true";

    if (permanent) {
      await documentService.delete(id, user.id);
      return NextResponse.json({ deleted: true, permanent: true, id });
    }

    await documentService.moveToTrash(id, user.id);
    return NextResponse.json({ deleted: true, permanent: false, id });
  }
);
