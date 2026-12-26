/**
 * Where readers can go when a story ends: the story's original post
 * (`Story.sourceUrl`), else where the writer writes (`Profile.linkUrl`), a
 * Substack or any site. Reading what they typed or pasted into the address
 * that's stored, and what the end card says about it. No imports: safe in
 * the browser, on the server and in the scripts.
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
  /** The story's original post, not the writer's own page. */
  post: boolean;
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

/** A Substack publication: it has a name and logo; a profile doesn't. */
export function isPublication(kind: string | null, url: string): boolean {
  return kind === "substack" && !isProfile(url);
}

/** "www." or not, it's the same site. */
const hostOf = (url: string) => (url.split("/")[2] ?? "").replace(/^www\./, "");

/** A post on Substack, as far as its address can say: on substack.com, or
 * on the writer's own publication's domain. */
const isSubstackHost = (host: string) =>
  host === "substack.com" || host.endsWith(".substack.com");

/**
 * The original post a writer means, or null when it isn't one: a page, not
 * a site's front page. Substack's share links
 * (`open.substack.com/pub/name/p/…`) become the post itself, and what
 * sharing adds to an address (`utm_…`, Substack's `r`) is left out.
 */
export function readPostAddress(typed: string): LinkAddress | null {
  const text = typed.trim();
  // "Copy link" in Substack's own app and inbox.
  const inbox = text.match(
    /^(?:https:\/\/)?substack\.com(\/home\/post\/p-\d+)(?:[/?#]|$)/i
  );
  if (inbox) return { url: `https://substack.com${inbox[1]}`, substack: true };
  if (HANDLE.test(text) || !readLinkAddress(hostLike(text))) return null;
  const url = new URL(hostLike(text));
  let host = url.hostname.toLowerCase();
  let path = url.pathname.replace(/\/+$/, "");
  const share = path.match(/^\/pub\/([a-z\d-]+)(\/p\/[^/]+)/i);
  if (host === "open.substack.com" && share) {
    host = `${share[1].toLowerCase()}.substack.com`;
    path = share[2];
  }
  const substack = isSubstackHost(host);
  if (substack && !/\/(p|post)\/|\/p-\d+/.test(path)) return null;
  for (const key of [...url.searchParams.keys()]) {
    if (substack || key.startsWith("utm_")) url.searchParams.delete(key);
  }
  const query = url.searchParams.toString();
  if (!path && !query) return null;
  const address = `https://${host}${path || "/"}${query ? `?${query}` : ""}`;
  return address.length > MAX_LINK ? null : { url: address, substack };
}

/** With a scheme, for reading as a URL. */
const hostLike = (text: string) =>
  /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`;

/** What a profile keeps about where its writer writes. */
interface SavedLink {
  linkUrl: string | null;
  linkKind: string | null;
  linkName: string | null;
  linkLogo: string | null;
}

/** Where the writer writes, as the end card shows it, or undefined. */
export function toReaderLink(profile: SavedLink): ReaderLink | undefined {
  const { linkUrl, linkKind, linkName, linkLogo } = profile;
  if (!linkUrl) return undefined;
  return {
    kind: linkKind === "substack" ? "substack" : "site",
    label: linkLabel(linkUrl),
    name: linkName ?? undefined,
    logo: linkLogo ?? undefined,
    post: false,
  };
}

/**
 * Where a story's end card goes: its original post when it has one, else
 * where its writer writes. A post in the writer's own publication carries
 * the publication's name and logo; one anywhere else doesn't (it may be a
 * guest post).
 */
export function toEndLink(
  postUrl: string | null,
  profile: SavedLink
): ReaderLink | undefined {
  const home = toReaderLink(profile);
  if (!postUrl) return home;
  const host = hostOf(postUrl);
  const own =
    home?.kind === "substack" && hostOf(profile.linkUrl ?? "") === host;
  return {
    kind: own || isSubstackHost(host) ? "substack" : "site",
    label: linkLabel(postUrl),
    name: own ? home.name : undefined,
    logo: own ? home.logo : undefined,
    post: true,
  };
}

/** What the end card's button says. */
export function linkAction(link: ReaderLink): string {
  if (link.kind === "substack") {
    return link.post ? "Read on Substack" : "Visit Substack";
  }
  const host = link.label.split(/[/?#]/)[0].replace(/^www\./, "");
  return `Read at ${host}`;
}

/** Where a story's link goes: through Antenna, which counts it and sends
 * the reader on (`src/app/go/[storyId]/route.ts`). */
export function linkHref(storyId: string): string {
  return `/go/${storyId}`;
}
