"use server";

import type { Prisma } from "@prisma/client";
import sharp from "sharp";
import { getUser } from "@/lib/auth";
import { fetchRemote } from "@/lib/import/remote";
import { prisma } from "@/lib/prisma";
import {
  NEW_STORY_SETTINGS,
  type StoryMode,
  type StorySettings,
} from "@/lib/story/types";

/*
 * Starting a story. Like the editor's actions, these use getUser() and
 * return "signed-out" rather than redirecting mid-import.
 */

export type CreateStoryResult =
  | {
      ok: true;
      id: string;
      savedAt: string;
      byline: string;
      settings: StorySettings;
    }
  | { ok: false; reason: "signed-out" | "invalid" | "failed" };

/** A story's link name from its title: lowercase words joined by hyphens. */
function slugFrom(title: string): string {
  return (
    title
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60)
      .replace(/-+$/, "") || "story"
  );
}

/**
 * An empty draft story for the signed-in writer: its photos, scenes and
 * beats come next (the editor's addPhoto and saveStory). Its link is the
 * title's slug, with -2, -3… when the writer already has one.
 */
export async function createDraftStory(input: {
  title: string;
  mode: StoryMode;
}): Promise<CreateStoryResult> {
  const user = await getUser();
  if (!user) return { ok: false, reason: "signed-out" };
  const title = input.title.trim().slice(0, 200) || "Untitled";
  if (input.mode !== "slide" && input.mode !== "scroll") {
    return { ok: false, reason: "invalid" };
  }

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    select: { username: true, displayName: true },
  });
  if (!profile) return { ok: false, reason: "failed" };

  const base = slugFrom(title);
  const taken = new Set(
    (
      await prisma.story.findMany({
        where: { authorId: user.id, slug: { startsWith: base } },
        select: { slug: true },
      })
    ).map((s) => s.slug)
  );
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;

  const settings = NEW_STORY_SETTINGS;
  const byline = profile.displayName?.trim() || profile.username;
  try {
    const story = await prisma.story.create({
      data: {
        authorId: user.id,
        title,
        byline,
        slug,
        mode: input.mode,
        settings: settings as unknown as Prisma.InputJsonValue,
      },
      select: { id: true, updatedAt: true },
    });
    return {
      ok: true,
      id: story.id,
      savedAt: story.updatedAt.toISOString(),
      byline,
      settings,
    };
  } catch {
    return { ok: false, reason: "failed" };
  }
}

/* Import from a link: the page and its photos, fetched by the server (a
 * browser can't read another site), checked and capped (lib/import/remote). */

/** A page up to this size (its HTML; photos come separately). */
const MAX_PAGE_BYTES = 3 * 1024 * 1024;
/** A photo up to this size, as it comes from the host. */
const MAX_REMOTE_PHOTO_BYTES = 25 * 1024 * 1024;
/** A photo goes back as it is under this size (replies stay under the
 * platform's 4.5 MB limit), else shrunk. */
const PHOTO_AS_IS_BYTES = 3.5 * 1024 * 1024;
const PHOTO_MAX_PX = 2048;

/** A Google Doc's id, from its link (`/document/d/<id>/…`), not a
 * published one (`/document/d/e/…`). */
function googleDocId(url: URL): string | null {
  if (url.hostname !== "docs.google.com") return null;
  const id = url.pathname.match(/^\/document\/d\/([\w-]{20,})/)?.[1];
  return id && id !== "e" ? id : null;
}

export type FetchPageResult =
  | { ok: true; html: string; url: string; kind: "google-doc" | "page" }
  | {
      ok: false;
      reason:
        | "signed-out"
        | "not-a-link"
        | "not-shared"
        | "not-found"
        | "too-big"
        | "failed";
    };

/**
 * A page's HTML, for reading on the device. A Google Doc's link becomes its
 * plain mobile view (the doc's words, its photos as links to Google); a doc
 * that isn't shared sends the server to Google's sign-in, which means
 * "not shared".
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

/** Where a linked photo may come from: Google's and Substack's photo
 * servers. */
function isPhotoHost(url: URL): boolean {
  const host = url.hostname;
  return (
    (host === "docs.google.com" &&
      url.pathname.startsWith("/docs-images-rt/")) ||
    host.endsWith(".googleusercontent.com") ||
    host === "substackcdn.com" ||
    (host.endsWith(".s3.amazonaws.com") &&
      (host.startsWith("substack-post-media.") ||
        host.startsWith("bucketeer-")))
  );
}

export type FetchPhotoResult =
  | { ok: true; bytes: Uint8Array; type: string }
  | { ok: false; reason: "signed-out" | "not-allowed" | "failed" };

/**
 * One linked photo's bytes, for the import (nothing is stored: it goes
 * through Photo Check and the upload like a camera-roll photo). A JPEG,
 * PNG or WebP that's small enough comes back as it is; anything else is
 * turned upright and shrunk to 2048px, as a high-quality JPEG.
 */
export async function fetchPhoto(link: string): Promise<FetchPhotoResult> {
  const user = await getUser();
  if (!user) return { ok: false, reason: "signed-out" };
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return { ok: false, reason: "not-allowed" };
  }
  if (!isPhotoHost(url)) return { ok: false, reason: "not-allowed" };
  const result = await fetchRemote(url, {
    allow: isPhotoHost,
    maxBytes: MAX_REMOTE_PHOTO_BYTES,
    timeoutMs: 15_000,
    accept: "image/*",
  });
  if (!result.ok || !result.type.startsWith("image/")) {
    return { ok: false, reason: "failed" };
  }
  try {
    const meta = await sharp(result.bytes).metadata();
    const asIs =
      ["image/jpeg", "image/png", "image/webp"].includes(result.type) &&
      result.bytes.length <= PHOTO_AS_IS_BYTES &&
      Math.max(meta.width ?? 0, meta.height ?? 0) <= PHOTO_MAX_PX;
    if (asIs) {
      return {
        ok: true,
        bytes: new Uint8Array(result.bytes),
        type: result.type,
      };
    }
    const shrunk = await sharp(result.bytes, { failOn: "error" })
      .rotate()
      .resize(PHOTO_MAX_PX, PHOTO_MAX_PX, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality: 92, mozjpeg: true })
      .toBuffer();
    return { ok: true, bytes: new Uint8Array(shrunk), type: "image/jpeg" };
  } catch {
    return { ok: false, reason: "failed" };
  }
}
