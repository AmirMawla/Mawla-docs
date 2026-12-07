import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { handleApiError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const [currentUser, users] = await Promise.all([
      getCurrentUser(request),
      prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          avatarColor: true,
        },
        orderBy: { name: "asc" },
      }),
    ]);

    return NextResponse.json({
      users,
      currentUser: {
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        avatarColor: currentUser.avatarColor,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
