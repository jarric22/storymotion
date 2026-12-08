# Storymotion — Master TODO

Last updated: December 7, 2026

Add items as they come up with `/todo`.

---

## Immediate

Build order from `PRD.md` (inside out: reader → soundtrack → pilot → editor → bringing a story in). Each step works on its own with Baseball Love Letter, and every reader step gets a real-phone check.

- [x] Define the design system — see `DESIGN-SYSTEM.md`
- [x] 1. Story types in TypeScript + Baseball Love Letter hand-written as a seed file (no database yet)
- [x] 2. Design tokens and fonts from `design-system/tokens.json` in the Tailwind v4 theme
- [x] 3. Shared scene engine: preloading, dissolves, drift, scrims, focal-point cropping, motion tokens
- [x] 4. Slide reader: typer and fade, "tap to begin", phone and desktop. Settle tap/swipe/auto-advance and the desktop look first
- [x] 5. Song scoring: soundtrack page between cover and story, link resolution (`npm run song:resolve`), Skip soundtrack. Tested on desktop; real-phone Safari check still to do (with step 6's in-app browser test)
- [ ] 6. Pilot release: in-app browser music handoff test first (Gmail, Substack, Instagram), stories as storage data (out of the public repo), luminance script, public reader route + share preview, reading events
- [ ] 7. Scroll reader: scroll-linked transitions, image positions, desktop columns
- [ ] 8. Database tables + migrations from the refined types, tied to Supabase Auth (owner, RLS, live stories public). Reconcile with the existing `essays` table
- [ ] 9a. Editor: phone script view + story settings (reorder, split/merge, scene breaks, photo swap, font picker, autosave)
- [ ] 9b. Editor: edit in the reader + Preview
- [ ] 9c. Editor: desktop three-panel layout
- [ ] 10. New story sheet: Word upload first, then paste/blank, then Google Docs and Substack; photos before or after text; mode recommendation, fit check
- [ ] 11. Publish: slugs, Live status, newsletter snippet, custom domain

## Decide

- [ ] Are short video scenes in the MVP? (Scene engine is photos-only so far)

## Soon

- [ ] Custom SMTP for auth emails (Supabase → Authentication → Emails) — before the first outside writers
- [ ] Google sign-in (email + password is enough to start)
- [ ] Custom domain on Vercel + update Supabase auth redirect URLs

## Backlog

## Tech Debt

- [ ] Dev server sometimes serves stale Tailwind CSS (new or changed classes missing) until `.next/dev` is cleared and the server restarted. Likely the custom `@tailwindcss/turbopack` loader in `next.config.ts`; try the standard `@tailwindcss/postcss` setup
- [ ] Typing click sound for typer pace (parked: page audio vs the reader's own song)
