import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";
import { authService } from "@/lib/container";

export const POST = withErrorHandler(async (request) => {
  const body = (await request.json().catch(() => null)) as {
    token?: unknown;
    password?: unknown;
    newPassword?: unknown;
  } | null;

  if (!body || typeof body.token !== "string") {
    throw new ValidationError("Reset token is required");
  }

  const nextPassword =
    typeof body.password === "string"
      ? body.password
      : typeof body.newPassword === "string"
        ? body.newPassword
        : null;

  if (nextPassword === null) {
    throw new ValidationError("New password is required");
  }

  const result = await authService.resetPassword(body.token, nextPassword);
  return NextResponse.json(result);
});

