import type { Scene } from "./types";

/** Words in a piece of text: runs of non-space characters. */
export function countWords(text: string): number {
  return text.match(/\S+/g)?.length ?? 0;
}

/** Words across a scene's beats (headings included). */
export function sceneWords(scene: Pick<Scene, "beats">): number {
  return scene.beats.reduce((n, beat) => n + countWords(beat.text), 0);
}

/** "1 WORD", "312 WORDS", "4,210 WORDS": for mono labels. */
export function wordsLabel(words: number): string {
  return `${words.toLocaleString("en-US")} ${words === 1 ? "WORD" : "WORDS"}`;
}
