/**
 * A writer's Substack address: reading what they typed or pasted into the
 * one form that's stored (`Profile.substackUrl`) and linked at the end of
 * their stories. Safe in the browser and on the server.
 */

/** Substack's own names under substack.com: not anyone's publication. */
const NOT_A_PUBLICATION = new Set(["www", "open", "api", "support", "cdn"]);

const HANDLE = /^@[\w.-]{1,64}$/;

export interface SubstackAddress {
  /** `https://name.substack.com`, `https://substack.com/@name`, or a
   * custom domain (`https://www.example.com`). */
  url: string;
  /** Not on substack.com: only Substack's page itself can say it's one. */
  customDomain: boolean;
}

/**
 * The Substack a writer means, or null when it can't be one. Takes a
 * publication (`name.substack.com`), any page of it (a post), Substack's
 * share links (`open.substack.com/pub/name/…`), a profile (`@name`,
 * `substack.com/@name`) or a publication's own domain.
 */
export function readSubstackAddress(typed: string): SubstackAddress | null {
  const text = typed.trim();
  if (HANDLE.test(text)) {
    return { url: `https://substack.com/${text}`, customDomain: false };
  }
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password || url.port) return null;
  // One dot at least, and letters at the end: never an IP address.
  const host = url.hostname.toLowerCase();
  if (!/^([a-z\d-]+\.)+[a-z][a-z\d-]*$/.test(host)) return null;
  const path = url.pathname.split("/").filter(Boolean);

  if (host === "substack.com" || host === "www.substack.com") {
    // A profile, or a page of one (`/@name/note/…`).
    return path[0] && HANDLE.test(path[0])
      ? { url: `https://substack.com/${path[0]}`, customDomain: false }
      : null;
  }
  if (host.endsWith(".substack.com")) {
    const name =
      host === "open.substack.com" && path[0] === "pub"
        ? (path[1] ?? "").toLowerCase()
        : host.slice(0, -".substack.com".length);
    if (!/^[a-z\d-]+$/.test(name) || NOT_A_PUBLICATION.has(name)) return null;
    return { url: `https://${name}.substack.com`, customDomain: false };
  }
  return { url: `https://${host}`, customDomain: true };
}

/** The address as people say it: "name.substack.com". */
export function substackLabel(url: string): string {
  return url.replace(/^https:\/\//, "");
}

/** Where a story's Substack link goes: through Antenna, which counts it and
 * sends the reader on (`src/app/go/substack/[storyId]/route.ts`). */
export function substackHref(storyId: string): string {
  return `/go/substack/${storyId}`;
}

/** "1 click", "12 clicks". */
export function clicksLabel(count: number): string {
  return `${count.toLocaleString("en-US")} ${count === 1 ? "click" : "clicks"}`;
}
