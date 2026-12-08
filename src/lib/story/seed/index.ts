import type { Story } from "../types";
import { baseballLoveLetter } from "./baseball-love-letter";
import { somedaySomewhereInBaja } from "./someday-somewhere-in-baja";

/** Hand-written stories used until stories live in the database (build step 7). */
export const seedStories: Story[] = [
  baseballLoveLetter,
  somedaySomewhereInBaja,
];

export function getSeedStory(slug: string): Story | undefined {
  return seedStories.find((s) => s.slug === slug);
}
