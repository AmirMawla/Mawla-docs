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

    const body = (await request.json().catch(() => null)) as {
      email?: unknown;
      role?: unknown;
    } | null;

    const email = typeof body?.email === "string" ? body.email : "";
    if (!email.trim()) {
      throw new ValidationError("email is required");
    }

    if (
      body?.role !== "EDITOR" &&
      body?.role !== "COMMENTER" &&
      body?.role !== "VIEWER"
    ) {
      throw new ValidationError(
        "role must be EDITOR, COMMENTER, or VIEWER"
      );
    }

    const shares = await shareService.grantOrUpdateShare({
      documentId: id,
      ownerId: user.id,
      email,
      role: body.role,
    });

    const normalizedEmail = email.trim().toLowerCase();
    const targetShare = shares.find(
      (s) => s.user.email.toLowerCase() === normalizedEmail
    );
    if (targetShare) {
      notifyUserRoleChange(id, targetShare.userId, targetShare.role);
    }
    broadcastDocControl(id, {
      type: "shares-updated",
      actorId: user.id,
    });

    return NextResponse.json({ shares });
  }
);
