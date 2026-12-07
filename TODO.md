# Storymotion — Master TODO

Last updated: December 6, 2026

Add items as they come up with `/todo`.

---

## Immediate

Build order from `PRD.md` (inside out: reader → soundtrack → editor → bringing a story in). Each step works on its own with Baseball Love Letter.

- [x] Define the design system — see `DESIGN-SYSTEM.md`
- [x] 1. Story types in TypeScript + Baseball Love Letter hand-written as a seed file (no database yet)
- [x] 2. Design tokens and fonts from `design-system/tokens.json` in the Tailwind v4 theme
- [ ] 🔨 @jarric — 3. Shared scene engine: preloading, dissolves, drift, scrims, focal-point cropping, motion tokens
- [ ] 4. Slide reader: typer and fade, "tap to begin", phone and desktop. Refine on Baseball Love Letter
- [ ] 5. Scroll reader: scroll-linked transitions, image positions, desktop columns
- [ ] 6. Song scoring: soundtrack card, cross-service link resolution, fallbacks
- [ ] 7. Database tables + migrations from the refined types, tied to Supabase Auth (owner, RLS, live stories public). Reconcile with the existing `essays` table
- [ ] 8. Editor: edit in the reader, script view, desktop three-panel layout, Preview, beat font picker
- [ ] 9. New story sheet: start blank + paste text first, then Word/Google Docs upload and Substack import, mode recommendation, fit check
- [ ] 10. Publish: slugs, public reader route, Live status, Open Graph previews, newsletter snippet

## Soon

- [ ] Custom SMTP for auth emails (Supabase → Authentication → Emails) — before the first outside writers
- [ ] Google sign-in (email + password is enough to start)
- [ ] Custom domain on Vercel + update Supabase auth redirect URLs

## Backlog

## Tech Debt
