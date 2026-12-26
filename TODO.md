# Antenna — Master TODO

Last updated: December 14, 2026

Add items as they come up with `/todo`.

---

## Immediate

Build order: build the product first (readers → database → editor → bringing a story in), then publish and pilot once at the end. Each step works on its own with Baseball Love Letter, and every reader step gets a real-phone check.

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
- [x] 9. New story sheet: Word upload, links (Google Docs, Substack, Riff), Start from scratch, photos before or after text, mode guessed from the writing
- [x] 9 (part 2). New story from a link: a Google Doc shared as anyone with the link (read from its mobile view, photos at the size Google keeps: far bigger than a .docx download's) or a Substack post (photos from the original uploads), through the same four steps. The import engine (`useImport`) and one HTML walker are shared by every source; Word upload is now the fallback link; Photo Check flags a photo only when it's soft on both phone and desktop
- [ ] 9 (part 3). More link sources: Medium, WordPress and Ghost readers (each finding its full-size photos), then a general article fallback (likely Mozilla Readability). Photos then come from each site's own address as well as known image services: relax the photo hosts with care (the address checks stay)
- [x] Riff × Antenna edition (plan: `.claude/plans/riff-antenna-page.md`): Riff hands a piece to Antenna (signed ticket, email-matched) at `/import/riff`; Riff links in the link bar for the author; "Add to your Riff piece" after publishing (signed return link); the Live edition plays inside the Riff piece (`/embed/<username>/<slug>` and `/cover`)
- [x] 9.5. Dashboard (Your stories, `/stories`): the writer's home screen, designed (it was a stopgap list since step 7). Title-page story cards (cover at its focal point, title, Draft or Live on the photo), the link bar on the page (New story, a document button for Word), ⋯ for Edit, Preview, Copy link once live, Delete with the trash-can confirm; a first-visit page; phone and desktop. "stories" reserved as a username. Gives step 10's Live status and share links a home. Includes Delete a story (rows and the `stories/<storyId>/` storage folder)
- [x] 10a. Publish: a Publish button that makes a story Live, the public reader on production, the link locked at first publish (old links redirect after a rename), share previews (cover, title, author), Copy link and All · Live · Drafts on Your stories; a Live story's card opens it as readers see it; desktop Story settings in the panel; the phone editor header's ☰ drop-down
- [x] 10f. Landing page and sign in: the public home page (what Antenna is, from the Claude Design Broadcast landing mock-up and hero explorations) and a designed sign-in and sign-up page
- [x] 10e. Live embed on Riff: `/embed/<username>/<slug>` and the `/cover` player, framed by Riff's domains
- [ ] 10. Publish and pilot: newsletter snippet, reading events; then invite outside writers
- [x] Readers page (`/stories/readers`): where you write (a Substack or any site), with views, clicks and click rate, overall and per story. Stories end with their original post, else with that
- [x] Share: readers pass a Live story on from its ending; Readers shows shares and the views they bring, how many finished, and where readers came from
- [ ] Readers: buttons of their own for WordPress and beehiiv links (today they get the general one)
- [x] Share as video (`/edit/<storyId>/video`, `src/integrations/reel/`): a Live story as a vertical video (Original as the reader plays it, or laid out for Instagram Story or Reel, with Instagram's controls drawn over the preview), made on the writer's phone and never stored. The title page and a closing page (Now on Substack, Made with Antenna) each optional, any page to any page between (songs left out), up to 90 seconds for Instagram (3 minutes for Original); Slide plays as auto-play, Scroll glides up as its auto-scroll; Share (the share sheet: Instagram, Save Video) or Download. Check on an iPhone after the next promote: the share sheet offers Instagram and it opens as a Story or a Reel
- [x] Pitch links (`/p/<token>`): the founder makes a story from a writer's piece and sends a private page with the story, its Instagram Story or Reel, and Make it yours, which moves the story into the writer's account
- [x] Growth stories (`/stories/growth`): a dropdown on Your stories to one page the growth team shares, with who each pitch is for, who made it, and when it was sent, viewed and claimed
- [ ] Growth stories: let any teammate edit a story, not only whoever made it

## Soon

- [x] Scroll reader in a box, not the window: `ScrollReader` `box` scrolls a box of its own inside a `DeviceFrame` (heights from the frame's `--sh`, measurements from `useScrollScenes`' `container`); Choose Mode's Scroll preview is the real reader, scrolling, from the first paragraph
- [x] Scroll Preview in a phone frame (desktop editor): Play on the Phone frame plays a Scroll story in a phone-sized frame, as Slide does (`ScrollReader` `box`)
- [x] Sections and songs in the script: a story is a title page, then a sequence of Scenes, Sections (label + title over a photo) and Songs (one or more; none means silent). The script reads in that order; the "+" adds a Scene, Section or Song; each has its own sheet. Auto-play waits at sections and songs; the end card credits every song; Scroll shows a first song before the essay, later ones inline
- [ ] Scenes without a photo (fallback, not the happy path): a scene the writer skipped adding a photo to. Its background is ambient: the previous page's photo, heavily blurred and darkened almost to black, still drifting slowly (plain near-black when there's no photo before it). Text needs no scrim there. Photo sheets keep photos first; skipping is a quiet way out, not a tile competing with them. Data: likely a settings flag (the scene keeps the previous photo's id), so no schema change; confirm in planning. Scroll: a dark stretch of the essay. Prototype the ambient look in the scene-engine sandbox first
- [x] Slide text position grid: one 3 × 3 grid per screen for Slide (story default and scene overrides), with corner darkening; a title position for the title page; Scroll keeps its desktop column
- [x] Slide auto-play: Typer stories advance on their own (on by default, author can turn off, reader can pause); holds after typed lines, headings and breathers (Short / Medium / Long); 150ms more at line breaks
- [x] Type size review: every size is a named style; line heights are whole pixels on the 4px grid where close; script-beat 15px, ui-heading 20px, label-small only where 11px won't fit; font picker shows each font at 75% of its reading size; no raw sizes left
- [x] New story without a link: **New** opens Write it here (a blank draft, no photos yet, straight to the editor: empty state, Add your first scene, a cover from the title page) or Bring it all in (Photos, Text with a title (a dropped folder's name), Place (more photos can be added there), then the cover intro; mode and pace guessed). Pasted text reads paragraphs, verse or hard-wrapped prose per block. Photos dropped on the desktop editor swap in or become new scenes
- [x] Password reset: "Forgot password?" on Sign in (`?mode=reset`, an email for the link) and on the Riff page's Welcome back (the link goes to Riff's email and comes back to the piece); the link lands on Set a new password (`?mode=new`), then on to where they were going
- [ ] Google sign-in (email + password is enough to start)

## Backlog

- [ ] Button refactor: one shared component for each kind of button instead of one-offs, with better, consistent hover effects. An `IconButton` (square, 4px corners, 44px target, plain or on a photo's translucent chip, optional label under it) for the hand-built icon buttons (the readers' close and arrows, the photo preview's actions, the editor's tools); a `TextLink` (the quiet underlined link: Skip, sign in, terms, the account sheet, the receive page, the song card, which already has the classes as a constant); a `RemoveChip` (the 24px ✕ on photo tiles, four copies: Photo Check's extras, Start from scratch's photos, Place Photos, the editor's photo sheet; only the last has a hover). One tile hover for clickable photos (Photo Check zooms, Your stories changes the border). Add each to the component catalog in DESIGN-SYSTEM.md

- [ ] Paired photos (after the database step, with the editor): a scene can hold 2 photos, split along the screen's long side — side by side on desktop (best for 2 portraits), stacked on phones (best for 2 landscapes). Each keeps its own focal point and drifts on its own; the pair dissolves as one; thin dark seam; text and scrim unchanged. Data: a scene's `mediaId` becomes 1–2 photos. Editor: "Add a second photo" + swap; import can suggest a pair for back-to-back photos
- [ ] Short muted video scenes in both readers, the editor and import (decided: after the MVP)
- [ ] Embed beyond Riff: open the framing to other sites (`next.config.ts`), what a tap does without Riff's full-screen layer, an embed code to copy from the Publish sheet, and oEmbed (WordPress, Ghost, Notion via Iframely)

## Tech Debt

- [ ] Dev server sometimes serves stale Tailwind CSS (new or changed classes missing) until `.next/dev` is cleared and the server restarted. Likely the custom `@tailwindcss/turbopack` loader in `next.config.ts`; try the standard `@tailwindcss/postcss` setup
