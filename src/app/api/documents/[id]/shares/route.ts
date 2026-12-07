import { NextRequest, NextResponse } from "next/server";
import { Role } from "@/generated/prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { HttpError, handleApiError } from "@/lib/errors";
import { requireOwnerAccess } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser(request);
    await requireOwnerAccess(id, user.id);

    const body = (await request.json().catch(() => null)) as {
      email?: unknown;
      role?: unknown;
    } | null;

    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email) {
      throw new HttpError(400, "email is required");
    }

    if (body?.role !== "EDITOR" && body?.role !== "VIEWER") {
      throw new HttpError(400, "role must be either EDITOR or VIEWER");
    }

    const targetUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, avatarColor: true },
    });

    if (!targetUser) {
      throw new HttpError(404, `No user found with email ${email}`);
    }

    if (targetUser.id === user.id) {
      throw new HttpError(400, "Cannot share a document with its owner");
    }

    await prisma.documentShare.upsert({
      where: {
        documentId_userId: {
          documentId: id,
          userId: targetUser.id,
        },
      },
      update: {
        role: body.role === "EDITOR" ? Role.EDITOR : Role.VIEWER,
      },
      create: {
        documentId: id,
        userId: targetUser.id,
        role: body.role === "EDITOR" ? Role.EDITOR : Role.VIEWER,
      },
    });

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
