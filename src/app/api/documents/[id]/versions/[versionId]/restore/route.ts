import { NextResponse } from "next/server";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { documentService } from "@/lib/container";

export const POST = withErrorHandler<{ id: string; versionId: string }>(
  async (request, context) => {
    const { id, versionId } = await context.params;
    const user = await getCurrentUser(request);

    const result = await documentService.restoreVersion({
      documentId: id,
      versionId,
      userId: user.id,
    });

    return NextResponse.json(result);
  }
);
