import { NextResponse } from "next/server";
import { ValidationError } from "@/domain/errors/app.errors";
import { withErrorHandler } from "@/lib/api-handler";
import { authService } from "@/lib/container";

export const POST = withErrorHandler(async (request) => {
  const body = (await request.json().catch(() => null)) as {
    name?: unknown;
    email?: unknown;
    password?: unknown;
  } | null;

  if (!body || typeof body.name !== "string") {
    throw new ValidationError("name is required");
  }
  if (typeof body.email !== "string") {
    throw new ValidationError("email is required");
  }
  if (typeof body.password !== "string") {
    throw new ValidationError("password is required");
  }

  const user = await authService.registerUser({
    name: body.name,
    email: body.email,
    password: body.password,
  });

  return NextResponse.json({ user }, { status: 201 });
});

