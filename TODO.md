# Storymotion — Master TODO

Last updated: December 10, 2026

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
- [x] 8a (part 2). Editor: add photos from the camera roll (resized, metadata stripped, stored per story; delete unused), change the song (Find song from a link, cover art copied in, old art cleaned up), new scene from a beat or the "+" between scenes
- [x] 8b. Editor: edit in the reader + Preview
- [x] 8c. Editor: desktop three-panel layout
- [x] 9 (part 1). New story from a Word upload: Begin Import → Photo Check (originals matched and swapped in) → Text Match → Choose Mode, then a draft in the editor
- [ ] 9. New story sheet: Word upload first, then paste/blank, then Google Docs and Substack; photos before or after text; luminance at import; mode recommendation, fit check
- [ ] 🔨 @jarric — 9 (part 2). One import flow for every source: Begin Import → Photos → Text → Choose Mode, the same screens whatever the way in. Each source only fills in different parts up front:
  - Pull the import engine out of `NewStory.tsx` (title, photos, swaps, removals, scene breaks, mode, build) so every source shares it; source readers each give blocks, photos and a title (`readDocx` is the first)
  - Text becomes scene breaks: the paragraphs cut into as many scenes as there are photos. Documents start the cuts from photo positions (Before / After become presets); manual starts them spread by length, headings always starting a scene; the writer moves a cut by tapping the paragraph a scene starts on
  - Order: paste from Google Docs / Substack next (closest to Word, removes the download step, and tests whether Google gives full-size photos); then manual (photo dump from the library, ordered, plus pasted text: Photos becomes Add Photos with drag to order, maybe date-taken first); then links (Substack, Medium, WordPress)
  - Pasted and linked images never go into the database: each becomes a file through the same resize and upload as the camera roll (data: URLs decoded on the device; remote ones fetched by the server from an allowlist of hosts, with size, type and time limits). Beats stay plain text
- [ ] 10. Publish and pilot: real-phone + in-app browser soundtrack tests first; slugs, Live status, public route, share previews, newsletter snippet, reading events, custom domain + SMTP; then invite outside writers

## Soon

- [ ] Scroll Preview in a phone frame (desktop editor): Play on the Phone frame plays a Scroll story in a phone-sized frame, as Slide already does. The Scroll reader needs to scroll inside its frame (not the window) and take phone or desktop from the frame, not the window's width; check published Scroll stories are unchanged
- [x] Sections and songs in the script: a story is a title page, then a sequence of Scenes, Sections (label + title over a photo) and Songs (one or more; none means silent). The script reads in that order; the "+" adds a Scene, Section or Song; each has its own sheet. Auto-play waits at sections and songs; the end card credits every song; Scroll shows a first song before the essay, later ones inline
- [ ] Scenes without a photo (fallback, not the happy path): a scene the writer skipped adding a photo to. Its background is ambient: the previous page's photo, heavily blurred and darkened almost to black, still drifting slowly (plain near-black when there's no photo before it). Text needs no scrim there. Photo sheets keep photos first; skipping is a quiet way out, not a tile competing with them. Data: likely a settings flag (the scene keeps the previous photo's id), so no schema change; confirm in planning. Scroll: a dark stretch of the essay. Prototype the ambient look in the scene-engine sandbox first
- [x] Slide text position grid: one 3 × 3 grid per screen for Slide (story default and scene overrides), with corner darkening; a title position for the title page; Scroll keeps its desktop column
- [x] Slide auto-play: Typer stories advance on their own (on by default, author can turn off, reader can pause); holds after typed lines, headings and breathers (Short / Medium / Long); 150ms more at line breaks
- [x] Type size review: every size is a named style; line heights are whole pixels on the 4px grid where close; script-beat 15px, ui-heading 20px, label-small only where 11px won't fit; font picker shows each font at 75% of its reading size; no raw sizes left
- [ ] Google sign-in (email + password is enough to start)
- [ ] Update Supabase auth redirect URLs when the custom domain lands (step 10)

## Backlog

- [ ] Paired photos (after the database step, with the editor): a scene can hold 2 photos, split along the screen's long side — side by side on desktop (best for 2 portraits), stacked on phones (best for 2 landscapes). Each keeps its own focal point and drifts on its own; the pair dissolves as one; thin dark seam; text and scrim unchanged. Data: a scene's `mediaId` becomes 1–2 photos. Editor: "Add a second photo" + swap; import can suggest a pair for back-to-back photos
- [ ] Short muted video scenes in both readers, the editor and import (decided: after the MVP)
- [ ] Phone check of the Scroll reader on a real device (with step 10's phone tests)
- [ ] Delete a story (dashboard): removes its rows and its storage folder (`stories/<storyId>/`, via the admin client and `removeFile()`), so photos don't linger on the 1 GB free tier

## Tech Debt

- [ ] Dev server sometimes serves stale Tailwind CSS (new or changed classes missing) until `.next/dev` is cleared and the server restarted. Likely the custom `@tailwindcss/turbopack` loader in `next.config.ts`; try the standard `@tailwindcss/postcss` setup
- [ ] Typing click sound for typer pace (parked: page audio vs the reader's own song)
