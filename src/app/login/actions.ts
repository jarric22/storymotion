"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  cameFromResetLink,
  MIN_PASSWORD,
  RESET_COOKIE,
  RESET_EXPIRED,
  RESET_SENT,
  RESET_UNSENT,
  sendResetLink,
} from "@/lib/passwordReset";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { normalizeUsername, usernameProblem } from "@/lib/username";

/**
 * Where to go after signing in: a path on this site only. Parsed against a
 * stand-in origin, so "//evil.com", "/\\evil.com" (browsers read a backslash
 * as a slash) and "https://…" all land elsewhere and fall back to Your
 * stories.
 */
function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "";
  const origin = "https://antenna.invalid";
  if (!next.startsWith("/") || next.includes("\\")) return "/stories";
  try {
    const url = new URL(next, origin);
    return url.origin === origin
      ? `${url.pathname}${url.search}${url.hash}`
      : "/stories";
  } catch {
    return "/stories";
  }
}

export async function signIn(formData: FormData) {
  const supabase = await createClient();
  const next = safeNext(formData.get("next"));
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (error) {
    redirect(
      `/login?error=${encodeURIComponent(error.message)}&next=${encodeURIComponent(next)}`
    );
  }
  redirect(next);
}

/** `&next=…`, to keep where they were going; nothing for Your stories. */
const keep = (next: string) =>
  next !== "/stories" ? `&next=${encodeURIComponent(next)}` : "";

export async function signUp(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const signUpError = (message: string): never =>
    redirect(
      `/login?mode=signup&error=${encodeURIComponent(message)}${keep(next)}`
    );
  // The database trigger saves the username on the new profile.
  const username = normalizeUsername(String(formData.get("username") ?? ""));
  const problem = usernameProblem(username);
  if (problem) return signUpError(problem);
  if (await prisma.profile.findUnique({ where: { username } })) {
    signUpError("That username is taken.");
  }

  const supabase = await createClient();
  const origin =
    (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const { data, error } = await supabase.auth.signUp({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    options: {
      // The confirmation link brings them back to where they were going
      // (a pitched story to make theirs, say).
      emailRedirectTo: `${origin}/auth/callback${
        next !== "/stories" ? `?next=${encodeURIComponent(next)}` : ""
      }`,
      data: { username },
    },
  });
  if (error) {
    // The profile trigger failed: say "taken" only if someone really took
    // the username between the check above and sign-up.
    if (error.message.includes("Database error saving new user")) {
      const taken = await prisma.profile.findUnique({ where: { username } });
      signUpError(
        taken
          ? "That username is taken."
          : "Couldn't create your account. Try again."
      );
    }
    signUpError(error.message);
  }
  // If email confirmation is on, there is no session yet.
  if (!data.session) {
    redirect(
      `/login?message=${encodeURIComponent("Check your email to confirm your account. Open the link on this device.")}${keep(next)}`
    );
  }
  redirect(next);
}

/** Forgot password: email a link to set a new one. */
export async function requestReset(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const keepNext =
    next !== "/stories" ? `&next=${encodeURIComponent(next)}` : "";
  const email = String(formData.get("email") ?? "").trim();
  const { error } = await sendResetLink(email, next);
  // Supabase answers an unknown email as sent, so an error is a real
  // failure (too many asked for, or the email couldn't go).
  if (error) {
    const problem =
      error.code === "over_email_send_rate_limit"
        ? "Too many emails just now. Try again in a minute."
        : RESET_UNSENT;
    redirect(
      `/login?mode=reset&error=${encodeURIComponent(problem)}${keepNext}`
    );
  }
  redirect(
    `/login?mode=reset&message=${encodeURIComponent(RESET_SENT)}${keepNext}`
  );
}

/** Set a new password, signed in by the reset link; then on to `next`. */
export async function setNewPassword(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const keepNext =
    next !== "/stories" ? `&next=${encodeURIComponent(next)}` : "";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // Only just after a reset link: a session alone can't change it.
  if (!user || !(await cameFromResetLink(user.id))) {
    redirect(
      `/login?mode=reset&error=${encodeURIComponent(RESET_EXPIRED)}${keepNext}`
    );
  }
  const password = String(formData.get("password") ?? "");
  if (password.length < MIN_PASSWORD) {
    redirect(
      `/login?mode=new&error=${encodeURIComponent(`Use at least ${MIN_PASSWORD} characters.`)}${keepNext}`
    );
  }
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    redirect(
      `/login?mode=new&error=${encodeURIComponent(
        error.code === "same_password"
          ? "That's your current password. Choose a new one."
          : error.message
      )}${keepNext}`
    );
  }
  (await cookies()).delete(RESET_COOKIE);
  redirect(next);
}
