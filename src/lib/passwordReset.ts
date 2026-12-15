import { cookies, headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

/**
 * Email a link to set a new password. The link signs the writer in
 * (`/auth/callback`) and lands on Set a new password, which goes on to
 * `next` once it's saved. Server only.
 */
export async function sendResetLink(email: string, next = "/stories") {
  const origin =
    (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const landing = `/login?mode=new${
    next !== "/stories" ? `&next=${encodeURIComponent(next)}` : ""
  }`;
  const supabase = await createClient();
  return supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(landing)}`,
  });
}

/** What the writer sees once a link is sent: the same whether or not
 * there's an account (nobody learns who has one). */
/** The link works only in the browser that asked (Supabase's built-in
 * email sends a `code` link; the any-device template needs custom SMTP). */
export const RESET_SENT =
  "If there's an account for that email, a link to reset your password is on its way. Open it on this device.";

/** A reset link that's run out or was already used. */
export const RESET_EXPIRED =
  "That link has run out or was already used. Send a new one.";

/** Couldn't send: a real failure (Supabase answers unknown emails as sent). */
export const RESET_UNSENT = "Couldn't send the email. Try again.";

/** Set a new password stays open this long after the reset link. */
export const RESET_WINDOW_S = 15 * 60;
/** Marks a session as signed in by a reset link: holds the user's id. */
export const RESET_COOKIE = "antenna_reset";

/** Whether this signed-in user arrived by a reset link, just now. */
export async function cameFromResetLink(userId: string): Promise<boolean> {
  return (await cookies()).get(RESET_COOKIE)?.value === userId;
}

/** Shortest password Antenna takes (the forms say so too). */
export const MIN_PASSWORD = 8;
