import { NextResponse } from "next/server";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { userService } from "@/lib/container";

export const GET = withErrorHandler(async (request) => {
  const [currentUser, users] = await Promise.all([
    getCurrentUser(request),
    userService.listAll(),
  ]);

  return NextResponse.json({ users, currentUser });
});
