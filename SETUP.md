# Setting Up Storymotion

Get the project running on your machine. This should take about 10 minutes.

## How the pieces fit

| Piece | Where | What it does |
|-------|-------|--------------|
| Code | GitHub `jarric22/storymotion` | `develop` = integration, `main` = production |
| Hosting | Vercel project `storymotion` | `main` → production deploy, every other branch → preview URL |
| Database, Auth, Storage | Supabase `storymotion-dev` | Used by local dev and Vercel previews |
| Database, Auth, Storage | Supabase `storymotion-prod` | Used by production only |
| Secrets | Vercel environment variables | Injected by the Vercel ↔ Supabase integration. Nothing is copied by hand |

## Prerequisites

- **Node.js 20+** — check with `node --version`. Install from [nodejs.org](https://nodejs.org/) or with [nvm](https://github.com/nvm-sh/nvm)
- **Git** — check with `git --version`
- **Claude Code** (recommended) — makes development way easier

## Step 1: Clone the Repo

```bash
git clone https://github.com/jarric22/storymotion.git
cd storymotion
git checkout develop
```

## Step 2: Install Dependencies

```bash
npm install
```

## Step 3: Pull Environment Variables from Vercel

```bash
npx vercel login              # once per machine
npx vercel link               # pick the "storymotion" project
npm run env:pull              # writes .env.local (points at storymotion-dev)
```

`.env.local` is gitignored. Never commit it. If it ever goes stale, re-run `npm run env:pull`.

## Step 4: Generate the Database Client

```bash
npx prisma generate
```

The databases are already migrated. You don't need to run a migration during setup.

## Step 5: Verify Everything Works

```bash
npm run build
```

If this passes, you're good!

## Step 6: Start Developing

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000). You should see the Storymotion landing page, and be able to sign up at `/login?mode=signup`.

## Using Claude Code

Open a terminal in the `storymotion` directory and run:

```
/letsstory
```

This loads the project context and gets you oriented. It's the best way to start every session.

### Available Commands

| Command | What it does |
|---------|-------------|
| `/letsstory` | Start of every session — loads context, checks your state |
| `/new-feature` | Start building something new |
| `/sync` | Stay up to date with develop |
| `/pr-check` | Make sure your code is ready for review |
| `/finish-feature` | Push, open a PR to develop, and merge it |
| `/promote` | Jarric only — release develop → main (production) |
| `/setup` | Re-run this setup interactively (if something broke) |

## Troubleshooting

### `npm run build` fails
- Make sure `.env.local` exists. Re-run `npm run env:pull`
- Try `npx prisma generate` again
- Check your Node version is 20+

### Sign-up email never arrives / confirmation link goes to the wrong place
- Supabase's built-in email sender is rate-limited (a few emails per hour). For real users, add a custom SMTP provider (e.g. Resend) in Supabase → Authentication → Emails
- The redirect URLs allowed for each Supabase project live in Supabase → Authentication → URL Configuration

### Database errors
- Re-run `npm run env:pull`, then `npx prisma generate`
- Never run `prisma migrate dev`, `prisma migrate reset` or `prisma db push`, and never accept a reset prompt
