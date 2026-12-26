/**
 * Usernames are a writer's link name: antenna.page/@<username>/<slug>.
 * The format matches the `profiles_username_format` check in the database.
 */
export const USERNAME_PATTERN = /^[a-z][a-z0-9-]{1,28}[a-z0-9]$/;

/**
 * Names a writer can't take, because readers could think they're us, or a
 * site we work with. The app's own pages need no word here: a story's link
 * starts with "@" (`storyPath`), and no page of ours does. The database
 * enforces the same list (`is_reserved_username()`, in the latest migration
 * that sets it): changing it here needs a migration there too, and
 * `npm run lint` checks they match (scripts/check-usernames.mts).
 */
export const RESERVED: ReadonlySet<string> = new Set([
  "admin",
  "administrator",
  "antenna",
  "antenna-page",
  "billing",
  "founder",
  "help",
  "legal",
  "letsriff",
  "mod",
  "moderator",
  "official",
  "press",
  "privacy",
  "riff",
  "root",
  "security",
  "staff",
  "storymotion",
  "substack",
  "support",
  "system",
  "team",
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
