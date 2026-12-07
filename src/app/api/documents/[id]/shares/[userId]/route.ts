import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { HttpError, handleApiError } from "@/lib/errors";
import { requireOwnerAccess } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string; userId: string }> };

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id, userId } = await context.params;
    const user = await getCurrentUser(request);
    await requireOwnerAccess(id, user.id);

    const deleted = await prisma.documentShare.deleteMany({
      where: {
        documentId: id,
        userId,
      },
    });

    if (deleted.count === 0) {
      throw new HttpError(404, "Share entry not found");
    }

    const shares = await prisma.documentShare.findMany({
      where: { documentId: id },
      orderBy: { createdAt: "asc" },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatarColor: true },
        },
      },
    });

    return NextResponse.json({ shares });
  } catch (error) {
    return handleApiError(error);
  }
}
