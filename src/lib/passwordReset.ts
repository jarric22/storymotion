import { headers } from "next/headers";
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
export const RESET_SENT =
  "If there's an account for that email, a link to reset your password is on its way.";

/** A reset link that's run out or was already used. */
export const RESET_EXPIRED =
  "That link has run out or was already used. Send a new one.";
