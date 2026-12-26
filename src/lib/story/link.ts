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
 * (lowercase, no "@"), and whether the "@" was there: links from before
 * December 26, 2026 don't have it, and are sent on to the ones that do.
 */
export function readWriter(part: string): { username: string; at: boolean } {
  // A route's params arrive encoded: "%40jarric".
  const name = part.replace(/^%40/, "@").toLowerCase();
  const at = name.startsWith("@");
  return { username: at ? name.slice(1) : name, at };
}
