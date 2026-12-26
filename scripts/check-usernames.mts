/**
 * Check that no writer can take a username one of our pages needs.
 *
 *   npm run check:usernames   (part of `npm run lint`)
 *
 * Story links live at the top level (antenna.page/<username>/<slug>), beside
 * the app's own pages. This fails when a top-level page or folder isn't in
 * RESERVED (src/lib/username.ts), or when that list and the database's
 * (`is_reserved_username()`, in the latest migration that sets it) differ.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { RESERVED, USERNAME_PATTERN } from "../src/lib/username.ts";

const root = join(import.meta.dirname, "..");

/** The first part of every address under a folder of `src/app`. */
function topLevel(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(({ name }) => {
    // Not in the address: a group's folders are at this level too.
    if (/^\(.*\)$/.test(name)) return topLevel(join(dir, name));
    return name.startsWith("[") || name.startsWith("_") ? [] : [name];
  });
}

/** Folders only: a file's address has a dot, which a username can't. */
const pages = [
  ...topLevel(join(root, "src/app")),
  ...readdirSync(join(root, "public")),
].filter((name) => !name.includes("."));

const problems = [...new Set(pages)]
  .filter((name) => USERNAME_PATTERN.test(name) && !RESERVED.has(name))
  .map(
    (name) =>
      `/${name} is a page, but a writer could take "${name}" as a username.`
  );

const migrations = join(root, "prisma/migrations");
const latest = readdirSync(migrations)
  .sort()
  .map((name) => join(migrations, name, "migration.sql"))
  .filter((file) => existsSync(file))
  .map((file) => readFileSync(file, "utf8"))
  .flatMap((sql) => [
    ...sql.matchAll(
      /FUNCTION public\.is_reserved_username\(name TEXT\)[\s\S]*?ARRAY\[([\s\S]*?)\]/g
    ),
  ])
  .at(-1);
const inDatabase = new Set(
  [...(latest?.[1] ?? "").matchAll(/'([^']+)'/g)].map(([, name]) => name)
);
for (const name of RESERVED) {
  if (!inDatabase.has(name)) {
    problems.push(`"${name}" isn't reserved in the database's list.`);
  }
}
for (const name of inDatabase) {
  if (!RESERVED.has(name)) {
    problems.push(`"${name}" is reserved only in the database's list.`);
  }
}

if (problems.length) {
  console.error(
    `${problems.join("\n")}\n\nAdd it to RESERVED in src/lib/username.ts, with a migration that sets the same list in is_reserved_username().`
  );
  process.exit(1);
}
