import { plainText } from "./inline";
import { type Scene, sceneKind } from "./types";

/** Words in a piece of text: runs of non-space characters (bold and
 * italic markers aren't words). */
export function countWords(text: string): number {
  return plainText(text).match(/\S+/g)?.length ?? 0;
}

/** Words across a scene's beats (headings included). */
export function sceneWords(scene: Pick<Scene, "beats">): number {
  return scene.beats.reduce((n, beat) => n + countWords(beat.text), 0);
}

/**
 * Scroll on desktop reads as one continuous essay: a scene's photo needs
 * about 30% of a screen of its text to finish dissolving in before the next
 * scene's begins. At the desktop essay size that's roughly 100 words on a
 * typical laptop.
 */
export const SHORT_SCENE_WORDS = 100;

/**
 * Whether a Scroll scene is too short for its photo to fully land on
 * desktop. Never for the last scene (nothing follows it) or when the next
 * scene opens with a heading (its chapter break gives the room).
 */
export function shortForDesktop(scenes: Scene[], index: number): boolean {
  const next = scenes[index + 1];
  if (!next || sceneKind(scenes[index]) !== "scene") return false;
  // A heading or a section opener is a natural break: no warning.
  if (sceneKind(next) === "section") return false;
  if (next.beats[0]?.settings.style === "heading") return false;
  return sceneWords(scenes[index]) < SHORT_SCENE_WORDS;
}

/** "1 WORD", "312 WORDS", "4,210 WORDS": for mono labels. */
export function wordsLabel(words: number): string {
  return `${words.toLocaleString("en-US")} ${words === 1 ? "WORD" : "WORDS"}`;
}
