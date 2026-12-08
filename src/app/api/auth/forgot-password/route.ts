import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";
import { authService } from "@/lib/container";

export const POST = withErrorHandler(async (request) => {
  const body = (await request.json().catch(() => null)) as {
    email?: unknown;
  } | null;

  if (!body || typeof body.email !== "string") {
    throw new ValidationError("email is required");
  }

  const result = await authService.requestPasswordReset(body.email);
  return NextResponse.json(result);
});

