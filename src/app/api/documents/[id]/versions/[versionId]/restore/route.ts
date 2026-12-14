import { NextResponse } from "next/server";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { broadcastDocControl } from "@/lib/collab-events";
import { collabSyncService, documentService } from "@/lib/container";

export const POST = withErrorHandler<{ id: string; versionId: string }>(
  async (request, context) => {
    const { id, versionId } = await context.params;
    const user = await getCurrentUser(request);

    const result = await documentService.restoreVersion({
      documentId: id,
      versionId,
      userId: user.id,
    });

    await collabSyncService.resetDocumentCollab(id);

    broadcastDocControl(id, {
      type: "version-restored",
      title: result.document.title,
      content: result.document.content,
      updatedAt: new Date(result.document.updatedAt).toISOString(),
      versionId: result.restoredVersion.id,
      actorId: user.id,
    });

    return NextResponse.json(result);
  }
);
