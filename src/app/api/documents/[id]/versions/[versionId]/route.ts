import { NextResponse } from "next/server";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { documentService } from "@/lib/container";

export const GET = withErrorHandler<{ id: string; versionId: string }>(
  async (request, context) => {
    const { id, versionId } = await context.params;
    const user = await getCurrentUser(request);

    const version = await documentService.getVersion(id, versionId, user.id);

    return NextResponse.json({ version });
  }
);
