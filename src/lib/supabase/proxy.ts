import { createServerClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";
import { NextResponse, type NextRequest } from "next/server";

/** Paths that require a signed-in user. Everything else is public. */
const PROTECTED_PREFIXES = ["/stories", "/edit"];

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // Refreshes the auth token when it has run out (do not remove), and
  // checks its signature here against Supabase's published keys: no call
  // to Supabase on every request.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims.sub ?? null;

  const path = request.nextUrl.pathname;
  // Whole path segments only: /edit/… is protected, /edith/… (a writer's
  // story link) is not.
  const isProtected = PROTECTED_PREFIXES.some(
    (p) => path === p || path.startsWith(`${p}/`)
  );
  // Pages only: the editor's server actions (POSTs to its own path) run
  // and answer "signed-out" themselves, so a writer mid-edit sees the
  // sign-in banner rather than a failed save.
  const isPage = request.method === "GET" || request.method === "HEAD";
  if (!user && isProtected && isPage) {
    // A fresh /login with the whole address to come back to, query and
    // all (`?publish` opens the Publish sheet, `?show=live` the Live tab).
    const url = new URL("/login", request.nextUrl.origin);
    url.searchParams.set("next", `${path}${request.nextUrl.search}`);
    return NextResponse.redirect(url);
  }

  return response;
}
