import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { isPhotoHost } from "@/lib/import/photo";
import { prisma } from "@/lib/prisma";
import {
  fetchRiffPiece,
  HANDOFF_COOKIE,
  readHandoffCookie,
  type RiffPiece,
} from "@/lib/riff";
import { normalizeUsername, usernameProblem } from "@/lib/username";
import { ReceiveRiff, type ReceiveState } from "./ReceiveRiff";

export const metadata: Metadata = {
  title: "Turn your piece into a moving Story · Antenna",
  robots: { index: false },
};

/** The page's picture: the piece's own cover image, else its first photo,
 * when it's on Riff's photo storage. */
function piecePhoto(piece: RiffPiece): string | null {
  const src =
    piece.cover || piece.html.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1];
  if (!src) return null;
  try {
    return isPhotoHost(new URL(src)) ? src : null;
  } catch {
    return null;
  }
}

/** A username to suggest for a new writer: Riff's, if it fits and is free. */
async function suggestedUsername(piece: RiffPiece): Promise<string> {
  const riff = normalizeUsername(piece.author.username ?? "");
  if (!riff || usernameProblem(riff)) return "";
  const taken = await prisma.profile.findUnique({ where: { username: riff } });
  return taken ? "" : riff;
}

/**
 * Where a writer lands from Riff's "Make an Antenna edition"
 * (`.claude/plans/riff-antenna-page.md` → step 3; DESIGN-SYSTEM.md →
 * Receive page). Riff's ticket comes through `./start` once and becomes the
 * writer's place (a signed cookie for an hour). The page shows their own
 * piece and one button that fits who's here: Make it (signed in as the
 * piece's author), Switch account (someone else), Sign in to continue (an
 * account with that email), or Create my account (new to Antenna).
 */
export default async function ReceiveRiffPage({
  searchParams,
}: PageProps<"/import/riff">) {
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
    title: piece.title,
    author: piece.author.name ?? piece.author.username ?? "",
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
      : {
          kind: "create",
          email: place.email,
          username: await suggestedUsername(piece),
        };
  }

  return <ReceiveRiff state={state} preview={preview} />;
}
