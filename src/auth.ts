import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { authConfig } from "@/auth.config";
import { authService, emailQueuePublisher } from "@/lib/container";
import { prisma } from "@/lib/prisma";

const googleClientId =
  process.env.GOOGLE_OAUTH_CLIENT_ID?.trim() ||
  process.env.GOOGLE_CLIENT_ID?.trim() ||
  process.env.AUTH_GOOGLE_ID?.trim() ||
  "";
const googleClientSecret =
  process.env.GOOGLE_OAUTH_CLIENT_SECRIT?.trim() ||
  process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim() ||
  process.env.GOOGLE_CLIENT_SECRET?.trim() ||
  process.env.AUTH_GOOGLE_SECRET?.trim() ||
  "";

const baseAdapter = PrismaAdapter(
  prisma as unknown as Parameters<typeof PrismaAdapter>[0]
);

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: {
    ...baseAdapter,
    async createUser(data) {
      if (!baseAdapter.createUser) {
        throw new Error("PrismaAdapter.createUser is unavailable");
      }
      const fallbackName =
        typeof data.email === "string" && data.email.includes("@")
          ? data.email.split("@")[0]
          : "User";
      return baseAdapter.createUser({
        ...data,
        name: data.name?.trim() || fallbackName,
        image: data.image || "/avatars/default-user.svg",
      });
    },
  },
  providers: [
    Google({
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      allowDangerousEmailAccountLinking: true,
    }),
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email =
          typeof credentials?.email === "string" ? credentials.email : "";
        const password =
          typeof credentials?.password === "string" ? credentials.password : "";

        const user = await authService.verifyCredentials(email, password);
        if (!user) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image ?? null,
          avatarColor: user.avatarColor,
        };
      },
    }),
  ],
  events: {
    createUser({ user }) {
      if (user.email) {
        void emailQueuePublisher
          .publishWelcomeEmail({
            to: user.email,
            name: user.name ?? "there",
          })
          .catch((err) => {
            console.error(
              "[Auth.js] Failed to queue welcome email for new OAuth user:",
              err
            );
          });
      }
    },
  },
});

