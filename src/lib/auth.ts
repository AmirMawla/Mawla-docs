import type { NextRequest } from "next/server";
import { auth } from "@/auth";
import { UnauthorizedError } from "@/domain/errors/app.errors";
import type { UserDTO } from "@/domain/types";
import { userService } from "@/lib/container";

export async function getCurrentUser(
  _request?: NextRequest | Request
): Promise<UserDTO> {
  void _request;
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    throw new UnauthorizedError("Authentication required");
  }

  try {
    return await userService.getByIdOrThrow(userId);
  } catch {
    throw new UnauthorizedError("Authentication required");
  }
}
