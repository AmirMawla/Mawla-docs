import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { requireAccess } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

const PRESENCE_WINDOW_MS = 15_000;

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser(request);
    await requireAccess(id, user.id);

    const now = new Date();
    const cutoff = new Date(now.getTime() - PRESENCE_WINDOW_MS);

    await prisma.documentPresence.upsert({
      where: {
        documentId_userId: {
          documentId: id,
          userId: user.id,
        },
      },
      update: { lastSeenAt: now },
      create: {
        documentId: id,
        userId: user.id,
        lastSeenAt: now,
      },
    });

    const activeRecords = await prisma.documentPresence.findMany({
      where: {
        documentId: id,
        lastSeenAt: { gte: cutoff },
      },
      orderBy: { lastSeenAt: "desc" },
      include: {
        user: {
          select: { id: true, name: true, email: true, avatarColor: true },
        },
      },
    });

    return NextResponse.json({
      collaborators: activeRecords.map((record) => ({
        ...record.user,
        lastSeenAt: record.lastSeenAt,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
