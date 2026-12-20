import { sceneKind, type Story } from "@/lib/story/types";

/**
 * Which part of the story a reel shows: from its title page or a page
 * (an index into `story.scenes`), to a page, inclusive.
 */
export interface ReelRange {
  from: "title" | number;
  to: number;
}

/** The pages a reel plays, in order: every page in the range but songs
 * (the writer adds music in Instagram). */
export function reelScenes(story: Story, range: ReelRange): number[] {
  const from = range.from === "title" ? 0 : range.from;
  const pages: number[] = [];
  for (let i = from; i <= range.to && i < story.scenes.length; i++) {
    if (sceneKind(story.scenes[i]) !== "song") pages.push(i);
  }
  return pages;
}

/** Pages a reel can start or end on: scenes and sections, not songs. */
export function reelPages(story: Story): number[] {
  return story.scenes.flatMap((s, i) => (sceneKind(s) === "song" ? [] : [i]));
}

/** The whole story, title page to the last page. */
export function wholeStory(story: Story): ReelRange {
  const pages = reelPages(story);
  return { from: "title", to: pages[pages.length - 1] ?? 0 };
}

/** It reaches the story's last page (the closing card says "The end"). */
export function reachesEnd(story: Story, range: ReelRange): boolean {
  const pages = reelPages(story);
  return range.to >= (pages[pages.length - 1] ?? 0);
}

/** "0:47", "2:05". */
export function formatLength(ms: number): string {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
