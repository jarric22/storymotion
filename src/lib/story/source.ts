/**
 * Where a story's readers came from, as far as a visit says: the kind of
 * place, never its address. No imports: safe in the browser and on the
 * server.
 */
export const SOURCE_LABELS = {
  substack: "Substack",
  instagram: "Instagram",
  threads: "Threads",
  facebook: "Facebook",
  x: "X",
  linkedin: "LinkedIn",
  other: "Other sites",
} as const;

export type ViewSource = keyof typeof SOURCE_LABELS;

export const isViewSource = (value: string | null): value is ViewSource =>
  value !== null && Object.hasOwn(SOURCE_LABELS, value);

/** Each place's own sites (with their subdomains), app names (Android says
 * `android-app://<name>`) and what it writes in a link's `utm_source`. */
const PLACES: [Exclude<ViewSource, "other">, string[]][] = [
  ["substack", ["substack.com", "com.substack.app", "substack"]],
  ["instagram", ["instagram.com", "com.instagram.android", "instagram", "ig"]],
  ["threads", ["threads.net", "threads.com", "threads"]],
  [
    "facebook",
    ["facebook.com", "fb.com", "com.facebook.katana", "facebook", "fb"],
  ],
  [
    "x",
    ["x.com", "twitter.com", "t.co", "com.twitter.android", "twitter", "x"],
  ],
  ["linkedin", ["linkedin.com", "lnkd.in", "com.linkedin.android", "linkedin"]],
];

const placeOf = (name: string): ViewSource | null =>
  PLACES.find(([, names]) =>
    names.some((n) => name === n || (n.includes(".") && name.endsWith(`.${n}`)))
  )?.[0] ?? null;

const hostOf = (address: string | null | undefined): string | null =>
  address && URL.canParse(address)
    ? new URL(address).hostname.toLowerCase().replace(/^www\./, "")
    : null;

/** The apps that name themselves in their built-in browser. */
const APPS: [RegExp, ViewSource][] = [
  [/\bInstagram\b/, "instagram"],
  [/\bBarcelona\b/, "threads"],
  [/\bFBA[NV]\b/, "facebook"],
  [/\bLinkedInApp\b/, "linkedin"],
];

/**
 * Where a visit came from: what the link was tagged with (`utm_source`, when
 * it's a place we know), else the site that linked here, else the app whose
 * browser this is. Null when none of them says: many apps, and typed or
 * messaged links.
 */
export function viewSource({
  page,
  referrer,
  agent,
  substack,
}: {
  /** The story page's own address. */
  page: string | null;
  /** The browser's `document.referrer`. */
  referrer: string | null;
  agent: string | null;
  /** The writer's Substack, which may be on a domain of its own. */
  substack: string | null;
}): ViewSource | null {
  const tag =
    page && URL.canParse(page)
      ? new URL(page).searchParams.get("utm_source")?.toLowerCase()
      : null;
  const tagged = tag ? placeOf(tag) : null;
  if (tagged) return tagged;

  const app = APPS.find(([name]) => name.test(agent ?? ""))?.[1] ?? null;
  const from = hostOf(referrer);
  // Antenna's own pages aren't where a reader came from.
  if (!from || from === hostOf(page)) return app;
  if (from === hostOf(substack)) return "substack";
  return placeOf(from) ?? app ?? "other";
}
