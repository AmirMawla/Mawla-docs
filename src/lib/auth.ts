import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import type { User } from "@/generated/prisma/client";
import { HttpError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

export const USER_COOKIE_NAME = "ajaia_user_id";
export const DEFAULT_FALLBACK_EMAIL = "amir@ajaia.ai";

function parseCookieHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const [rawKey, ...rest] = pair.trim().split("=");
    if (rawKey === name) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

export async function getCurrentUser(request?: NextRequest | Request): Promise<User> {
  let requestedUserId: string | null = null;

  if (request) {
    const headerUserId = request.headers.get("x-user-id")?.trim();
    if (headerUserId) {
      requestedUserId = headerUserId;
    } else if ("cookies" in request && typeof request.cookies?.get === "function") {
      requestedUserId = request.cookies.get(USER_COOKIE_NAME)?.value ?? null;
    } else {
      requestedUserId = parseCookieHeader(request.headers.get("cookie"), USER_COOKIE_NAME);
    }
  } else {
    const cookieStore = await cookies();
    requestedUserId = cookieStore.get(USER_COOKIE_NAME)?.value ?? null;
  }

  if (requestedUserId) {
    const user = await prisma.user.findUnique({ where: { id: requestedUserId } });
    if (user) return user;
  }

  const fallbackUser = await prisma.user.findUnique({
    where: { email: DEFAULT_FALLBACK_EMAIL },
  });

  if (!fallbackUser) {
    throw new HttpError(401, "No active user found");
  }

  return fallbackUser;
}
