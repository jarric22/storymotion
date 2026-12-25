import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import {
  RESET_COOKIE,
  RESET_EXPIRED,
  RESET_WINDOW_S,
} from "@/lib/passwordReset";
import { createClient } from "@/lib/supabase/server";

/**
 * Handles the link in Supabase's emails: confirm your account, and reset
 * your password (`next` is Set a new password). Two kinds of link: a
 * `code` (works only in the browser that asked) and a `token_hash` (the
 * reset email's template: works on any device).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextParam = searchParams.get("next") ?? "/stories";
  const next =
    nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/stories";
  const resetting = next.startsWith("/login?mode=new");

  const supabase = await createClient();
  const signedIn =
    tokenHash && type
      ? !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error
      : code
        ? !(await supabase.auth.exchangeCodeForSession(code)).error
        : false;

  if (signedIn) {
    const response = NextResponse.redirect(`${origin}${next}`);
    // Set a new password is open only for a while after the link, so a
    // signed-in session alone can't change the password.
    if (resetting) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        response.cookies.set(RESET_COOKIE, user.id, {
          httpOnly: true,
          secure: origin.startsWith("https:"),
          sameSite: "lax",
          path: "/",
          maxAge: RESET_WINDOW_S,
        });
      }
    }
    return response;
  }
  // A reset link that's run out: straight to sending a new one, keeping
  // where they were going (back to a piece from Riff, say).
  if (resetting) {
    const onward = new URL(next, origin).searchParams.get("next");
    return NextResponse.redirect(
      `${origin}/login?mode=reset&error=${encodeURIComponent(RESET_EXPIRED)}${
        onward ? `&next=${encodeURIComponent(onward)}` : ""
      }`
    );
  }
  // Opened in another browser, the email is confirmed but nobody's signed in
  // here: signing in still takes them where they were going.
  return NextResponse.redirect(
    `${origin}/login?error=Could%20not%20confirm%20your%20email${
      next !== "/stories" ? `&next=${encodeURIComponent(next)}` : ""
    }`
  );
}
