import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Production has one home: Vercel's other addresses for it (the project's
 * *.vercel.app names, a deployment's own URL) send people to the custom
 * domain, same path and query, so links and search results all point at
 * antenna.page. Previews and local dev are left alone.
 */
function toProductionHome(request: NextRequest): NextResponse | null {
  const home = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (process.env.VERCEL_ENV !== "production" || !home) return null;
  const host = request.headers.get("host");
  if (!host || host === home) return null;
  const url = new URL(
    request.nextUrl.pathname + request.nextUrl.search,
    `https://${home}`
  );
  return NextResponse.redirect(url, 308);
}

export async function proxy(request: NextRequest) {
  return toProductionHome(request) ?? updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
