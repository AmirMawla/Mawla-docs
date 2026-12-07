import { NextRequest, NextResponse } from "next/server";
import { USER_COOKIE_NAME } from "@/lib/auth";
import { HttpError, handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as {
      userId?: unknown;
    } | null;

    const userId = typeof body?.userId === "string" ? body.userId.trim() : "";
    if (!userId) {
      throw new HttpError(400, "userId is required");
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        avatarColor: true,
      },
    });

    if (!user) {
      throw new HttpError(404, "User not found");
    }

    const response = NextResponse.json({ currentUser: user });
    response.cookies.set(USER_COOKIE_NAME, user.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
