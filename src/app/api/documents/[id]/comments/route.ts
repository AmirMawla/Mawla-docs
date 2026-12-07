import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { HttpError, handleApiError } from "@/lib/errors";
import { requireAccess } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser(request);
    await requireAccess(id, user.id);

    const payload = (await request.json().catch(() => null)) as {
      body?: unknown;
    } | null;

    const text = typeof payload?.body === "string" ? payload.body.trim() : "";
    if (!text) {
      throw new HttpError(400, "Comment body is required");
    }

    const comment = await prisma.comment.create({
      data: {
        documentId: id,
        authorId: user.id,
        body: text,
      },
      include: {
        author: {
          select: { id: true, name: true, email: true, avatarColor: true },
        },
      },
    });

    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
