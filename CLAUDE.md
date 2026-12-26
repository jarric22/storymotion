# Antenna

**Antenna** turns finished personal writing into scored, cinematic stories readers move through on their phone — for writers and storytellers, from poems to essays. Built with Next.js 16 (App Router), Prisma, Tailwind, and Supabase (Postgres, Auth, Storage), deployed on Vercel. Live at **antenna.page**.

**Formerly Storymotion.** The product is Antenna everywhere people see it. The repo (`jarric22/storymotion`), the local folder, the Vercel project (`storymotion`) and the Supabase projects (`storymotion-dev`, `storymotion-prod`) keep the old name: they're real identifiers, so leave them.

## Getting Started

**Run `/letsstory` at the start of every session.** It loads project context, checks your environment, and gets you building. You don't need to read anything else first.

If the user asks you to "regain context" or "catch up", run `/letsstory`.

## Slash Commands

| Command | What it does |
|---------|-------------|
| `/letsstory` | Start of every session — loads context, checks state, asks what to build |
| `/new-feature` | Start a new feature — creates branch, explores codebase, proposes approach |
| `/todo` | View, claim, add, or complete items on the shared TODO list |
| `/test` | Start the dev server and test your changes locally |
| `/sync` | Pull latest develop into your feature branch — prevents merge conflicts |
| `/pr-check` | Pre-PR validation — lint, type-check, build, commit format |
| `/review` | Optional quality pass on a PR — design system, component reuse, code quality. Encouraged, not required to merge |
| `/finish-feature` | Push branch, create a PR to develop, and merge it (or leave it open for a quick review) |
| `/promote` | Jarric only — release develop → main (production) |
| `/setup` | First-time setup — walks through environment, deps, database |

## Rules

### Git (mandatory)
- **Never commit directly to `main` or `develop`**
- Always use feature branches: `feature/short-description` or `fix/short-description`
- Conventional commits (lowercase): `feat:`, `fix:`, `refactor:`, `chore:`, `style:`, `docs:`
- Keep commits atomic — one logical change per commit
- See `CONTRIBUTING.md` for the full workflow

