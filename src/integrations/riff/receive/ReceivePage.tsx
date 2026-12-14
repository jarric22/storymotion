// integration: riff

import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { isPhotoHost } from "@/lib/import/photo";
import { prisma } from "@/lib/prisma";
import {
  fetchRiffPiece,
  HANDOFF_COOKIE,
  readHandoffCookie,
  type RiffPiece,
} from "../server";
import { riffUrl } from "../config";
import { ReceiveRiff, type ReceiveState } from "./ReceiveRiff";

export const metadata: Metadata = {
  title: "Turn your piece into a moving Story · Antenna",
  robots: { index: false },
};

/** The page's picture: the piece's own cover image, else its first photo,
 * when it's on Riff's photo storage. */
function piecePhoto(piece: RiffPiece): string | null {
  const first = piece.html.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1];
  // The cover first; when it isn't on Riff's storage, the first photo.
  for (const src of [piece.cover, first]) {
    if (!src) continue;
    try {
      if (isPhotoHost(new URL(src))) return src;
    } catch {
      // not a link: try the next
    }
  }
  return null;
}

/**
 * Where a writer lands from Riff's "Make an Antenna edition"
 * (`.claude/plans/riff-antenna-page.md` → step 3; DESIGN-SYSTEM.md →
 * Receive page). Riff's ticket comes through `./start` once and becomes the
 * writer's place (a signed cookie for an hour). The page shows their own
 * piece and Make it, for everyone; the state says what comes next: the
 * import (signed in as the piece's author), or an account step first:
 * Switch account (someone else), Welcome back (an account with that
 * email) or Create your account (new to Antenna).
 */
export default async function ReceiveRiffPage({
  searchParams,
}: PageProps<"/import/riff">) {
  // Riff off (src/integrations/riff/config.ts): no receive page.
  if (!riffUrl()) notFound();
  const params = await searchParams;
  if (typeof params.ticket === "string") {
    redirect(`/import/riff/start?ticket=${encodeURIComponent(params.ticket)}`);
  }

  const place = readHandoffCookie((await cookies()).get(HANDOFF_COOKIE)?.value);
  if (!place || params.error === "expired") {
    return <ReceiveRiff state={{ kind: "expired" }} />;
  }

  const [result, user] = await Promise.all([fetchRiffPiece(place), getUser()]);
  if (!result.ok) {
    return (
      <ReceiveRiff
        state={{
          kind: result.reason === "not-found" ? "not-found" : "unreachable",
        }}
      />
    );
  }
  const piece = result.piece;
  const preview = {
    piece: place.piece,
    title: piece.title,
    // Riff's name for the writer only: Riff usernames are internal, never
    // shown.
    author: piece.author.name?.trim() ?? "",
    photo: piecePhoto(piece),
  };

  let state: ReceiveState;
  if (user) {
    const mine =
      user.email?.toLowerCase() === place.email && !!user.email_confirmed_at;
    if (mine) {
      const profile = await prisma.profile.findUnique({
        where: { id: user.id },
        select: { username: true, displayName: true },
      });
      state = {
        kind: "make",
        byline: profile?.displayName?.trim() || profile?.username || "",
      };
    } else {
      state = { kind: "other", signedInAs: user.email ?? "another account" };
    }
  } else {
    const account = await prisma.profile.findUnique({
      where: { email: place.email },
      select: { id: true },
    });
    state = account
      ? { kind: "signin", email: place.email }
      : { kind: "create", email: place.email };
  }

  return <ReceiveRiff state={state} preview={preview} />;
}
