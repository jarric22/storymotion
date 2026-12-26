"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { getSignedIn, getUser } from "@/lib/auth";
import { firstFree, slugFrom } from "@/lib/story/slug";
import { refreshStoryLinks } from "@/lib/story/db";
import { takenSlugs } from "@/lib/story/slug-server";
import { fetchRemote } from "@/lib/import/remote";
import { deleteAccountData } from "@/lib/account";
import { removeStoryFolder } from "@/lib/media/store";
import { MAX_PITCHES_PER_MEMBER, MAX_STORIES_PER_WRITER } from "@/lib/limits";
import { canPitch, newToken } from "@/lib/pitch";
import { prisma } from "@/lib/prisma";
// integration: riff (Riff links in the link bar; a draft keeps its piece's
// link)
import { originalPost } from "@/integrations/riff/config";
import {
  pieceLinkFor,
  readRiffLink,
  riffPieceId,
} from "@/integrations/riff/server";
import { createClient } from "@/lib/supabase/server";
import {
  isPublication,
  readLinkAddress,
  readPostAddress,
  type ReaderLink,
  toReaderLink,
} from "@/lib/reader-link";
import { fetchLogo, readPublication } from "@/lib/substack-page";
import {
  NEW_STORY_SETTINGS,
  type StoryMode,
  type StorySettings,
} from "@/lib/story/types";

/*
 * Starting a story. Like the editor's actions, these return "signed-out"
 * rather than redirecting mid-import. Where the account itself matters (a
 * Riff piece needs a confirmed email; deleting the account) they ask
 * Supabase (`getUser`); otherwise the session is enough (`getSignedIn`).
 */

export type CreateStoryResult =
  | {
      ok: true;
      id: string;
      savedAt: string;
      byline: string;
      settings: StorySettings;
    }
  | { ok: false; reason: "signed-out" | "invalid" | "limit" | "failed" };

/**
 * An empty draft story for the signed-in writer: its photos, scenes and
 * beats come next (the editor's addPhoto and saveStory). Its link is the
 * title's slug, with -2, -3… when the writer already has one.
 */
export async function createDraftStory(input: {
  title: string;
  mode: StoryMode;
  /** From a Riff piece (the receive page or a pasted link): its id, to
   * keep the piece's link when the writer's held place is that piece. */
  riffPiece?: string;
  /** From a Substack post: its address, kept as the original post. */
  post?: string;
  /** For Growth stories (the growth team only): made for another writer,
   * whose name, when the source says it, is the byline. */
  growth?: { writer?: string };
}): Promise<CreateStoryResult> {
  const user = await getUser();
  if (!user) return { ok: false, reason: "signed-out" };
  // The piece's link, from the writer's signed place, never the browser;
  // and only for the piece's author: a post's address is never a Riff piece.
  const sourceUrl =
    typeof input.riffPiece === "string" // integration: riff
      ? await pieceLinkFor(user.email, input.riffPiece)
      : typeof input.post === "string"
        ? originalPost(readPostAddress(input.post)?.url ?? null)
        : null;
  const title = input.title.trim().slice(0, 200) || "Untitled";
  if (input.mode !== "slide" && input.mode !== "scroll") {
    return { ok: false, reason: "invalid" };
  }

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    select: { username: true, displayName: true, createdAt: true },
  });
  if (!profile) return { ok: false, reason: "failed" };
  const team = canPitch(profile);
  if (input.growth && !team) return { ok: false, reason: "invalid" };
  const growth = input.growth;
  // At most MAX_STORIES_PER_WRITER during the beta, drafts and Live alike.
  // The growth team's pitches have a limit of their own.
  const count = await prisma.story.count({
    where: {
      authorId: user.id,
      ...(team && { pitch: growth ? { isNot: null } : null }),
    },
  });
  if (count >= (growth ? MAX_PITCHES_PER_MEMBER : MAX_STORIES_PER_WRITER)) {
    return { ok: false, reason: "limit" };
  }

  const base = slugFrom(title);
  const taken = await takenSlugs(user.id, base);

  const settings = NEW_STORY_SETTINGS;
  const writer =
    typeof growth?.writer === "string"
      ? growth.writer.trim().slice(0, 100)
      : "";
  const byline = writer || profile.displayName?.trim() || profile.username;
  // Another import (another tab) can take the same slug between the check
  // and the insert: on that clash, the next free one.
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = firstFree(base, taken);
    try {
      const story = await prisma.story.create({
        data: {
          authorId: user.id,
          title,
          byline,
          slug,
          mode: input.mode,
          sourceUrl,
          settings: settings as unknown as Prisma.InputJsonValue,
          ...(growth && {
            pitch: { create: { token: newToken(), pitchedById: user.id } },
          }),
        },
        select: { id: true, updatedAt: true },
      });
      // A visit to this link before (nothing there) may have been kept.
      refreshStoryLinks(profile.username, slug);
      return {
        ok: true,
        id: story.id,
        savedAt: story.updatedAt.toISOString(),
        byline,
        settings,
      };
    } catch (error) {
      const clash =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002";
      if (!clash) return { ok: false, reason: "failed" };
      taken.add(slug);
    }
  }
  return { ok: false, reason: "failed" };
}

