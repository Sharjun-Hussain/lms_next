import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

// Public paths: the auth pages and static files. Everything else sits behind
// the NextAuth session-token login wall.
const AUTH_PUBLIC_PREFIXES = [
  "/login",
  "/forgot-password",
  "/reset-password",
  "/privacy-policy",
  "/terms-and-conditions",
  "/l",
  "/verify",
];

export async function middleware(req) {
  // The app may run on several domains, so NEXTAUTH_URL is not set in
  // production and getToken cannot tell which cookie name is in use. Look
  // at the request.
  const secureCookie = req.cookies
    .getAll()
    .some(({ name }) => name.startsWith("__Secure-next-auth.session-token"));
  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
    secureCookie,
  });
  const { pathname } = req.nextUrl;

  // Normalize paths to lowercase so /Users and /users never diverge,
  // except certificate verification codes under /verify/ which may be case-sensitive.
  if (!pathname.startsWith("/verify/")) {
    const lowerPathname = pathname.toLowerCase();
    if (pathname !== lowerPathname) {
      const url = req.nextUrl.clone();
      url.pathname = lowerPathname;
      return NextResponse.redirect(url, { status: 308 });
    }
  }

  // Ignore static assets, images, and manifest files.
  if (
    pathname.endsWith(".webmanifest") ||
    pathname.endsWith(".json") ||
    pathname.endsWith(".ico") ||
    pathname.endsWith(".png") ||
    pathname.endsWith(".svg") ||
    pathname.endsWith(".jpg") ||
    pathname.endsWith(".webp")
  ) {
    return NextResponse.next();
  }

  // Check if the path is public (exact match or nested subpath so "/l" does not expose "/leads").
  if (
    AUTH_PUBLIC_PREFIXES.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    )
  ) {
    return NextResponse.next();
  }

  // If no token exists, redirect to login.
  if (!token) {
    const loginUrl = new URL("/login", req.url);
    if (pathname && pathname !== "/") {
      loginUrl.searchParams.set("redirect", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, manifest files, static assets
     */
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|webmanifest|json|woff2?|ttf|css|js)).*)",
  ],
};
