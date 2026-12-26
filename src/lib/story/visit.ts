/**
 * A reader's visit to a story, in the browser: counted once per tab, and
 * finished once if its ending comes on screen. The visit's id is made here
 * and is only that: nothing about the reader. A failure is the writer's loss
 * of one count, never the reader's problem.
 */
interface Visit {
  id: string;
  /** The server has it. Until then it's sent again: the same visit sent
   * twice is still one view. */
  counted?: boolean;
  finished?: boolean;
}

/** For when storage is blocked (some embeds): this page's visits. */
const visits = new Map<string, Visit>();
/** Visits on their way to the server. */
const counting = new Map<string, Promise<boolean>>();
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

/** Whether the server got it. */
async function send(
  storyId: string,
  method: "POST" | "PATCH",
  body: object
): Promise<boolean> {
  try {
    const response = await fetch(`/api/stories/${storyId}/view`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      keepalive: true,
    });
    return response.ok;
  } catch {
    return false;
  }
}

/** `crypto.randomUUID` is only there on https and localhost: a phone testing
 * the dev server over Wi-Fi has neither. */
function newId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
    ""
  );
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

/** Get a visit counted, once at a time. */
function count(storyId: string, visit: Visit): Promise<boolean> {
  const sending = counting.get(storyId);
  if (sending) return sending;
  const sent = send(storyId, "POST", {
    id: visit.id,
    referrer: document.referrer,
  }).then((ok) => {
    counting.delete(storyId);
    if (ok) keep(storyId, { ...visit, counted: true });
    return ok;
  });
  counting.set(storyId, sent);
  return sent;
}

/** The story is on screen. A refresh, or coming back to the tab, is the
 * same visit. */
export function startVisit(storyId: string) {
  let visit = read(storyId);
  if (visit?.counted) return;
  if (!visit) {
    visit = { id: newId() };
    keep(storyId, visit);
  }
  void count(storyId, visit);
}

/** Its ending is on screen. The server can only finish a visit it has, so
 * that goes first, and it's finished here only once the server says so.
 * Reading again changes nothing; without a visit (the editor's Preview),
 * nothing is counted. */
export async function finishVisit(storyId: string) {
  const visit = read(storyId);
  if (!visit || visit.finished) return;
  if (!visit.counted && !(await count(storyId, visit))) return;
  if (await send(storyId, "PATCH", { id: visit.id })) {
    keep(storyId, { ...visit, counted: true, finished: true });
  }
}