/* Import from a link: the page, fetched by the server (a browser can't
 * read another site), checked and capped (lib/import/remote). Its photos
 * come through /api/import/photo, which runs several at once. */

/** A page up to this size (its HTML; photos come separately). */
const MAX_PAGE_BYTES = 3 * 1024 * 1024;

/** A Google Doc's id, from its link (`/document/d/<id>/…`), not a
 * published one (`/document/d/e/…`). */
function googleDocId(url: URL): string | null {
  if (url.hostname !== "docs.google.com") return null;
  const id = url.pathname.match(/^\/document\/d\/([\w-]{20,})/)?.[1];
  return id && id !== "e" ? id : null;
}

export type FetchPageResult =
  | { ok: true; html: string; url: string; kind: "google-doc" | "page" }
  /** The writer's own Riff piece, from Riff's signed export (integration:
   * riff). */
  | {
      ok: true;
      kind: "riff";
      piece: string;
      title: string;
      html: string;
      cover: string | null;
    }
  | {
      ok: false;
      reason:
        | "signed-out"
        | "not-a-link"
        | "not-your-riff"
        | "not-shared"
        | "not-found"
        | "too-big"
        | "failed";
    };

/**
 * A page's HTML, for reading on the device. A Google Doc's link becomes its
 * plain mobile view (the doc's words, its photos as links to Google); a doc
 * that isn't shared sends the server to Google's sign-in, which means
 * "not shared". A Riff piece's link brings the piece itself, for its
 * author only (`readRiffLink`, src/integrations/riff).
 */
export async function fetchPage(link: string): Promise<FetchPageResult> {
  const user = await getUser();
  if (!user) return { ok: false, reason: "signed-out" };
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return { ok: false, reason: "not-a-link" };
  }
  // integration: riff. A Riff piece: never its page (Riff builds it in the
  // browser), but Riff's export, signed with the writer's own email, so only the piece's
  // author gets it.
  const riffPiece = riffPieceId(url.toString());
  if (riffPiece) {
    // Only a confirmed email can stand for the piece's author.
    if (!user.email_confirmed_at) return { ok: false, reason: "not-your-riff" };
    const piece = await readRiffLink(riffPiece, user.email);
    return piece.ok ? { ...piece, kind: "riff" } : piece;
  }
  const docId = googleDocId(url);
  // A Google Doc: its plain mobile view. Its photos are links (the HTML
  // export packs them into the page, too big to pass on).
  if (docId) {
    url = new URL(`https://docs.google.com/document/d/${docId}/mobilebasic`);
  }
  const result = await fetchRemote(url, {
    // Google's sign-in page is where an unshared doc sends us: stop there.
    allow: (next) => next.hostname !== "accounts.google.com",
    maxBytes: MAX_PAGE_BYTES,
    timeoutMs: 10_000,
    accept: "text/html",
  });
  if (!result.ok) {
    if (
      result.status === "blocked" &&
      result.url?.hostname === "accounts.google.com"
    ) {
      return { ok: false, reason: "not-shared" };
    }
    if (docId && (result.status === 401 || result.status === 403)) {
      return { ok: false, reason: "not-shared" };
    }
    if (result.status === 404) return { ok: false, reason: "not-found" };
    if (result.status === "too-big") return { ok: false, reason: "too-big" };
    if (result.status === "blocked") return { ok: false, reason: "not-a-link" };
    return { ok: false, reason: "failed" };
  }
  if (!result.type.includes("text/html")) {
    return { ok: false, reason: "not-a-link" };
  }
  return {
    ok: true,
    html: result.bytes.toString("utf8"),
    url: result.url.toString(),
    kind: docId ? "google-doc" : "page",
  };
}

