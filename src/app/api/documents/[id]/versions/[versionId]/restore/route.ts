import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { HttpError, handleApiError } from "@/lib/errors";
import { requireEditAccess } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string; versionId: string }> };

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  avatarColor: true,
} as const;

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id, versionId } = await context.params;
    const user = await getCurrentUser(request);
    await requireEditAccess(id, user.id);

    const version = await prisma.documentVersion.findFirst({
      where: { id: versionId, documentId: id },
    });

    if (!version) {
      throw new HttpError(404, "Version not found for this document");
    }

    const timestampLabel = version.createdAt.toISOString().slice(0, 16).replace("T", " ");

    const result = await prisma.$transaction(async (tx) => {
      const updatedDoc = await tx.document.update({
        where: { id },
        data: {
          title: version.title,
          content: version.content,
        },
        include: {
          owner: { select: USER_SELECT },
        },
      });

      const restoredVersion = await tx.documentVersion.create({
        data: {
          documentId: id,
          title: version.title,
          content: version.content,
          createdById: user.id,
          summary: `Restored from version (${timestampLabel})`,
        },
        include: {
          createdBy: { select: USER_SELECT },
        },
      });

      return { updatedDoc, restoredVersion };
    });

    return NextResponse.json({
      document: result.updatedDoc,
      restoredVersion: result.restoredVersion,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
