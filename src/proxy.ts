import { NextResponse, type NextRequest } from "next/server";
import { siteUrl } from "@/lib/site";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Production has one home (`siteUrl()`: antenna.page): page loads on
 * Vercel's own addresses for it (the project's and each deployment's
 * `*.vercel.app` names) go there with a 308, same path and query. Only
 * page loads (GET, HEAD): a save posted from an old tab still reaches the
 * app. Custom domains (www → antenna.page) are Vercel's own redirects, so
 * they're left alone here; previews and local dev too.
 */
function toProductionHome(request: NextRequest): NextResponse | null {
  if (process.env.VERCEL_ENV !== "production") return null;
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const host = request.headers.get("host") ?? "";
  if (!host.endsWith(".vercel.app")) return null;
  const home = new URL(siteUrl());
  if (home.host === host) return null;
  const url = new URL(
    request.nextUrl.pathname + request.nextUrl.search,
    home.origin
  );
  return NextResponse.redirect(url, 308);
}

/** `/Substack`, as people write the name, is `/substack`. */
function toSubstackPage(request: NextRequest): NextResponse | null {
  const { pathname } = request.nextUrl;
  if (pathname === "/substack" || pathname.toLowerCase() !== "/substack") {
    return null;
  }
  const url = request.nextUrl.clone();
  url.pathname = "/substack";
  return NextResponse.redirect(url, 308);
}

export async function proxy(request: NextRequest) {
  return (
    toProductionHome(request) ??
    toSubstackPage(request) ??
    updateSession(request)
  );
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
