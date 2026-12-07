import type { Story } from "../types";
import { baseballLoveLetter } from "./baseball-love-letter";

/** Hand-written stories used until stories live in the database (build step 7). */
export const seedStories: Story[] = [baseballLoveLetter];

export function getSeedStory(slug: string): Story | undefined {
  return seedStories.find((s) => s.slug === slug);
}
