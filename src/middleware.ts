import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

const protectedRoutes = [
  "/onboarding", "/dashboard", "/career", "/roadmap", "/resume", "/interview",
  "/goals", "/learning", "/profile", "/applications", "/insights", "/career-os",
  "/network", "/interview-intelligence", "/outcomes", "/admin",
];

function isProtectedPath(pathname: string) {
  return pathname === "/api" || pathname.startsWith("/api/") ||
    protectedRoutes.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

const clerkHandler = clerkMiddleware(async (auth, req) => {
  if (isProtectedPath(req.nextUrl.pathname)) await auth.protect();
});

export default function middleware(req: NextRequest, event: Parameters<typeof clerkHandler>[1]) {
  const authConfigured = Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() &&
      process.env.CLERK_SECRET_KEY?.trim(),
  );
  if (!authConfigured) {
    if (!isProtectedPath(req.nextUrl.pathname)) return NextResponse.next();
    if (req.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Authentication is not configured." }, { status: 503 });
    }
    return NextResponse.redirect(new URL("/auth-setup", req.url));
  }
  return clerkHandler(req, event);
}

export const config = { matcher: ["/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|png|gif|svg|webp|ico|woff2?|ttf|map)).*)", "/(api|trpc)(.*)"] };
