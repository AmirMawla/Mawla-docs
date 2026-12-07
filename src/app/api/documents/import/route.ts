import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { HttpError, handleApiError } from "@/lib/errors";
import { parseImportedFile } from "@/lib/file-parser";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    const formData = await request.formData().catch(() => null);

    if (!formData) {
      throw new HttpError(400, "Expected multipart/form-data request");
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
      throw new HttpError(400, "A file field is required");
    }

    const rawText = await file.text();
    const parsed = await parseImportedFile(file.name, file.size, rawText);

    const document = await prisma.$transaction(async (tx) => {
      const created = await tx.document.create({
        data: {
          title: parsed.title,
          content: parsed.content,
          ownerId: user.id,
        },
        include: {
          owner: {
            select: { id: true, name: true, email: true, avatarColor: true },
          },
          _count: { select: { shares: true } },
        },
      });

      await tx.documentVersion.create({
        data: {
          documentId: created.id,
          title: created.title,
          content: created.content,
          createdById: user.id,
          summary: `Imported from ${file.name}`,
        },
      });

      return created;
    });

    return NextResponse.json(
      {
        document: {
          id: document.id,
          title: document.title,
          content: document.content,
          createdAt: document.createdAt,
          updatedAt: document.updatedAt,
          ownerId: document.ownerId,
          owner: document.owner,
          shareCount: document._count.shares,
          role: "OWNER" as const,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
