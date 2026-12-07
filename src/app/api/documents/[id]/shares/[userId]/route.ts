import { NextResponse } from "next/server";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { shareService } from "@/lib/container";

export const DELETE = withErrorHandler<{ id: string; userId: string }>(
  async (request, context) => {
    const { id, userId } = await context.params;
    const user = await getCurrentUser(request);

    const shares = await shareService.revokeShare({
      documentId: id,
      ownerId: user.id,
      targetUserId: userId,
    });

    return NextResponse.json({ shares });
  }
);
