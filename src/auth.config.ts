import type { NextAuthConfig } from "next-auth";

const authSecret =
  process.env.AUTH_SECRET?.trim() ||
  process.env.JWT_SECRET?.trim() ||
  (process.env.NEXT_PHASE === "phase-production-build"
    ? "build-time-placeholder-secret"
    : process.env.NODE_ENV !== "production"
      ? "ajaia-docs-dev-secret-change-in-production"
      : undefined);

export const authConfig = {
  secret: authSecret,
  trustHost: true,
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  providers: [],
  callbacks: {
    jwt({ token, user, trigger, session }) {
      if (user) {
        if (user.id) {
          token.id = user.id;
        }
        token.name = user.name;
        token.avatarColor = user.avatarColor ?? "#0f766e";
        if (user.image !== undefined) {
          token.picture = user.image;
        }
      }
      if (trigger === "update" && session && typeof session === "object") {
        const updatePayload = session as {
          name?: unknown;
          image?: unknown;
        };
        if (typeof updatePayload.name === "string" && updatePayload.name.trim()) {
          token.name = updatePayload.name.trim();
        }
        if (
          updatePayload.image === null ||
          typeof updatePayload.image === "string"
        ) {
          token.picture = updatePayload.image;
        }
      }
      return token;
    },
    redirect({ url, baseUrl }) {
      const normalizedBase = baseUrl.includes("://0.0.0.0")
        ? process.env.FRONTEND_URL?.trim() || "http://localhost:3000"
        : baseUrl;

      if (url.startsWith("/")) {
        return `${normalizedBase}${url}`;
      }

      try {
        const target = new URL(url);
        if (target.hostname === "0.0.0.0") {
          const base = new URL(normalizedBase);
          target.protocol = base.protocol;
          target.hostname = base.hostname;
          target.port = base.port;
        }
        if (target.origin === new URL(normalizedBase).origin) {
          return target.toString();
        }
      } catch {
        // Fallback safely to base URL
      }

      return normalizedBase;
    },
    session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = String(token.id);
        if (typeof token.name === "string") {
          session.user.name = token.name;
        }
        session.user.avatarColor =
          typeof token.avatarColor === "string" ? token.avatarColor : "#0f766e";
        session.user.image =
          typeof token.picture === "string" ? token.picture : null;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;

