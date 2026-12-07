import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";
import { USER_COOKIE_NAME } from "@/lib/auth";
import { userService } from "@/lib/container";

export const POST = withErrorHandler(async (request) => {
  const body = (await request.json().catch(() => null)) as {
    userId?: unknown;
  } | null;

  const userId = typeof body?.userId === "string" ? body.userId.trim() : "";
  if (!userId) {
    throw new ValidationError("userId is required");
  }

  const user = await userService.getByIdOrThrow(userId);

  const response = NextResponse.json({ currentUser: user });
  response.cookies.set(USER_COOKIE_NAME, user.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
});
