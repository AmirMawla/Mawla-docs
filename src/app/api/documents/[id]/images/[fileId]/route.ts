import { NextResponse } from "next/server";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { mediaService } from "@/lib/container";

export const DELETE = withErrorHandler<{ id: string; fileId: string }>(
  async (request, context) => {
    const { id, fileId } = await context.params;
    const user = await getCurrentUser(request);

    await mediaService.deleteDocumentImage({
      documentId: id,
      userId: user.id,
      fileId,
    });

    return NextResponse.json({ deleted: true, fileId });
  }
);

