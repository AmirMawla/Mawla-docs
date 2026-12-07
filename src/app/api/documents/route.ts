import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { HttpError, handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  avatarColor: true,
} as const;

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);

    const [ownedDocs, sharedRecords] = await Promise.all([
      prisma.document.findMany({
        where: { ownerId: user.id },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          title: true,
          createdAt: true,
          updatedAt: true,
          ownerId: true,
          owner: { select: USER_SELECT },
          _count: { select: { shares: true, comments: true, versions: true } },
        },
      }),
      prisma.documentShare.findMany({
        where: { userId: user.id },
        orderBy: { document: { updatedAt: "desc" } },
        select: {
          role: true,
          document: {
            select: {
              id: true,
              title: true,
              createdAt: true,
              updatedAt: true,
              ownerId: true,
              owner: { select: USER_SELECT },
              _count: { select: { shares: true, comments: true, versions: true } },
            },
          },
        },
      }),
    ]);

    const owned = ownedDocs.map((doc) => ({
      id: doc.id,
      title: doc.title,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      ownerId: doc.ownerId,
      owner: doc.owner,
      shareCount: doc._count.shares,
      commentCount: doc._count.comments,
      versionCount: doc._count.versions,
      role: "OWNER" as const,
    }));

    const shared = sharedRecords.map((share) => ({
      id: share.document.id,
      title: share.document.title,
      createdAt: share.document.createdAt,
      updatedAt: share.document.updatedAt,
      ownerId: share.document.ownerId,
      owner: share.document.owner,
      shareCount: share.document._count.shares,
      commentCount: share.document._count.comments,
      versionCount: share.document._count.versions,
      role: share.role,
    }));

    return NextResponse.json({ owned, shared });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request);
    const body = (await request.json().catch(() => ({}))) as {
      title?: unknown;
      content?: unknown;
    };

    if (body.title !== undefined && typeof body.title !== "string") {
      throw new HttpError(400, "title must be a string");
    }
    if (body.content !== undefined && typeof body.content !== "string") {
      throw new HttpError(400, "content must be a string");
    }

    const title = body.title?.trim() || "Untitled Document";
    const content = body.content ?? "<p></p>";

    const document = await prisma.$transaction(async (tx) => {
      const created = await tx.document.create({
        data: {
          title,
          content,
          ownerId: user.id,
        },
        include: {
          owner: { select: USER_SELECT },
          _count: { select: { shares: true } },
        },
      });

      await tx.documentVersion.create({
        data: {
          documentId: created.id,
          title: created.title,
          content: created.content,
          createdById: user.id,
          summary: "Initial version",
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
