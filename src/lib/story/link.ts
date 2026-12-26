/**
 * A story's public address: antenna.page/@<username>/<slug>. The "@" keeps
 * writers apart from the app's own pages: none of ours will ever start with
 * one, so a username can't clash with a page, now or later. Every link to a
 * story is made here. Safe in the browser and on the server.
 */
export function storyPath(username: string, slug: string): string {
  return `/@${username}/${slug}`;
}

/**
 * The writer in the first part of a story's address, as it's stored
 * (lowercase, no "@"), or null without the "@": then it's no story's link.
 */
export function readWriter(part: string): string | null {
  // A route's params arrive encoded: "%40jarric".
  const name = part.replace(/^%40/, "@").toLowerCase();
  return name.startsWith("@") ? name.slice(1) : null;
}
