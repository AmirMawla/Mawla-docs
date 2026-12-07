import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { HttpError, handleApiError } from "@/lib/errors";
import { requireAccess } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string; commentId: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id, commentId } = await context.params;
    const user = await getCurrentUser(request);
    await requireAccess(id, user.id);

    const existing = await prisma.comment.findFirst({
      where: { id: commentId, documentId: id },
    });

    if (!existing) {
      throw new HttpError(404, "Comment not found for this document");
    }

    const payload = (await request.json().catch(() => ({}))) as {
      resolved?: unknown;
    };

    const nextResolved =
      typeof payload.resolved === "boolean"
        ? payload.resolved
        : !existing.resolved;

    const comment = await prisma.comment.update({
      where: { id: commentId },
      data: { resolved: nextResolved },
      include: {
        author: {
          select: { id: true, name: true, email: true, avatarColor: true },
        },
      },
    });

    return NextResponse.json({ comment });
  } catch (error) {
    return handleApiError(error);
  }
}
