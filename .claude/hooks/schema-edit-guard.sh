#!/usr/bin/env bash
# Hook — PreToolUse schema edit guard.
# Edits to prisma/schema.prisma need Jarric's explicit OK. Instead of a hard
# block, this asks for approval in the permission prompt, so Jarric can say yes
# and anyone else gets a clear stop sign.

set -uo pipefail

INPUT=$(cat 2>/dev/null || echo '{}')
FILE=$(echo "$INPUT" | jq -r '.tool_input.file_path // empty' 2>/dev/null || true)

[ -z "$FILE" ] && exit 0

case "$FILE" in
  */prisma/schema.prisma|prisma/schema.prisma)
    jq -n '{
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "ask",
        permissionDecisionReason: "🛑 This edits the database schema (prisma/schema.prisma). Schema changes are coordinated through Jarric. Approve only if you are Jarric (or he signed off). After editing, write a migration in prisma/migrations/ and apply it with npm run db:migrate:dev, then db:migrate:prod once verified."
      }
    }'
    exit 0
    ;;
esac

exit 0
