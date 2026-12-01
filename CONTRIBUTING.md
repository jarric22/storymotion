# Contributing to Storymotion

Welcome! This guide covers everything you need to know to contribute code to Storymotion.

## Quick Start

1. Follow `SETUP.md` to get the project running locally
2. Run `/letsstory` in Claude Code at the start of every session
3. Use `/new-feature` to start building

## Git Workflow

### Branch Strategy

```
feature/your-feature  →  develop  →  main
```

- **`main`**: Production (Vercel production deploy, `storymotion-prod` database). Never commit directly. Only receives PRs from `develop` via `/promote`.
- **`develop`**: Integration branch. Your PRs target here. Deploys to a Vercel preview URL backed by the `storymotion-dev` database.
- **Feature branches**: Where you work. One branch per feature/fix.

**Your work stops at `develop`.** Jarric handles promoting to production.

### Starting a Feature

```bash
git checkout develop
git pull origin develop
git checkout -b feature/short-description
```

Branch naming: `feature/what-it-does` or `fix/what-it-fixes`

### Making Commits

Use **conventional commits** (lowercase):

```bash
git commit -m "feat: add notification click-through navigation"
git commit -m "fix: resolve auth redirect loop on mobile"
git commit -m "refactor: extract share modal into reusable component"
git commit -m "chore: upgrade prisma to 7.3.0"
git commit -m "style: format files with prettier"
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `chore`

**Keep commits atomic** — one logical change per commit. Don't bundle unrelated changes.

### Opening a PR

Use `/finish-feature` in Claude Code, or manually:

```bash
git push -u origin feature/your-branch
gh pr create --base develop
```

Every PR needs:
- Clear title describing the change
- Summary of what and why
- Testing checklist (see PR template)
- Screenshots for UI changes

### After Your PR is Merged

Jarric will review and merge your PR. After it's merged:

```bash
git checkout develop
git pull origin develop
git branch -d feature/your-branch
```

## Code Quality

### Before Committing

These run automatically via pre-commit hooks, but you can run them manually:

```bash
npm run lint          # ESLint
npm run format        # Prettier
npx tsc --noEmit      # TypeScript check
npm run build         # Full build
```

Or use `/pr-check` in Claude Code to run all checks at once.

### Code Style

- TypeScript strict mode — avoid `any`
- Double quotes, semicolons, 2-space indent, 80-char line width (Prettier handles this)
- Follow existing patterns in the area you're modifying

## What NOT to Commit

- `.env` files (secrets — they live in Vercel; pull with `npm run env:pull`)
- `docs/` session notes (personal notes, git-ignored)
- Debug code or `console.log` statements
- Large binary files

## Database Changes

**Coordinate with Jarric before changing `prisma/schema.prisma`.**

There are two Supabase databases: `storymotion-dev` (local + previews) and `storymotion-prod`. So:
- Only one person should create a migration at a time
- See the migration flow in `CLAUDE.md` → "Database changes" (`db:diff` → save migration → `db:migrate:dev` → `db:migrate:prod` before promoting)
- After pulling a schema change, run `npx prisma generate` to update your local client
- Never run `prisma migrate dev`, `prisma migrate reset`, or `db push`. They can wipe a live database

## Slash Commands Reference

| Command | When to use |
|---------|------------|
| `/letsstory` | Start of every session |
| `/new-feature` | Starting a new feature |
| `/sync` | Pull latest develop into your branch (do this often!) |
| `/pr-check` | Before opening a PR |
| `/finish-feature` | Push and create a PR |
| `/setup` | First-time project setup |

## Getting Help

If you're stuck, message Jarric. He's awesome and knows everything.
