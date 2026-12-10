"use server";

import type { Prisma } from "@prisma/client";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_TEXT_POSITION,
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

  const settings: StorySettings = {
    pace: "typer",
    beatFont: "plex-sans",
    textPosition: DEFAULT_TEXT_POSITION,
  };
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
