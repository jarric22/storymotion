/**
 * Check that the reserved usernames in the app (RESERVED in
 * src/lib/username.ts) and in the database (`is_reserved_username()`, in the
 * latest migration that sets it) are the same.
 *
 *   npm run check:usernames   (part of `npm run lint`)
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { RESERVED } from "../src/lib/username.ts";

const migrations = join(import.meta.dirname, "../prisma/migrations");
const latest = readdirSync(migrations)
  .sort()
  .map((name) => join(migrations, name, "migration.sql"))
  .filter((file) => existsSync(file))
  .flatMap((file) => [
    ...readFileSync(file, "utf8").matchAll(
      /FUNCTION public\.is_reserved_username\(name TEXT\)[\s\S]*?ARRAY\[([\s\S]*?)\]/g
    ),
  ])
  .at(-1);
const inDatabase = new Set(
  [...(latest?.[1] ?? "").matchAll(/'([^']+)'/g)].map(([, name]) => name)
);

const problems = [
  ...[...RESERVED]
    .filter((name) => !inDatabase.has(name))
    .map((name) => `"${name}" isn't reserved in the database's list.`),
  ...[...inDatabase]
    .filter((name) => !RESERVED.has(name))
    .map((name) => `"${name}" is reserved only in the database's list.`),
];
if (problems.length) {
  console.error(
    `${problems.join("\n")}\n\nRESERVED in src/lib/username.ts and is_reserved_username() need the same list: add a migration that sets it.`
  );
  process.exit(1);
}
