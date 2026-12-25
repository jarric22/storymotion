/**
 * Where a writer sends readers when a story ends: their Substack, or any
 * site. Reading what they typed or pasted into the one address that's
 * stored (`Profile.linkUrl`), and what the end card says about it. No
 * imports: safe in the browser, on the server and in the scripts.
 */

/** Platforms with a button of their own; any other site is "site". */
export type LinkKind = "substack" | "site";

/** The link as the end card shows it. */
export interface ReaderLink {
  kind: LinkKind;
  /** The address without the scheme: "name.substack.com". */
  label: string;
  /** A Substack publication's own name and logo (a small data URL). */
  name?: string;
  logo?: string;
  /** A publication has a page to subscribe on; a profile doesn't. */
  subscribe: boolean;
}

/** Substack's own names under substack.com: not anyone's publication. */
const NOT_A_PUBLICATION = new Set(["www", "open", "api", "support", "cdn"]);

const HANDLE = /^@[\w.-]{1,64}$/;
const MAX_LINK = 500;

export interface LinkAddress {
  url: string;
  /** On substack.com, so it's one for certain. Elsewhere only the page
   * itself can say (a Substack on its own domain). */
  substack: boolean;
}

/**
 * The address a writer means, or null when it isn't one. A Substack
 * publication (`name.substack.com`), any page of it (a post), Substack's
 * share links (`open.substack.com/pub/name/…`) and profiles (`@name`,
 * `substack.com/@name`) become the publication or profile itself; any other
 * page is kept as it is, over https.
 */
export function readLinkAddress(typed: string): LinkAddress | null {
  const text = typed.trim();
  if (HANDLE.test(text)) {
    return { url: `https://substack.com/${text}`, substack: true };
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
      ? { url: `https://substack.com/${path[0]}`, substack: true }
      : null;
  }
  if (host.endsWith(".substack.com")) {
    const name =
      host === "open.substack.com" && path[0] === "pub"
        ? (path[1] ?? "").toLowerCase()
        : host.slice(0, -".substack.com".length);
    if (!/^[a-z\d-]+$/.test(name) || NOT_A_PUBLICATION.has(name)) return null;
    return { url: `https://${name}.substack.com`, substack: true };
  }
  const page = url.pathname === "/" ? "" : url.pathname;
  const address = `https://${host}${page}${url.search}${url.hash}`;
  return address.length > MAX_LINK ? null : { url: address, substack: false };
}

/** The address as people say it: "name.substack.com". */
export function linkLabel(url: string): string {
  return url.replace(/^https:\/\//, "");
}

/** A Substack profile (`substack.com/@name`), not a publication. */
const isProfile = (url: string) => url.startsWith("https://substack.com/");

/** Where a publication's readers subscribe; null for any other link. */
export function subscribeUrl(kind: string | null, url: string): string | null {
  return kind === "substack" && !isProfile(url) ? `${url}/subscribe` : null;
}

/** A profile's saved link as the end card shows it, or undefined. */
export function toReaderLink(profile: {
  linkUrl: string | null;
  linkKind: string | null;
  linkName: string | null;
  linkLogo: string | null;
}): ReaderLink | undefined {
  const { linkUrl, linkKind, linkName, linkLogo } = profile;
  if (!linkUrl) return undefined;
  return {
    kind: linkKind === "substack" ? "substack" : "site",
    label: linkLabel(linkUrl),
    name: linkName ?? undefined,
    logo: linkLogo ?? undefined,
    subscribe: subscribeUrl(linkKind, linkUrl) !== null,
  };
}

/** What the end card's button says. */
export function linkAction(link: ReaderLink): string {
  if (link.kind === "substack") {
    return link.subscribe ? "Subscribe on Substack" : "Read more on Substack";
  }
  const host = link.label.split(/[/?#]/)[0].replace(/^www\./, "");
  return `Read more at ${host}`;
}

/** Where a story's link goes: through Antenna, which counts it and sends
 * the reader on (`src/app/go/[storyId]/route.ts`). */
export function linkHref(storyId: string, to?: "subscribe"): string {
  return `/go/${storyId}${to ? `?to=${to}` : ""}`;
}
