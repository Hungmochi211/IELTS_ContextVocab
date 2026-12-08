import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

const PUBLIC_API_PREFIXES = ["/api/auth", "/api/health"];
const PROTECTED_APP_PREFIXES = [
  "/app",
  "/dashboard",
  "/import",
  "/lessons",
  "/practice",
  "/vault",
  "/review",
  "/profile",
];

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isAuthenticated = Boolean(req.auth?.user?.id);

  if (pathname.startsWith("/api/")) {
    const isPublicApi = PUBLIC_API_PREFIXES.some((prefix) =>
      pathname.startsWith(prefix)
    );
    if (!isPublicApi && !isAuthenticated) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in." },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  const isProtectedPage = PROTECTED_APP_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtectedPage && !isAuthenticated) {
    const loginUrl = new URL("/login", req.nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", pathname + req.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }

  if ((pathname === "/login" || pathname === "/register") && isAuthenticated) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl.origin));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/api/:path*",
    "/app/:path*",
    "/dashboard/:path*",
    "/import/:path*",
    "/lessons/:path*",
    "/practice/:path*",
    "/vault/:path*",
    "/review/:path*",
    "/profile/:path*",
    "/login",
    "/register",
  ],
};
