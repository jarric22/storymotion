import { NextResponse, type NextRequest } from "next/server";
import { RESET_EXPIRED } from "@/lib/passwordReset";
import { createClient } from "@/lib/supabase/server";

/** Handles the link in Supabase's emails: confirm your account, and
 * reset your password (`next` is Set a new password). */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/stories";
  const next =
    nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/stories";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  // A reset link that's run out: straight to sending a new one.
  if (next.startsWith("/login?mode=new")) {
    return NextResponse.redirect(
      `${origin}/login?mode=reset&error=${encodeURIComponent(RESET_EXPIRED)}`
    );
  }
  return NextResponse.redirect(
    `${origin}/login?error=Could%20not%20confirm%20your%20email`
  );
}
