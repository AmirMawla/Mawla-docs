import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { authConfig } from "@/auth.config";
import { authService, emailQueuePublisher } from "@/lib/container";
import { prisma } from "@/lib/prisma";

const googleClientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim() ?? "";
const googleClientSecret =
  process.env.GOOGLE_OAUTH_CLIENT_SECRIT?.trim() ??
  process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim() ??
  "";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(
    prisma as unknown as Parameters<typeof PrismaAdapter>[0]
  ),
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
    async createUser({ user }) {
      if (user.email) {
        try {
          await emailQueuePublisher.publishWelcomeEmail({
            to: user.email,
            name: user.name ?? "there",
          });
        } catch (err) {
          console.error(
            "[Auth.js] Failed to queue welcome email for new OAuth user:",
            err
          );
        }
      }
    },
  },
});

