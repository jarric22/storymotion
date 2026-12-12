/*
 * A story's link name (storymotion.com/<username>/<slug>). It follows the
 * title while the story has never been published; at the first publish it
 * locks for good (`publishedAt` set), so a shared link never breaks.
 */

/** The longest a link name can be. */
export const MAX_SLUG = 60;

/** A link name from a title: lowercase words joined by hyphens. */
export function slugFrom(title: string): string {
  return (
    title
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, MAX_SLUG)
      .replace(/-+$/, "") || "story"
  );
}

/** Lowercase letters, numbers and single hyphens, not at either end. */
export function isValidSlug(slug: string): boolean {
  return (
    slug.length > 0 &&
    slug.length <= MAX_SLUG &&
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)
  );
}

/** The base with a number (`-2`, `-3`…), trimmed to stay within
 * MAX_SLUG. */
export function numberedSlug(base: string, n: number): string {
  const suffix = `-${n}`;
  const room = base.slice(0, MAX_SLUG - suffix.length).replace(/-+$/, "");
  return `${room}${suffix}`;
}

/** The base, or the first -2, -3… not taken. */
export function firstFree(base: string, taken: Set<string>): string {
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = numberedSlug(base, n);
  return slug;
}
