import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { broadcastDocControl } from "@/lib/collab-events";
import { collaborationService } from "@/lib/container";

export const GET = withErrorHandler<{ id: string }>(
  async (request, context) => {
    const { id } = await context.params;
    const user = await getCurrentUser(request);

    const comments = await collaborationService.listComments(id, user.id);

    return NextResponse.json({ comments });
  }
);

export const POST = withErrorHandler<{ id: string }>(
  async (request, context) => {
    const { id } = await context.params;
    const user = await getCurrentUser(request);

    const payload = (await request.json().catch(() => null)) as {
      body?: unknown;
    } | null;

    if (typeof payload?.body !== "string" || !payload.body.trim()) {
      throw new ValidationError("Comment body is required");
    }

    const comment = await collaborationService.addComment({
      documentId: id,
      userId: user.id,
      body: payload.body,
    });

    broadcastDocControl(id, {
      type: "comments-updated",
      actorId: user.id,
    });

    return NextResponse.json({ comment }, { status: 201 });
  }
);
