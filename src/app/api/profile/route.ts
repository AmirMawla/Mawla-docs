import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { profileService } from "@/lib/container";

export const GET = withErrorHandler(async (request) => {
  const user = await getCurrentUser(request);
  const profile = await profileService.getMyProfile(user.id);
  return NextResponse.json({ profile });
});

export const PATCH = withErrorHandler(async (request) => {
  const user = await getCurrentUser(request);
  const body = (await request.json().catch(() => null)) as {
    name?: unknown;
  } | null;

  if (!body || typeof body.name !== "string") {
    throw new ValidationError("Display name is required");
  }

  const updated = await profileService.updateMyProfile(user.id, {
    name: body.name,
  });

  return NextResponse.json({ user: updated });
});

