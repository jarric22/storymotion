# Storymotion — Master TODO

Last updated: December 7, 2026

Add items as they come up with `/todo`.

---

## Immediate

Build order from `PRD.md`: build the product first (readers → database → editor → bringing a story in), then publish and pilot once at the end. Each step works on its own with Baseball Love Letter, and every reader step gets a real-phone check.

- [x] Define the design system — see `DESIGN-SYSTEM.md`
- [x] 1. Story types in TypeScript + Baseball Love Letter hand-written as a seed file (no database yet)
- [x] 2. Design tokens and fonts from `design-system/tokens.json` in the Tailwind v4 theme
- [x] 3. Shared scene engine: preloading, dissolves, drift, scrims, focal-point cropping, motion tokens
- [x] 4. Slide reader: cover, typer and fade, Instagram-Stories taps, progress bars, end card, phone and desktop
- [x] 5. Song scoring: soundtrack page between cover and story, link resolution (`npm run song:resolve`), Skip soundtrack. Tested on desktop
- [x] 6. Scroll reader: pinned full-screen photos, scroll-linked dissolves and drift, beats fading within a readable band, headings, captions, desktop columns. Built on "Someday, Somewhere in Baja"
- [x] 7. Database tables + migrations from the refined types, tied to Supabase Auth (owner, RLS, live stories public). Reconcile with `essays`; move Baseball Love Letter out of the repo into the database
- [x] 8a (part 1). Editor: phone script view + story settings (reorder, split/merge, scene breaks, photo swap among the story's photos, focal point with phone/desktop crops, font picker, autosave)
- [ ] 8a (part 2). Editor: add new photos from the camera roll (resize, upload to `media`, storage permissions) and change the song (resolve link, copy cover art into storage)
- [ ] 8b. Editor: edit in the reader + Preview
- [ ] 8c. Editor: desktop three-panel layout
- [ ] 9. New story sheet: Word upload first, then paste/blank, then Google Docs and Substack; photos before or after text; luminance at import; mode recommendation, fit check
- [ ] 10. Publish and pilot: real-phone + in-app browser soundtrack tests first; slugs, Live status, public route, share previews, newsletter snippet, reading events, custom domain + SMTP; then invite outside writers

## Soon

- [ ] 🔨 @jarric — Slide text position grid (next, before 8b): replace "Text position" + "Align text" with one 3 × 3 grid per screen. Phone: up/down = band (top, center, bottom), left/right = line alignment. Desktop: up/down = where the column sits (new; today it's always vertically centered), left/right = column side with lines aligned to match. Center = fully centered. Needs 4 corner darkening shapes; applies to story default, scene overrides and the title page; convert Baseball and Baja to the closest match (settings JSON, no schema change). Scroll keeps its desktop column picker and left-aligned text
- [ ] Slide auto-play (before 8b, so Preview and "Play from here" can use it): beats advance on their own at Typer pace, no tapping. Decide: per-story setting (Tap or Auto-play); how long a beat lingers after typing (`BeatSettings.holdMs` exists, unused); longer holds for headings and breathers; pause/play control and what a tap does; Typer only or Beat (fade) too. Reverses the PRD's "no auto-advance for the MVP": update it
- [ ] Google sign-in (email + password is enough to start)
- [ ] Update Supabase auth redirect URLs when the custom domain lands (step 10)

## Backlog

- [ ] Paired photos (after the database step, with the editor): a scene can hold 2 photos, split along the screen's long side — side by side on desktop (best for 2 portraits), stacked on phones (best for 2 landscapes). Each keeps its own focal point and drifts on its own; the pair dissolves as one; thin dark seam; text and scrim unchanged. Data: a scene's `mediaId` becomes 1–2 photos. Editor: "Add a second photo" + swap; import can suggest a pair for back-to-back photos
- [ ] Short muted video scenes in both readers, the editor and import (decided: after the MVP)
- [ ] Phone check of the Scroll reader on a real device (with step 10's phone tests)

## Tech Debt

- [ ] Dev server sometimes serves stale Tailwind CSS (new or changed classes missing) until `.next/dev` is cleared and the server restarted. Likely the custom `@tailwindcss/turbopack` loader in `next.config.ts`; try the standard `@tailwindcss/postcss` setup
- [ ] Typing click sound for typer pace (parked: page audio vs the reader's own song)
