"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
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

function signUpError(message: string): never {
  redirect(`/login?mode=signup&error=${encodeURIComponent(message)}`);
}

export async function signUp(formData: FormData) {
  // The database trigger saves the username on the new profile.
  const username = normalizeUsername(String(formData.get("username") ?? ""));
  const problem = usernameProblem(username);
  if (problem) signUpError(problem);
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
      emailRedirectTo: `${origin}/auth/callback`,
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
      "/login?message=Check%20your%20email%20to%20confirm%20your%20account"
    );
  }
  redirect("/stories");
}
