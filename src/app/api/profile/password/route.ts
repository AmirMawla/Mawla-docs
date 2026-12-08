import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";
import { getCurrentUser } from "@/lib/auth";
import { profileService } from "@/lib/container";

export const PATCH = withErrorHandler(async (request) => {
  const user = await getCurrentUser(request);
  const body = (await request.json().catch(() => null)) as {
    currentPassword?: unknown;
    newPassword?: unknown;
  } | null;

  if (!body || typeof body.newPassword !== "string") {
    throw new ValidationError("New password is required");
  }

  if (
    body.currentPassword !== undefined &&
    typeof body.currentPassword !== "string"
  ) {
    throw new ValidationError("Current password must be a string");
  }

  const result = await profileService.changePassword(user.id, {
    currentPassword: body.currentPassword,
    newPassword: body.newPassword,
  });

  return NextResponse.json(result);
});

