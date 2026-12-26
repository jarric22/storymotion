/**
 * A reader's visit to a story, in the browser: counted once per tab, and
 * finished once if its ending comes on screen. The visit's id is made here
 * and is only that: nothing about the reader. A failure is the writer's loss
 * of one count, never the reader's problem.
 */
interface Visit {
  id: string;
  finished?: boolean;
}

/** For when storage is blocked (some embeds): this page's visits. */
const visits = new Map<string, Visit>();
const keyOf = (storyId: string) => `antenna:visit:${storyId}`;

function read(storyId: string): Visit | null {
  const here = visits.get(storyId);
  if (here) return here;
  try {
    const saved = sessionStorage.getItem(keyOf(storyId));
    return saved ? (JSON.parse(saved) as Visit) : null;
  } catch {
    return null;
  }
}

function keep(storyId: string, visit: Visit) {
  visits.set(storyId, visit);
  try {
    sessionStorage.setItem(keyOf(storyId), JSON.stringify(visit));
  } catch {
    // Kept for this page only.
  }
}

function send(storyId: string, method: "POST" | "PATCH", body: object) {
  void fetch(`/api/stories/${storyId}/view`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => {});
}

/** The story is on screen. A refresh, or coming back to the tab, is the
 * same visit. */
export function startVisit(storyId: string) {
  if (read(storyId)) return;
  const visit: Visit = { id: crypto.randomUUID() };
  keep(storyId, visit);
  send(storyId, "POST", { id: visit.id, referrer: document.referrer });
}

/** Its ending is on screen. Reading again changes nothing; without a visit
 * (the editor's Preview), nothing is counted. */
export function finishVisit(storyId: string) {
  const visit = read(storyId);
  if (!visit || visit.finished) return;
  keep(storyId, { ...visit, finished: true });
  send(storyId, "PATCH", { id: visit.id });
}
