import { sceneKind, type Story } from "./types";

/**
 * The opening passage: how a story begins, as a stand-in for it at rest
 * (the embed's moving cover). Not the title (the page around the embed has
 * that) and not a fragment: whole sentences from the first real writing,
 * long enough to be a genuine start, short enough to fit the cover.
 */
export const OPENING = {
  /** Keep adding sentences until the passage is at least this long… */
  minChars: 80,
  /**
   * …but never past this (a few lines low on the cover); a longer single
   * sentence is cut at a word.
   */
  maxChars: 160,
};

export interface OpeningPassage {
  /** The page (index into `story.scenes`) the passage starts on: its photo. */
  scene: number;
  text: string;
}

/**
 * Sentences, each with the space or line breaks that follow it, so joining
 * them gives back the original text. A sentence ends at . ! ? or …
 * (closing quotes and brackets included) or at a line break.
 */
function sentences(text: string): string[] {
  return text.match(/[^.!?…\n]+(?:[.!?…]+["'”’)\]]*)?\s*|\n+/g) ?? [];
}

/** Cut at the last whole word that fits, with an ellipsis. */
function cutAtWord(text: string, max: number): string {
  const room = text.slice(0, max - 1);
  const lastSpace = room.lastIndexOf(" ");
  return `${(lastSpace > 0 ? room.slice(0, lastSpace) : room).trimEnd()}…`;
}

/**
 * The story's opening passage, or null when it has no writing at all (a
 * photo story: the title page stands in instead). Skips song and section
 * pages, chapter headings and scenes without text; then gathers whole
 * sentences, across beats and scenes, until there are `minChars`, never
 * going past `maxChars`.
 */
export function openingPassage(
  story: Pick<Story, "scenes">
): OpeningPassage | null {
  let start: number | null = null;
  let text = "";

  for (const [index, scene] of story.scenes.entries()) {
    if (sceneKind(scene) !== "scene") continue;
    for (const beat of scene.beats) {
      if (beat.settings.style === "heading" || !beat.text.trim()) continue;
      start ??= index;
      // A new beat starts on a new line.
      const parts = sentences(
        text ? `\n${beat.text.trim()}` : beat.text.trim()
      );
      for (const part of parts) {
        const next = text + part;
        if (next.trim().length > OPENING.maxChars) {
          return {
            scene: start,
            // Nothing fits whole: cut the first sentence at a word.
            text: text.trim() || cutAtWord(next.trim(), OPENING.maxChars),
          };
        }
        text = next;
        // Stop at a sentence end once it's long enough.
        if (
          text.trim().length >= OPENING.minChars &&
          /[.!?…]["'”’)\]]*\s*$/.test(text)
        ) {
          return { scene: start, text: text.trim() };
        }
      }
    }
  }
  return start === null ? null : { scene: start, text: text.trim() };
}
