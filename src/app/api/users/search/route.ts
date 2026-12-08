import { NextResponse } from "next/server";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { userService } from "@/lib/container";

export const GET = withErrorHandler(async (request) => {
  await getCurrentUser(request);

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";
  const rawLimit = Number(searchParams.get("limit") ?? "10");
  const limit = Number.isFinite(rawLimit) ? rawLimit : 10;

  const users = await userService.searchUsers(query, limit);
  return NextResponse.json({ users });
});