export type DeleteStoryResult =
  { ok: true } | { ok: false; reason: "signed-out" | "not-found" | "failed" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Delete one of your stories: the story (its scenes, beats and photo rows
 * go with it), then its files (the `stories/<id>/` folder: its photos and
 * cover art; seed photos elsewhere are kept). Can't be undone.
 */
export async function deleteStory(storyId: string): Promise<DeleteStoryResult> {
  // No redirect when signed out: the import calls this mid-flow (to clear
  // a half-made draft), and a redirect would lose its photos and choices.
  const user = await getSignedIn();
  if (!user) return { ok: false, reason: "signed-out" };
  if (!UUID.test(storyId)) return { ok: false, reason: "not-found" };
  const story = await prisma.story.findFirst({
    where: { id: storyId, authorId: user.id },
    select: { id: true, slug: true, author: { select: { username: true } } },
  });
  if (!story) return { ok: false, reason: "not-found" };
  try {
    await prisma.story.delete({ where: { id: story.id } });
  } catch {
    return { ok: false, reason: "failed" };
  }
  refreshStoryLinks(story.author.username, story.slug);
  // The story is gone: now its files. If this fails, files are left over
  // (better than a story whose photos have gone).
  await removeStoryFolder(story.id).catch(() => {});
  revalidatePath("/stories");
  return { ok: true };
}

export type SaveReaderLinkResult =
  | { ok: true; link?: ReaderLink }
  | {
      ok: false;
      reason: "signed-out" | "not-a-link" | "not-found" | "failed";
    };

const NO_LINK = {
  linkUrl: null,
  linkKind: null,
  linkName: null,
  linkLogo: null,
};

/**
 * Save where the writer writes (or remove it: nothing typed),
 * and show it at the end of their stories that have no original post. The page is looked at
 * first: one that isn't there is refused. A Substack publication, on its
 * own domain too, brings its name and logo. When Substack can't be reached,
 * an address on substack.com is taken as typed, without them.
 */
export async function saveReaderLink(
  typed: string
): Promise<SaveReaderLinkResult> {
  const user = await getSignedIn();
  if (!user) return { ok: false, reason: "signed-out" };
  if (typeof typed !== "string" || typed.length > 2000) {
    return { ok: false, reason: "not-a-link" };
  }
  let data: Parameters<typeof toReaderLink>[0] = NO_LINK;
  if (typed.trim()) {
    const address = readLinkAddress(typed);
    if (!address) return { ok: false, reason: "not-a-link" };
    const look = (url: string) =>
      fetchRemote(new URL(url), {
        allow: () => true,
        maxBytes: MAX_PAGE_BYTES,
        timeoutMs: 10_000,
        accept: "text/html",
      });
    const page = await look(address.url);
    if (!page.ok && (page.status === 404 || page.status === 410)) {
      return { ok: false, reason: "not-found" };
    }
    // No such site (or not a public one). A site that answers but turns our
    // server away is still a site.
    if (
      !page.ok &&
      !address.substack &&
      (page.status === "failed" || page.status === "blocked")
    ) {
      return { ok: false, reason: "not-found" };
    }
    data = {
      ...NO_LINK,
      linkUrl: address.url,
      linkKind: address.substack ? "substack" : "site",
    };
    let html = page.ok ? page.bytes.toString("utf8") : "";
    if (isPublication("substack", address.url) && html) {
      // A page of a Substack on its own domain (a post): its home says more.
      // Where it leads, too: name.substack.com to that domain.
      const { origin } = page.ok ? page.url : new URL(address.url);
      if (address.url !== origin && html.includes("substackcdn.com")) {
        const home = await look(origin);
        html = home.ok ? home.bytes.toString("utf8") : "";
      }
      const publication = readPublication(html);
      if (publication) {
        data = {
          linkUrl: origin,
          linkKind: "substack",
          linkName: publication.name,
          linkLogo: await fetchLogo(publication.image),
        };
      }
    }
  }
  try {
    const { username, stories } = await prisma.profile.update({
      where: { id: user.id },
      data,
      select: { username: true, stories: { select: { slug: true } } },
    });
    refreshStoryLinks(username, ...stories.map((s) => s.slug));
  } catch {
    return { ok: false, reason: "failed" };
  }
  revalidatePath("/stories/readers");
  return { ok: true, link: toReaderLink(data) };
}

export type DeleteAccountResult =
  { ok: true } | { ok: false; reason: "signed-out" | "mismatch" | "failed" };

/**
 * Delete your own account and everything in it (stories, Live ones too,
 * and their photos), then sign out. `confirm` must be your username, typed:
 * it can't be undone.
 */
export async function deleteAccount(
  confirm: string
): Promise<DeleteAccountResult> {
  const user = await getUser();
  if (!user) return { ok: false, reason: "signed-out" };
  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    select: { username: true },
  });
  if (!profile) return { ok: false, reason: "failed" };
  if (confirm.trim().toLowerCase() !== profile.username) {
    return { ok: false, reason: "mismatch" };
  }
  if (!(await deleteAccountData(user.id))) {
    return { ok: false, reason: "failed" };
  }
  // The session is for a user who no longer exists: clear its cookies.
  await (await createClient()).auth.signOut().catch(() => {});
  revalidatePath("/", "layout");
  return { ok: true };
}