### Code
- TypeScript strict mode — no `any` unless absolutely necessary
- Use Prisma ORM exclusively for app data — no raw SQL (migration files are the exception)
- Auth is **Supabase Auth**, email + password for now (Google sign-in later). Use `requireAuth()` from `src/lib/auth.ts` on all protected API routes, and `requireUser()` in protected pages / server actions. The exceptions: the editor's server actions (`src/app/edit/[storyId]/actions.ts`) and the import's (`src/app/stories/actions.ts`: creating the draft, fetching a linked page, deleting a half-made draft, saving where you write, and deleting your account from the account sheet) use `getUser()` and return `signed-out`, because a redirect mid-edit or mid-import would lose the writer's work; they still check ownership on every query. The Riff integration's actions (`src/integrations/riff/actions.ts`) do the same: signing in and creating an account happen there, and reading the piece answers with an error the page shows (a redirect would lose the writer's place from Riff); reading the piece still requires the signed-in, confirmed email to be the ticket's; the Publish sheet's signed link back to Riff (`riffReturnLink`) answers `signed-out` the same way, so the sheet can say so, and checks the story is the writer's own. Pitch links do the same: claiming a story (`claimStory`, `src/app/p/[token]/actions.ts`) uses `getUser()` and returns `signed-out`, so the pitch page can say so and bring the writer back to Make it yours; Growth stories' actions (`src/app/stories/growth/actions.ts`) use `getSignedIn()` and answer `{ ok: false }` for anyone signed out or not on the team, so the sheet shows its error in place; each still checks the team (`canPitch`) and ownership
- Use the Supabase clients in `src/lib/supabase/` (`server.ts` on the server, `client.ts` in client components) — never create ad-hoc clients
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to the browser; only `NEXT_PUBLIC_*` vars are client-safe
- Run `npm run lint` and `npm run format` before committing
- Follow existing patterns in the area you're modifying
- **Read `DESIGN-SYSTEM.md` before building any UI.** Follow existing design patterns exactly — colors, spacing, borders, shadows. Reuse shared components from the catalog before creating new ones.

### What NOT to commit
- `.env` files (secrets — already in `.gitignore`)
- `docs/` session notes (personal — already in `.gitignore`)
- Debug code, `console.log` statements

### Database changes
- If you need to change `prisma/schema.prisma`, coordinate with Jarric first (the schema hook asks for approval)
- Only one person should create migrations at a time
- Two Supabase projects: **`storymotion-dev`** (local dev + Vercel previews) and **`storymotion-prod`** (production). Env vars come from Vercel — `npm run env:pull` writes `.env.local` (dev).
- Migration flow: edit the schema → `npm run db:diff` prints the SQL from the last committed schema to your edits (what the dev DB needs; commit each migration with its schema change) → review it (it must NOT drop `profiles_id_fkey`, the trigger, or RLS) → save it as `prisma/migrations/<YYYYMMDDHHMMSS>_<name>/migration.sql` → `npm run db:migrate:dev` → verify → `npm run env:pull:prod && npm run db:migrate:prod` right before promoting to `main`.
- `profiles` rows are created by a database trigger on `auth.users` — don't create them in app code.
- **Never run `prisma migrate dev`, `prisma migrate reset`, or `db push`.** They can wipe a live database. The prisma hook blocks them.

## Quick Reference

```bash
npm run dev              # Start dev server (http://localhost:3000)
npm run build            # Production build
npm run lint             # ESLint
npm run format           # Prettier
npx tsc --noEmit         # Type check
npm run db:studio:dev    # Visual database browser (dev DB)
npm run env:pull         # Pull dev env vars from Vercel into .env.local
npx prisma generate      # Regenerate Prisma client after schema changes
```

## Development Track

Everyone (starting with Jarric) follows this flow. Guide them through it — suggest the next step, don't make them guess. Let them explore or ask questions between steps, but always bring them back to the track.

```
/letsstory → /new-feature → build → /test → /finish-feature → merge
```

1. **`/letsstory`** — start of every session. Loads context, checks state. → suggests `/new-feature` or `/todo`
2. **`/new-feature`** — syncs with develop, creates branch, builds the feature. → suggests `/test`
3. **`/test`** — starts dev server for local testing. → suggests `/finish-feature` or fix bugs
4. **`/finish-feature`** — syncs with develop, validates, pushes, creates PR, then **merges it to develop** (or leaves it open for a quick `/review` first). → done

After each step completes, proactively suggest the next one: "Ready to test? Run `/test`" or "Happy with it? Run `/finish-feature`."

### Merging (develop)

**Anyone can merge their own PR to develop — no approval required.** Review is encouraged (a quick `/review` from a friend) but never a blocker. `main` stays protected; only Jarric promotes develop → main with `/promote`. `develop` deploys to a Vercel preview; `main` deploys to production.

**The one exception: database/schema changes still coordinate through Jarric.** If a PR touches `prisma/schema.prisma`, don't self-merge — check with Jarric first (the schema-edit and prisma hooks enforce this too).

### Context persistence (compaction)

When context is compacted, always preserve these in the summary:
- What branch the user is on and what they're building
- Where they are in the development track (building, testing, finishing)
- The plan file path if one exists (in `.claude/plans/`)
- Any design decisions or scope choices the user confirmed

If context is lost, reconstruct from git: check the branch name, `git log --oneline develop..HEAD`, and plan files in `.claude/plans/`.

### Auto-sync

Always sync with develop at these points (don't ask, just do it):
- **Before creating a feature branch** (`/new-feature` step) — `git checkout develop && git pull origin develop`
- **Before finishing** (`/finish-feature` step) — merge latest develop into the feature branch
- **After long builds** — if the build took many commits, sync before testing to catch conflicts early

## Project Context

- **Product**: `PRD.md` — why Antenna exists, who it's for, the pillars, scope (MVP, later, non-goals), the pilot, risks and open questions. Not a build spec: how things look and behave is DESIGN-SYSTEM.md, how they're built is ARCHITECTURE.md
- **What's next**: `TODO.md` — the build order and open work
- **Architecture**: `ARCHITECTURE.md` — file map, schema, tech stack, current state
- **Design system**: `DESIGN-SYSTEM.md` — colors, typography, spacing, borders, shadows, shared component catalog. Tokens in `design-system/tokens.json`

The `/letsstory` command reads these automatically — you shouldn't need to read them manually.

## Team

When referring to collaborators in chat, PR descriptions, or anywhere user-facing, use real names. Never display raw GitHub handles.

| GitHub handle | Real name |
|---------------|-----------|
| `jarric22` | Jarric |

Add a row here when a collaborator joins (and add them to `CODEOWNERS`).
