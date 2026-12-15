import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import type { LinkAccess, ShareRole } from "@/domain/types";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { broadcastDocControl } from "@/lib/collab-events";
import { shareService } from "@/lib/container";

const VALID_LINK_ACCESS = new Set<LinkAccess>(["RESTRICTED", "ANYONE_WITH_LINK"]);
const VALID_LINK_ROLE = new Set<ShareRole>(["EDITOR", "COMMENTER", "VIEWER"]);

export const PATCH = withErrorHandler<{ id: string }>(
  async (request, context) => {
    const { id } = await context.params;
    const user = await getCurrentUser(request);

    const payload = (await request.json().catch(() => null)) as {
      linkAccess?: unknown;
      linkRole?: unknown;
    } | null;

    if (
      typeof payload?.linkAccess !== "string" ||
      !VALID_LINK_ACCESS.has(payload.linkAccess as LinkAccess)
    ) {
      throw new ValidationError(
        "linkAccess must be RESTRICTED or ANYONE_WITH_LINK"
      );
    }

    if (
      typeof payload?.linkRole !== "string" ||
      !VALID_LINK_ROLE.has(payload.linkRole as ShareRole)
    ) {
      throw new ValidationError(
        "linkRole must be EDITOR, COMMENTER, or VIEWER"
      );
    }

    const document = await shareService.updateLinkAccess({
      documentId: id,
      ownerId: user.id,
      linkAccess: payload.linkAccess as LinkAccess,
      linkRole: payload.linkRole as ShareRole,
    });

    broadcastDocControl(id, {
      type: "shares-updated",
      actorId: user.id,
    });

    return NextResponse.json({
      linkAccess: document.linkAccess,
      linkRole: document.linkRole,
    });
  }
);

