# Antenna — Master TODO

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
- [x] 9 (part 2). New story from a link: a Google Doc shared as anyone with the link (read from its mobile view, photos at the size Google keeps: far bigger than a .docx download's) or a Substack post (photos from the original uploads), through the same four steps. The import engine (`useImport`) and one HTML walker are shared by every source; Word upload is now the fallback link; Photo Check flags a photo only when it's soft on both phone and desktop
- [ ] 9 (part 3). More link sources: Medium, WordPress and Ghost readers (each finding its full-size photos), then a general article fallback (likely Mozilla Readability). Photos then come from each site's own address as well as known image services: relax the photo hosts with care (the address checks stay)
- [ ] 🔨 @jarric — Riff × Antenna edition (plan: `.claude/plans/riff-antenna-page.md`): Riff suggests an Antenna edition at publish for photo-rich pieces; one click hands the piece to Antenna (signed ticket, email-matched), landing on Text Match; the edition stays linked (`sourceUrl`) and, once Live, plays inside the Riff piece below the title and byline, above the text, while comments stay on Riff. No Riff schema change (Antenna answers "is there a Live edition of piece X?"). Done: the secret in both apps (December 13); Antenna's embed pages (`/embed/<username>/<slug>` and its `/cover` player). Riff's embedded reader, linked by hand, is on Riff's branch (plan step 1.5). Antenna's receive page is done (`/import/riff`, plan step 3: Make it, then an account step only if needed; new accounts created confirmed; the piece's cover becomes the story's; "Add to your Riff piece" after publishing). Riff's ticket and export are built on Riff's branch; still Riff's: `?antenna=` on the write page. Riff links in the new story link bar: built (`feature/riff-link-import`; the author's own pieces only, through Riff's existing export, no Riff change). Next: `RIFF_URL` and `RIFF_PHOTOS_URL` on Vercel preview and production (redeploy after: the photo setting is read at build). The embed pages are also the start of 10e. Open: privacy for non-public Riff pieces (start with public pieces only)
- [x] 9.5. Dashboard (Your stories, `/stories`): the writer's home screen, designed (it was a stopgap list since step 7). Title-page story cards (cover at its focal point, title, Draft or Live on the photo), the link bar on the page (New story, a document button for Word), ⋯ for Edit, Preview, Copy link once live, Delete with the trash-can confirm; a first-visit page; phone and desktop. "stories" reserved as a username. Gives step 10's Live status and share links a home. Includes Delete a story (rows and the `stories/<storyId>/` storage folder)
- [x] 10a. Publish: a Publish button that makes a story Live, the public reader on production, the link locked at first publish (old links redirect after a rename), share previews (cover, title, author), Copy link and All · Live · Drafts on Your stories; a Live story's card opens it as readers see it; desktop Story settings in the panel; the phone editor header's ☰ drop-down
- [x] 10f. Landing page and sign in: the public home page (what Antenna is, from the Claude Design Broadcast landing mock-up and hero explorations) and a designed sign-in and sign-up page
- [ ] 10e. Live embed: a Live story playable inline on other sites. Started for Riff (December 13): `/embed/<username>/<slug>` and the `/cover` player already work for any site; still to do here: open the framing beyond Riff (`next.config.ts`), what a tap does on sites without Riff's full-screen layer (open antenna.page in a new tab, or a small Antenna script that opens the same layer), the embed code and oEmbed. An embed version of the reader (`/embed/<username>/<slug>`: compact, tap-through, "Open in Antenna"), an embed code to copy from the Publish sheet (`<iframe>`, sized for the mode), and oEmbed so platforms turn a pasted link into the embed on their own (WordPress, Ghost, Notion via Iframely). Riff's embed is planned in the Riff × Antenna edition item (its embed page comes first). Email and Google Docs can't run live content: a motion card (a short looping GIF/MP4 of the title page, made in the browser) is the option there, and a rich "copy for email" card with it
- [ ] 10. Publish and pilot: real-phone + in-app browser soundtrack tests first; slugs, Live status, public route, share previews, newsletter snippet, reading events, custom domain + SMTP; then invite outside writers

## Soon

- [ ] Scroll reader in a box, not the window: `ScrollReader` (and `useScrollScenes`, its three jumps to a place) scrolls a container it's given, falling back to the window as now (readers unchanged). Then the real reader runs inside a `DeviceFrame`: Choose Mode's preview scrolls in Scroll (today it's the editor's Story view, a scene a tap), small and expanded, on Phone and Desktop; and the editor's Preview gets its phone frame (the item below)
- [ ] Scroll Preview in a phone frame (desktop editor): Play on the Phone frame plays a Scroll story in a phone-sized frame, as Slide already does. The Scroll reader needs to scroll inside its frame (not the window) and take phone or desktop from the frame, not the window's width; check published Scroll stories are unchanged
- [x] Sections and songs in the script: a story is a title page, then a sequence of Scenes, Sections (label + title over a photo) and Songs (one or more; none means silent). The script reads in that order; the "+" adds a Scene, Section or Song; each has its own sheet. Auto-play waits at sections and songs; the end card credits every song; Scroll shows a first song before the essay, later ones inline
- [ ] Scenes without a photo (fallback, not the happy path): a scene the writer skipped adding a photo to. Its background is ambient: the previous page's photo, heavily blurred and darkened almost to black, still drifting slowly (plain near-black when there's no photo before it). Text needs no scrim there. Photo sheets keep photos first; skipping is a quiet way out, not a tile competing with them. Data: likely a settings flag (the scene keeps the previous photo's id), so no schema change; confirm in planning. Scroll: a dark stretch of the essay. Prototype the ambient look in the scene-engine sandbox first
- [x] Slide text position grid: one 3 × 3 grid per screen for Slide (story default and scene overrides), with corner darkening; a title position for the title page; Scroll keeps its desktop column
- [x] Slide auto-play: Typer stories advance on their own (on by default, author can turn off, reader can pause); holds after typed lines, headings and breathers (Short / Medium / Long); 150ms more at line breaks
- [x] Type size review: every size is a named style; line heights are whole pixels on the 4px grid where close; script-beat 15px, ui-heading 20px, label-small only where 11px won't fit; font picker shows each font at 75% of its reading size; no raw sizes left
- [x] Start from scratch: a new story with no doc or link, in the import's steps (Title, Photos, Text, Mode). Photos batch-uploaded (at least one), text typed or pasted (one paragraph per beat, may be skipped: then each photo a scene, Slide), Place (drag photos between the beats; leftovers wait under Not in a scene yet)
- [ ] Next: Scroll preview on its phone screen. On desktop, Preview in Scroll always plays the desktop layout full-window (Slide already plays in a phone frame when the editor's screen is Phone). Make the Scroll reader scroll inside its own box and size by it (not the window and `svh`), so Preview can play it in the same `DeviceFrame`; check the public reader is unchanged
- [ ] Private Google Docs: Google sign-in and Google's file picker (`drive.file`), so a doc needn't be shared; needs Google's app review before outside writers
- [ ] Password reset: "Forgot password?" on Sign in and on the Riff receive page's Welcome back (keeping the writer's place from Riff), an email with a link back, and a page to set a new password (Supabase `resetPasswordForEmail` + `updateUser`). Antenna has none yet, so a writer who forgets their password can't get back in
- [ ] Google sign-in (email + password is enough to start)
- [ ] Update Supabase auth redirect URLs when the custom domain lands (step 10)

## Backlog

- [ ] Button refactor: one shared component for each kind of button instead of one-offs, with better, consistent hover effects. An `IconButton` (square, 4px corners, 44px target, plain or on a photo's translucent chip, optional label under it) for the hand-built icon buttons (the readers' close and arrows, the photo preview's actions, the editor's tools); a `TextLink` (the quiet underlined link: Skip, sign in, terms, the account sheet, the receive page, the song card, which already has the classes as a constant); a `RemoveChip` (the 24px ✕ on photo tiles, four copies: Photo Check's extras, Start from scratch's photos, Place Photos, the editor's photo sheet; only the last has a hover). One tile hover for clickable photos (Photo Check zooms, Your stories changes the border). Add each to the component catalog in DESIGN-SYSTEM.md

- [ ] Paired photos (after the database step, with the editor): a scene can hold 2 photos, split along the screen's long side — side by side on desktop (best for 2 portraits), stacked on phones (best for 2 landscapes). Each keeps its own focal point and drifts on its own; the pair dissolves as one; thin dark seam; text and scrim unchanged. Data: a scene's `mediaId` becomes 1–2 photos. Editor: "Add a second photo" + swap; import can suggest a pair for back-to-back photos
- [ ] Short muted video scenes in both readers, the editor and import (decided: after the MVP)
- [ ] Phone check of the Scroll reader on a real device (with step 10's phone tests)

## Tech Debt

- [ ] Dev server sometimes serves stale Tailwind CSS (new or changed classes missing) until `.next/dev` is cleared and the server restarted. Likely the custom `@tailwindcss/turbopack` loader in `next.config.ts`; try the standard `@tailwindcss/postcss` setup
- [ ] Typing click sound for typer pace (parked: page audio vs the reader's own song)
