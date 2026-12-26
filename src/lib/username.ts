/**
 * Usernames are a writer's link name: antenna.page/<username>/<slug>.
 * The format matches the `profiles_username_format` check in the database.
 */
export const USERNAME_PATTERN = /^[a-z][a-z0-9-]{1,28}[a-z0-9]$/;

/**
 * Words a writer can't take, because they are (or may become) the app's own
 * top-level pages. Story links live at the top level, so a username must
 * never shadow one. The database enforces the same list
 * (`is_reserved_username()`, latest in migration `20261213200000_reserve_embed_import`):
 * changing it here needs a migration there too.
 */
const RESERVED = new Set([
  "about",
  "account",
  "admin",
  "antenna",
  "api",
  "app",
  "auth",
  "blog",
  "dashboard",
  "dev",
  "edit",
  "editor",
  "embed",
  "explore",
  "help",
  "home",
  "import",
  "login",
  "logout",
  "media",
  "new",
  "privacy",
  "read",
  "settings",
  "signin",
  "signout",
  "signup",
  "static",
  "stories",
  "storymotion",
  "substack",
  "support",
  "terms",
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
