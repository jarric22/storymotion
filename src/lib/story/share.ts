/**
 * A reader sharing a story: the link they pass on says so (`?from=share`),
 * and nothing about who shared it. Safe in the browser and on the server.
 */
const KEY = "from";
const SHARED = "share";

/** A story's path (`storyPath`) as a reader passes it on. */
export function sharedPath(path: string): string {
  return `${path}?${KEY}=${SHARED}`;
}

/** Whether a story page's address came from a reader's share. */
export function isSharedAddress(address: string | null): boolean {
  if (!address || !URL.canParse(address)) return false;
  return new URL(address).searchParams.get(KEY) === SHARED;
}
