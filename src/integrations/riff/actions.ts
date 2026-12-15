"use server";

// integration: riff
//
// Riff's server actions: the receive page's (sign in, create an account,
// switch account, read the piece) and the Publish sheet's signed link back
// to Riff.

import { cookies } from "next/headers";
import { getUser } from "@/lib/auth";
import { RESET_UNSENT, sendResetLink } from "@/lib/passwordReset";
import { prisma } from "@/lib/prisma";
import { siteUrl } from "@/lib/site";
import {
  fetchRiffPiece,
  HANDOFF_COOKIE,
  readHandoffCookie,
  type RiffHandoff,
  riffReturnUrl,
} from "./server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { normalizeUsername, usernameProblem } from "@/lib/username";

/**
 * The receive page's actions (`/import/riff`). Every one re-reads the
 * writer's place from its signed cookie: the piece and email come from
 * Riff's ticket, never from the browser.
 */

async function handoff(): Promise<RiffHandoff | null> {
  return readHandoffCookie((await cookies()).get(HANDOFF_COOKIE)?.value);
}

export type ActionResult =
  | { ok: true }
  /** `refresh`: something changed anyway (the account was made), so the
   * page works out who's here again. */
  | { ok: false; error: string; refresh?: boolean };

const EXPIRED =
  "This link from Riff has run out. Go back to Riff and try again.";

/**
 * Forgot password on Welcome back: the link goes to Riff's email for the
 * piece, and comes back here (`/import/riff`, the place kept in its
 * cookie) once the new password is saved.
 */
export async function resetFromRiff(): Promise<ActionResult> {
  const place = await handoff();
  if (!place) return { ok: false, error: EXPIRED };
  const { error } = await sendResetLink(place.email, "/import/riff");
  if (error) {
    return {
      ok: false,
      error:
        error.code === "over_email_send_rate_limit"
          ? "Too many emails just now. Try again in a minute."
          : RESET_UNSENT,
    };
  }
  return { ok: true };
}

/**
 * Sign in as the piece's author: the email is Riff's, the password theirs.
 * An account they never confirmed is confirmed here: Supabase only says
 * "not confirmed" once the password is right, and Riff's ticket vouches
 * for the email, the same reason new accounts skip the email.
 */
export async function signInFromRiff(password: string): Promise<ActionResult> {
  const place = await handoff();
  if (!place) return { ok: false, error: EXPIRED };
  const supabase = await createClient();
  const signIn = () =>
    supabase.auth.signInWithPassword({ email: place.email, password });
  let { error } = await signIn();
  if (error?.code === "email_not_confirmed") {
    const profile = await prisma.profile.findUnique({
      where: { email: place.email },
      select: { id: true },
    });
    const confirmed =
      profile &&
      !(
        await createAdminClient().auth.admin.updateUserById(profile.id, {
          email_confirm: true,
        })
      ).error;
    if (!confirmed) {
      return { ok: false, error: "Couldn't sign you in. Try again." };
    }
    ({ error } = await signIn());
  }
  if (!error) return { ok: true };
  return {
    ok: false,
    error:
      error.code === "invalid_credentials"
        ? "That password isn't right. Try again."
        : "Couldn't sign you in. Try again in a moment.",
  };
}

/**
 * A new Antenna account for the piece's author, already confirmed: Riff
 * confirmed this email, and its signed ticket vouches for it, so there's
 * no confirmation email to wait for. Only ever for an email with no
 * account (an existing one always needs its password). Then signed in.
 */
export async function createAccountFromRiff(input: {
  username: string;
  password: string;
}): Promise<ActionResult> {
  const place = await handoff();
  if (!place) return { ok: false, error: EXPIRED };
  const username = normalizeUsername(input.username);
  const problem = usernameProblem(username);
  if (problem) return { ok: false, error: problem };
  if (input.password.length < 8) {
    return { ok: false, error: "Use at least 8 characters for your password." };
  }
  const [emailTaken, usernameTaken] = await Promise.all([
    prisma.profile.findUnique({ where: { email: place.email } }),
    prisma.profile.findUnique({ where: { username } }),
  ]);
  if (emailTaken) {
    return {
      ok: false,
      error: "You already have an account. Sign in instead.",
    };
  }
  if (usernameTaken) return { ok: false, error: "That username is taken." };

  // The database trigger makes the profile from the username here.
  const { error } = await createAdminClient().auth.admin.createUser({
    email: place.email,
    password: input.password,
    email_confirm: true,
    user_metadata: { username },
  });
  if (error) {
    const taken = await prisma.profile.findUnique({ where: { username } });
    return {
      ok: false,
      error: taken
        ? "That username is taken."
        : "Couldn't create your account. Try again.",
    };
  }
  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: place.email,
    password: input.password,
  });
  return signInError
    ? {
        ok: false,
        error: "Your account is ready. Sign in to continue.",
        refresh: true,
      }
    : { ok: true };
}

/** Sign out of the other account; the writer's place stays. */
export async function switchAccountForRiff(): Promise<ActionResult> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return { ok: true };
}

export type RiffPieceResult =
  | {
      ok: true;
      piece: string;
      title: string;
      html: string;
      cover: string | null;
    }
  | { ok: false; error: string };

/**
 * The piece's words and photos for the import, for its author only: signed
 * in with the ticket's email, confirmed.
 */
export async function readRiffPiece(piece: string): Promise<RiffPieceResult> {
  const place = await handoff();
  if (!place) return { ok: false, error: EXPIRED };
  // The piece this page showed, not one another tab has held since.
  if (place.piece !== piece) {
    return {
      ok: false,
      error: "This page is out of date. Reload it to see your piece.",
    };
  }
  const user = await getUser();
  if (
    !user?.email ||
    user.email.toLowerCase() !== place.email ||
    !user.email_confirmed_at
  ) {
    return { ok: false, error: "Sign in with your Riff email to continue." };
  }
  const result = await fetchRiffPiece(place);
  if (!result.ok) {
    return {
      ok: false,
      error:
        result.reason === "not-found"
          ? "That piece couldn't be found on Riff."
          : "Riff couldn't be reached. Try again in a moment.",
    };
  }
  return {
    ok: true,
    piece,
    title: result.piece.title,
    html: result.piece.html,
    cover: result.piece.cover ?? null,
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type RiffReturnResult =
  | { ok: true; url: string }
  | { ok: false; reason: "signed-out" | "not-found" | "not-live" };

/**
 * The signed link back to the Riff piece a Live story came from (the
 * Publish sheet's "Add to your Riff piece"): signed here, on the server,
 * so the shared secret never reaches the browser. The writer's own story
 * only.
 */
export async function riffReturnLink(
  storyId: string
): Promise<RiffReturnResult> {
  if (!UUID.test(storyId)) return { ok: false, reason: "not-found" };
  const user = await getUser();
  if (!user) return { ok: false, reason: "signed-out" };
  const story = await prisma.story.findFirst({
    where: { id: storyId, authorId: user.id },
    select: {
      slug: true,
      status: true,
      sourceUrl: true,
      author: { select: { username: true } },
    },
  });
  if (!story) return { ok: false, reason: "not-found" };
  if (story.status !== "published") return { ok: false, reason: "not-live" };
  const url = riffReturnUrl(
    story.sourceUrl ?? undefined,
    story.author.username,
    story.slug,
    siteUrl()
  );
  return url ? { ok: true, url } : { ok: false, reason: "not-found" };
}
