Promote `develop` to `main` — i.e. release to production. This command is for Jarric only.

The pipeline is: `feature/* → develop → main`
- `develop` deploys to Vercel **preview** (uses the `storymotion-dev` Supabase project)
- `main` deploys to Vercel **production** (uses the `storymotion-prod` Supabase project)

## Steps

1. **Verify this is Jarric**:
   - Run `gh api user --jq .login` (or `git config user.email` if `gh` isn't available)
   - If it is NOT `jarric22`, STOP: "This command is for Jarric only — he handles releases to production. Let him know when your PR is merged and ready to go."

2. **Check for uncommitted changes**:
   - Run `git status`
   - If there are uncommitted changes, warn and ask to commit or stash first

3. **Show what's being promoted**:
   - Run `git fetch origin develop main`
   - Run `git log --oneline origin/main..origin/develop`
   - If nothing new: "Nothing to promote — develop and main are already in sync."
   - **Pending migrations check**: run `git diff --name-only origin/main..origin/develop -- prisma/migrations`. If any new migration folders appear, say: "⚠️ This release includes database migrations. They need to be applied to prod (`npm run db:migrate:prod`) before or right as this goes live. Want to do that first?" Don't continue until they answer.
   - Show the list and ask: "These changes will go live in production. Ready to promote?"

4. **Promote via pull request**:
   - Create the PR: `gh pr create --base main --head develop --title "Promote develop → main" --body "<commit list from step 3>"`
   - Merge it: `gh pr merge <number> --merge` (a merge commit, not squash, so develop and main stay in sync)
   - Report: "Promoted develop → main via PR #[number]. Vercel is deploying to production now."

5. **Check the deploy**:
   - Wait a minute, then check the latest production deployment (Vercel MCP `list_deployments` / `get_deployment`, or `npx vercel ls`). Report whether it's Ready or failed. If it failed, pull the build logs and explain what broke.

6. **Update docs**:
   - Read `ARCHITECTURE.md` and scan the commits being promoted for changes that affect it:
     - New pages or routes added?
     - New components created?
     - New API endpoints?
     - New hooks or lib files?
     - Features completed that are listed under "What's Incomplete"?
     - New features that should be added to "What's Working"?
   - If anything needs updating, show Jarric what you'd change and ask: "Want me to update ARCHITECTURE.md with these changes?"
   - If yes: make the update on a `docs/` branch, open a PR to develop, and merge it.

## Important
- All pushes to protected branches MUST go through pull requests — never `git push origin main` directly
- Never force-push
- If the merge fails (conflict), stop and explain in plain language — don't try to fix it on `main`
