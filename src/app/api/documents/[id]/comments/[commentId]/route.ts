import { NextResponse } from "next/server";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { broadcastDocControl } from "@/lib/collab-events";
import { collaborationService } from "@/lib/container";

export const PATCH = withErrorHandler<{ id: string; commentId: string }>(
  async (request, context) => {
    const { id, commentId } = await context.params;
    const user = await getCurrentUser(request);

    const payload = (await request.json().catch(() => ({}))) as {
      resolved?: unknown;
    };

    const comment = await collaborationService.toggleCommentResolved({
      documentId: id,
      commentId,
      userId: user.id,
      resolved: typeof payload.resolved === "boolean" ? payload.resolved : undefined,
    });

    broadcastDocControl(id, {
      type: "comments-updated",
      actorId: user.id,
    });

    return NextResponse.json({ comment });
  }
);
