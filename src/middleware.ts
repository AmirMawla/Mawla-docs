import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

const PUBLIC_AUTH_ROUTES = new Set([
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
]);

function isProtectedPath(pathname: string): boolean {
  return (
    pathname.startsWith("/workspace") ||
    pathname.startsWith("/documents") ||
    pathname.startsWith("/profile")
  );
}

export default auth((req) => {
  const { pathname, search } = req.nextUrl;
  const isAuthenticated = Boolean(req.auth?.user);

  if (pathname.startsWith("/api/auth") || pathname === "/api/health") {
    return NextResponse.next();
  }

  if (isProtectedPath(pathname) && !isAuthenticated) {
    const loginUrl = new URL("/login", req.nextUrl.origin);
    const callbackUrl = `${pathname}${search}`;
    if (callbackUrl && callbackUrl !== "/") {
      loginUrl.searchParams.set("callbackUrl", callbackUrl);
    }
    return NextResponse.redirect(loginUrl);
  }

  if (PUBLIC_AUTH_ROUTES.has(pathname) && isAuthenticated) {
    return NextResponse.redirect(new URL("/documents", req.nextUrl.origin));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/",
    "/workspace/:path*",
    "/documents/:path*",
    "/profile",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
  ],
};
