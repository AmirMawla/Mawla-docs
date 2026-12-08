import { decode } from "next-auth/jwt";

const SESSION_COOKIE_NAMES = [
  "__Secure-authjs.session-token",
  "authjs.session-token",
  "__Secure-next-auth.session-token",
  "next-auth.session-token",
] as const;

export interface AuthenticatedWsUser {
  userId: string;
}

export function parseCookieHeader(
  cookieHeader: string | undefined
): Record<string, string> {
  if (!cookieHeader) return {};
  const cookies: Record<string, string> = {};

  for (const part of cookieHeader.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const rawVal = part.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
  }

  return cookies;
}

function readCookieWithChunks(
  cookies: Record<string, string>,
  baseName: string
): string | null {
  if (cookies[baseName]) {
    return cookies[baseName];
  }

  const chunkKeys = Object.keys(cookies)
    .filter((key) => key.startsWith(`${baseName}.`))
    .sort((a, b) => {
      const idxA = Number(a.slice(baseName.length + 1));
      const idxB = Number(b.slice(baseName.length + 1));
      return idxA - idxB;
    });

  if (chunkKeys.length === 0) {
    return null;
  }

  return chunkKeys.map((k) => cookies[k]).join("");
}

function resolveCandidateSecrets(): string[] {
  const candidates = [
    process.env.AUTH_SECRET?.trim(),
    process.env.JWT_SECRET?.trim(),
    process.env.NODE_ENV !== "production"
      ? "ajaia-docs-dev-secret-change-in-production"
      : undefined,
  ].filter((value): value is string => Boolean(value));

  return Array.from(new Set(candidates));
}

export async function authenticateWsCookie(
  cookieHeader: string | undefined
): Promise<AuthenticatedWsUser | null> {
  const cookies = parseCookieHeader(cookieHeader);
  const secrets = resolveCandidateSecrets();
  if (secrets.length === 0) return null;

  for (const cookieName of SESSION_COOKIE_NAMES) {
    const token = readCookieWithChunks(cookies, cookieName);
    if (!token) continue;

    for (const secret of secrets) {
      try {
        const decoded = await decode({
          token,
          secret,
          salt: cookieName,
        });
        const idCandidate = decoded?.id ?? decoded?.sub;
        if (typeof idCandidate === "string" && idCandidate.trim()) {
          return { userId: idCandidate.trim() };
        }
      } catch {
        // Try next secret or cookie variant
      }
    }
  }

  return null;
}
