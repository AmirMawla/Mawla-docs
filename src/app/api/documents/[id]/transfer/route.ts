import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import {
  broadcastDocControl,
  notifyUserRoleChange,
} from "@/lib/collab-events";
import { shareService } from "@/lib/container";

export const POST = withErrorHandler<{ id: string }>(
  async (request, context) => {
    const { id } = await context.params;
    const user = await getCurrentUser(request);

    const payload = (await request.json().catch(() => null)) as {
      targetUserId?: unknown;
    } | null;

    if (
      typeof payload?.targetUserId !== "string" ||
      !payload.targetUserId.trim()
    ) {
      throw new ValidationError("targetUserId is required");
    }

    const document = await shareService.transferOwnership({
      documentId: id,
      ownerId: user.id,
      targetUserId: payload.targetUserId.trim(),
    });

    notifyUserRoleChange(id, payload.targetUserId.trim(), "OWNER");
    notifyUserRoleChange(id, user.id, "EDITOR");
    broadcastDocControl(id, {
      type: "shares-updated",
      actorId: user.id,
    });

    return NextResponse.json({ document });
  }
);

