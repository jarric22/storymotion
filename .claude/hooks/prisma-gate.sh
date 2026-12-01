#!/usr/bin/env bash
# Hook B — PreToolUse Prisma migration gate.
# Hard-blocks destructive Prisma commands. Asks for explicit approval before
# `prisma migrate deploy` / `npm run db:migrate:*`, since those change a live
# Supabase database (dev or prod). Fail-open on unparseable input — the deny
# rules in settings.json still apply.

set -uo pipefail

INPUT=$(cat 2>/dev/null || echo '{}')
CMD=$(echo "$INPUT" | jq -r '.tool_input.command // empty' 2>/dev/null || true)

[ -z "$CMD" ] && exit 0

# Never allowed: these can wipe a database.
if echo "$CMD" | grep -qE 'prisma[[:space:]]+(migrate[[:space:]]+(dev|reset)|db[[:space:]]+push)'; then
  cat >&2 <<'MSG'
🛑 `prisma migrate dev`, `prisma migrate reset` and `prisma db push` are not allowed
on this project — they can reset a live Supabase database and delete all its data.

To change the schema: edit prisma/schema.prisma (with Jarric's OK), write the SQL
migration into prisma/migrations/<timestamp>_<name>/migration.sql, then apply it
with `npm run db:migrate:dev` (and `db:migrate:prod` once verified).
MSG
  exit 2
fi

# Allowed with approval: applying reviewed migrations.
if echo "$CMD" | grep -qE 'prisma[[:space:]]+migrate|npm[[:space:]]+run[[:space:]]+db:migrate(:[[:alnum:]_-]+)*'; then
  jq -n '{
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "ask",
      permissionDecisionReason: "🛑 This applies database migrations to a live Supabase database. Schema migrations are coordinated through Jarric — approve only if this migration has been reviewed. Run against dev first, prod only after verifying."
    }
  }'
  exit 0
fi

exit 0
