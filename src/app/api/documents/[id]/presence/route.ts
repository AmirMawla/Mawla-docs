import { NextResponse } from "next/server";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { collaborationService } from "@/lib/container";

export const POST = withErrorHandler<{ id: string }>(
  async (request, context) => {
    const { id } = await context.params;
    const user = await getCurrentUser(request);

    const collaborators = await collaborationService.heartbeatPresence(
      id,
      user.id
    );

    return NextResponse.json({ collaborators });
  }
);
