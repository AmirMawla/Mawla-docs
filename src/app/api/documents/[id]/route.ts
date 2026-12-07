import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { HttpError, handleApiError } from "@/lib/errors";
import {
  requireAccess,
  requireEditAccess,
  requireOwnerAccess,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  avatarColor: true,
} as const;

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser(request);
    const effectiveRole = await requireAccess(id, user.id);

    const document = await prisma.document.findUnique({
      where: { id },
      include: {
        owner: { select: USER_SELECT },
        shares: {
          orderBy: { createdAt: "asc" },
          include: { user: { select: USER_SELECT } },
        },
        comments: {
          orderBy: { createdAt: "asc" },
          include: { author: { select: USER_SELECT } },
        },
        versions: {
          orderBy: { createdAt: "desc" },
          include: { createdBy: { select: USER_SELECT } },
        },
      },
    });

    if (!document) {
      throw new HttpError(404, "Document not found");
    }

    return NextResponse.json({
      document,
      effectiveRole,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser(request);
    await requireEditAccess(id, user.id);

    const body = (await request.json().catch(() => null)) as {
      title?: unknown;
      content?: unknown;
      createSnapshot?: unknown;
      summary?: unknown;
    } | null;

    if (!body) {
      throw new HttpError(400, "Invalid JSON body");
    }

    if (body.title !== undefined && typeof body.title !== "string") {
      throw new HttpError(400, "title must be a string");
    }
    if (body.content !== undefined && typeof body.content !== "string") {
      throw new HttpError(400, "content must be a string");
    }
    if (body.summary !== undefined && typeof body.summary !== "string") {
      throw new HttpError(400, "summary must be a string");
    }

    const existing = await prisma.document.findUnique({
      where: { id },
      select: { id: true, title: true, content: true },
    });

    if (!existing) {
      throw new HttpError(404, "Document not found");
    }

    const nextTitle =
      body.title !== undefined
        ? body.title.trim() || "Untitled Document"
        : existing.title;
    const nextContent =
      body.content !== undefined ? body.content : existing.content;

    const createSnapshot = body.createSnapshot === true;
    const contentChangedSignificantly =
      body.content !== undefined &&
      nextContent !== existing.content &&
      Math.abs(nextContent.length - existing.content.length) >= 120;

    const updated = await prisma.$transaction(async (tx) => {
      const doc = await tx.document.update({
        where: { id },
        data: {
          title: nextTitle,
          content: nextContent,
        },
        include: {
          owner: { select: USER_SELECT },
        },
      });

      let createdVersion = null;
      if (createSnapshot || contentChangedSignificantly) {
        createdVersion = await tx.documentVersion.create({
          data: {
            documentId: id,
            title: doc.title,
            content: doc.content,
            createdById: user.id,
            summary:
              typeof body.summary === "string" && body.summary.trim()
                ? body.summary.trim()
                : createSnapshot
                  ? "Saved changes"
                  : "Auto-saved milestone",
          },
          include: {
            createdBy: { select: USER_SELECT },
          },
        });
      }

      return { doc, createdVersion };
    });

    return NextResponse.json({
      document: updated.doc,
      createdVersion: updated.createdVersion,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser(request);
    await requireOwnerAccess(id, user.id);

    await prisma.document.delete({ where: { id } });

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    return handleApiError(error);
  }
}
