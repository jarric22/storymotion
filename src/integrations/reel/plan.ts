import { sceneKind, type Story } from "@/lib/story/types";

/**
 * What a video shows: the title page or not, the pages from `from` to
 * `to` (indexes into `story.scenes`, inclusive), and the Read it on
 * Antenna page or not (`end`).
 */
export interface ReelRange {
  cover: boolean;
  from: number;
  to: number;
  end: boolean;
}

/** The pages a video plays, in order: every page in the range but songs
 * (the writer adds music in Instagram). */
export function reelScenes(story: Story, range: ReelRange): number[] {
  const pages: number[] = [];
  for (let i = range.from; i <= range.to && i < story.scenes.length; i++) {
    if (sceneKind(story.scenes[i]) !== "song") pages.push(i);
  }
  return pages;
}

/** Pages a video can start or end on: scenes and sections, not songs. */
export function reelPages(story: Story): number[] {
  return story.scenes.flatMap((s, i) => (sceneKind(s) === "song" ? [] : [i]));
}

/** The whole story: title page, every page, end page. */
export function wholeStory(story: Story): ReelRange {
  const pages = reelPages(story);
  return {
    cover: true,
    from: pages[0] ?? 0,
    to: pages[pages.length - 1] ?? 0,
    end: true,
  };
}

/** It reaches the story's last page (its last page says "The end"). */
export function reachesEnd(story: Story, range: ReelRange): boolean {
  const pages = reelPages(story);
  return range.to >= (pages[pages.length - 1] ?? 0);
}

/** "0:47", "2:05". */
export function formatLength(ms: number): string {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
