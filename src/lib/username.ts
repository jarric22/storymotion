/**
 * Usernames are a writer's link name: antenna.page/<username>/<slug>.
 * The format matches the `profiles_username_format` check in the database.
 */
export const USERNAME_PATTERN = /^[a-z][a-z0-9-]{1,28}[a-z0-9]$/;

/**
 * Words a writer can't take, because they are (or may become) the app's own
 * top-level pages: today's, the ones most sites end up with, and one for
 * each place writers come from (/substack today). Story links live at the
 * top level, so a username must never shadow a page. The database enforces
 * the same list (`is_reserved_username()`, in the latest migration that
 * sets it): changing it here needs a migration there too. `npm run lint`
 * checks both, and that every page we have is here
 * (scripts/check-usernames.mts).
 *
 * Usernames have at least 3 characters, so a short link's one or two
 * letters (/p, /go) need no word here.
 */
export const RESERVED: ReadonlySet<string> = new Set([
  "about",
  "account",
  "admin",
  "affiliates",
  "analytics",
  "android",
  "antenna",
  "api",
  "app",
  "auth",
  "authors",
  "beehiiv",
  "beta",
  "billing",
  "blog",
  "bluesky",
  "brand",
  "buttondown",
  "careers",
  "changelog",
  "collections",
  "community",
  "company",
  "contact",
  "convertkit",
  "cookies",
  "dashboard",
  "demo",
  "dev",
  "discover",
  "docs",
  "download",
  "edit",
  "editor",
  "embed",
  "events",
  "examples",
  "explore",
  "facebook",
  "faq",
  "featured",
  "features",
  "feedback",
  "founder",
  "gallery",
  "ghost",
  "google",
  "growth",
  "guide",
  "guides",
  "help",
  "home",
  "import",
  "inbox",
  "instagram",
  "invite",
  "ios",
  "jobs",
  "join",
  "learn",
  "legal",
  "library",
  "link",
  "linkedin",
  "links",
  "login",
  "logout",
  "mailchimp",
  "media",
  "medium",
  "music",
  "new",
  "newsletter",
  "notifications",
  "official",
  "onboarding",
  "partners",
  "patreon",
  "photos",
  "pitch",
  "plans",
  "premium",
  "press",
  "pricing",
  "privacy",
  "pro",
  "profile",
  "profiles",
  "publications",
  "read",
  "readers",
  "reel",
  "reels",
  "refer",
  "register",
  "reset",
  "riff",
  "root",
  "search",
  "security",
  "settings",
  "share",
  "shop",
  "signin",
  "signout",
  "signup",
  "spotify",
  "squarespace",
  "staff",
  "static",
  "stats",
  "status",
  "store",
  "stories",
  "story",
  "storymotion",
  "substack",
  "support",
  "team",
  "templates",
  "terms",
  "threads",
  "tiktok",
  "tumblr",
  "twitter",
  "updates",
  "upgrade",
  "user",
  "username",
  "users",
  "verify",
  "video",
  "videos",
  "webflow",
  "welcome",
  "wordpress",
  "writers",
  "www",
  "youtube",
]);

/** The username as stored: trimmed and lowercase. */
export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

/** Why a username can't be used, or null when it's fine (availability aside). */
export function usernameProblem(username: string): string | null {
  if (username.length < 3 || username.length > 30) {
    return "Usernames are 3 to 30 characters.";
  }
  if (!USERNAME_PATTERN.test(username)) {
    return "Use lowercase letters, numbers and hyphens, starting with a letter.";
  }
  if (RESERVED.has(username)) return "That username is taken.";
  return null;
}
