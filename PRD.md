# Antenna PRD v2: Mobile-First

> Source of truth is the Claude Doc version of this PRD; this copy is for building. Design system: [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md).

Dec 6, 2026 · @Jarric

## Summary

Antenna turns a finished piece of personal writing into a scored, cinematic reading experience on the phone, shared by a single link. It is for writers and storytellers, and fits anything from a few short, emotional lines that read like a poem to a full personal essay. This PRD replaces the Replit POC and adds three things the POC never had:

1. **Mobile-first.** Readers and writers both work on a phone first. Desktop gets its own full design too, never just a phone-width column.
2. **The soundtrack flow.** Music comes from licensed in-app audio (mood-scored) or from the reader's own Spotify or Apple Music app (song-scored). The POC's hidden YouTube playback is retired.
3. **Essay-to-motion.** A writer pastes a finished essay and gets to a published motion piece in one sitting, guided by a recommended StoryMode.

Two StoryModes, Slide and Scroll, replace the POC's six. Each essay uses one.

## Problem, audience and goals

Personal writing, from essays to poems, is often built around a place, a season or a song, but it reaches readers as flat text in an inbox. Immersive versions have historically taken a newsroom team to make.

**Writer (primary user).** A writer or storyteller: essayists, poets and anyone publishing personal writing on Substack or a similar platform. They use Antenna for special-edition pieces, such as the flagship essay or the one they are proudest of, not every weekly post. The first writers are Jarric and his write club.

**Reader.** Taps a link on their phone from a newsletter, a text or a social post. No account and no app install stand between the link and the first screen.

| Goal | How it's measured | Target |
| --- | --- | --- |
| Fast to make | Time from pasting an essay to a published piece | Under 20 minutes |
| Read to the end | Share of readers who reach the last beat | To set after the pilot |
| Music lands | Share of song-scored readers who start the soundtrack | To set after the pilot |
| Writers come back | Writers who publish a second piece | To set after the pilot |

## Pillar 1: Mobile-first

Antenna ships as a phone-first web app on the existing stack (Next.js, Supabase, Vercel), designed at 390 px wide first. Readers arrive from links, and the soundtrack flow works from a mobile browser, so an app install would only add friction for readers.

**Native app later, when one of these is needed:** push notifications, offline reading, or authoring polish the web can't match (camera roll handling, haptics). Expo with the same Supabase backend is the expected path.

**Reader requirements**

- One-thumb vertical scrolling. Every StoryMode reads top to bottom on a phone.
- A full-screen "tap to begin" moment opens every piece. It unlocks in-app audio and sets the tone.
- Works in iOS Safari, Android Chrome, and the in-app browsers that newsletter and social links open in (Gmail, Substack, Instagram).
- Respects safe areas, dark surroundings and the system's reduced-motion setting.
- Desktop gets its own designed layout for every StoryMode that uses the wide screen: full-bleed photos, larger type, text columns aligned left, right or center. Phone is designed first and desktop second, but both have to look great.

**Writer requirements**

- The whole essay-to-motion flow works on a phone, including adding photos from the camera roll.
- Preview always shows the piece exactly as a phone reader will see it.

## Pillar 2: Music

Every essay is either mood-scored, song-scored or silent. The difference is who owns the audio, which decides what Antenna is allowed to control.

**MVP ships silent and song-scored essays.** A song-scored story has one or more **song pages** in its sequence; a story with none is silent (there's no separate setting). Mood scores and music timing cues come after the MVP.

|  | Mood-scored | Song-scored |
| --- | --- | --- |
| Best for | Essays where music sets mood and pacing | Essays tied to a specific, recognizable song |
| Audio source | Licensed library, author upload, or generated in-app | The reader's own Spotify or Apple Music app |
| Who presses play | Antenna, after "tap to begin" | The reader, in their music app |
| Antenna controls | Start, stop, fades and cues per beat | Nothing about playback |
| Rights | Antenna holds or verifies a license | Reader streams under their own subscription |

**Why song-scored works this way.** Spotify's developer policy prohibits synchronizing sound recordings with visual media, including slideshows. Apple's MusicKit terms bar synchronizing its content with other content, and Amazon Music has the same rule. A scored essay is that kind of pairing, so Antenna never plays, embeds or controls a commercial recording. It only links to one.

### The soundtrack card (song-scored)

- The author pastes a Spotify or Apple Music link. Antenna fills in the title, artist and cover art and finds the matching link on the other service, using public, keyless sources: the Spotify track page's link-preview metadata and Apple's iTunes Search and Lookup API. (Odesli, the link-matching service first planned, shut down its public API.) From an Apple link the Spotify side is a search link, since there's no keyless exact match. Cover art is copied into the `media` bucket.
- A song is a **song page** in the story's sequence, so a story can change songs between parts. The first usually comes right after the title page ("Soundtrack", then Begin); a later one says "Next song" and Continue (Skip song to pass). Each is placed, moved or removed in the script like any page; auto-play waits at it; the end card credits every song. In Scroll, a first song stays a page before the essay and later songs sit inline as a small card with the two links, without stopping the scroll.
- The order is cover → soundtrack page → story. Tapping the cover of a song-scored story opens the soundtrack page over the same photo: art, song, artist, "Put it on" with Spotify and Apple Music buttons styled the same (Spotify first unless the reader last used Apple Music; the choice is remembered on their device), and "Skip soundtrack". After "Put it on" the page shows Begin. Stray taps don't skip the page; ← returns to the cover. Silent stories go straight from cover to story.
- Before the first beat, the reader sees the card: song title, artist, cover art, "Put it on", and "Begin".
- "Put it on" opens the track in the reader's music app through a plain link. No Spotify or Apple developer SDK is used.
- The reader presses play and returns using the iOS "◀" back link or Android back. Antenna shows the full-screen "Begin" moment.
- Song-scored pieces make no sound of their own. Video plays muted and inline, because any page audio would stop the reader's song.
- Fallback: "Skip soundtrack". (No YouTube link: cut for the MVP.)
- Antenna never reads what is playing to time content. In a future native app, the system's "other audio is playing" signal may be used only to nudge a reader who skipped the card.

**Handoff:** cover → soundtrack page → "Put it on" opens Spotify or Apple Music → reader presses play → back to Antenna → "Begin". Fallback: "Skip soundtrack" goes straight to the story.

Every path ends at the same "Begin" moment, with or without the reader's song playing underneath.

### Mood scores

Mood scores ship after the MVP, together with music timing cues.

- Sources, in order of priority: author uploads (with a rights confirmation and a takedown process), a licensed production-music library (partner to choose), and generated ambient audio (for example Tone.js).
- Audio starts on "tap to begin", crossfades between beats and can change at a beat the author marks.
- Readers get a visible mute control on every screen.

## Pillar 3: Essay-to-motion

The writer starts from a finished essay with its photos already in place, not a blank mode picker. Photos are the heart of a motion piece, so import keeps each one exactly where the writer put it. Antenna does the structuring and suggests a StoryMode; the writer adjusts and publishes, all on a phone, in under 20 minutes.

1. **Bring the essay, photos included.** Paste the link to a published post (Substack first), upload a Word or Google Docs file, or paste rich text. Antenna keeps every photo exactly where it sits in the essay, with its caption, and copies it into Antenna's own storage so the piece never depends on the original host. Pasting plain text is the fallback, with photos added by hand. A writer can also **start blank** (Write it here): a draft with no photos yet, straight to the editor, where each line typed is a beat and each photo added starts a scene (the first is the cover); or **bring it all in**: photos and pasted text, matched up in a few steps. Writing from scratch stays plain (beats and photos, no rich formatting), so Antenna never becomes a full writing app.
2. **Import with as few decisions as possible.** Once the piece is read, an intro shows its cover full screen: **Start editing** when all's ready, else **Review import** or **Straight to editor**. Antenna guesses the rest (text pairing, Slide or Scroll, Typer or Beat, the cover) with scores tuned in one place (`GUESS`), and editing scene by scene comes after, in the editor. Review is only what's worth a look:
   - **Photo Check:** documents save compressed copies of photos, so small ones are flagged and the writer can batch-upload the originals from their photo library; each is matched to its photo by its look (a fingerprint that survives resizing) and swapped in. Replace and remove one by hand. Skipped when every photo is already full size.
   - **Text Match:** which words go with which photo (text before or after each photo), seen as the scenes it makes; only when the pairing isn't clear.
   - The mode is never asked: it's guessed (step 4 below) and changed in the editor's story settings.
3. **Build the storyboard.** Antenna turns the essay into a storyboard of scenes and beats (see Editor): one paragraph per beat, headings as heading beats. In the editor the writer merges or splits beats, moves scene breaks, reorders scenes, swaps or adds photos and short video from the camera roll.
4. **Get a recommended StoryMode.** Antenna reads length, tone and image count, then recommends Slide or Scroll with a starting pace or layout and a one-line reason, such as "Short, lyrical, lots of photos: Slide at typer pace." If the essay has too few photos to carry the visuals, Antenna says so before going further. It previews the piece in that mode using the writer's own words and photos. The other modes are one tap away, and the recommendation never locks.
5. **Score it.** Add song pages where the music should start or change (Pillar 2); none means silent. Mood scores come after the MVP.
6. **Preview as a reader.** The editor is the reader with a quiet edit layer. Tapping a beat edits it in place. Preview switches between phone and desktop.
7. **Publish and share.** A public link with a share preview (title, cover image, author), plus a short snippet to paste into a newsletter: "Read this one in Antenna."

The recommendation starts rule-based on length, tone and image count. AI-suggested beat breaks and placements are an option to test, not an MVP dependency.

## StoryModes

Antenna launches with two StoryModes, both built for the phone first and given their own desktop design. The POC's six modes are retired, and anything worth keeping returns as a setting inside one of these two.

**When a piece fits Antenna.** It has enough photos to carry the visuals, and the author feels that visuals and music make the story better. Not every essay should be a motion piece.

| StoryMode | Feels like | How it reads | Author settings | Phone | Desktop |
| --- | --- | --- | --- | --- | --- |
| Slide | A poem: short, punchy, emotional lines | The reader moves through the piece one line or passage at a time, with text over images, often at typer pace | Pace: typer (slow, animated) or fade | Full-screen image per beat, text over it | Full-bleed image per beat, text over it |
| Scroll | An essay: longer paragraphs that unfold continuously | Text scrolls over images that dissolve into the next scene as the reader moves down | Image position per scene; column alignment on desktop | Image full screen, cropped by its focal point | Text scrolls in columns aligned left, right or center over the images |

The recommendation leans on this: many short lines point to Slide, long paragraphs point to Scroll.

**Example: Baseball Love Letter.** A Slide at typer pace, song-scored to the Moneyball track, over a large set of photos of Jarric playing baseball with his dad and now with his son.

## Editor: scenes and beats

One editor serves both StoryModes. The writer edits a storyboard, and the StoryMode only changes how that storyboard is rendered, so switching modes never loses work.

**The model**

- A **story** has one StoryMode, a title page, and an ordered sequence of pages: **scenes**, **sections** and **songs**. The title page is always first. A section opens a part with its own title page (an optional small label like "PART 2" and a title, over its photo, placed like the title page). A song asks the reader to put a song on. In the editor's script they read in this order, and the "+" under any item adds a Scene, Section or Song.
- A **scene** is one photo or short video, with an ordered list of beats.
- A **beat** is a chunk of text shown over its scene's image.

|  | Slide | Scroll |
| --- | --- | --- |
| Scene | Image holds while its beats advance | Image pins while its beats scroll past |
| Beat | One slide of text, at the story's pace | One block of scrolling text |
| Scene settings | Pace override (auto-play or not); breather length when auto-playing; text position override (a cell per screen) | Desktop column override |
| Story settings | Pace; auto-play on or off (either pace, on by default); text position: one cell of a 3 × 3 grid per screen (phone and desktop) | Desktop column: left, center or right |
| Title page (both modes) | Title position: phone band top, center or bottom (left, centered, left aligned); desktop column left, center or right (left, centered, left aligned). Centered by default | Same |

**Storyboard requirements**

- A vertical stack of scene cards, each showing the image thumbnail with its beats listed underneath.
- Drag a beat between scenes, split a beat at the cursor, merge two beats, and drag scenes to reorder.
- Mark any beat as a section heading (both modes): a chapter title in Scroll, a chapter card in Slide.
- Tap an image to swap it from the camera roll; add or delete scenes.
- Tapping a scene opens a settings sheet that shows only the current mode's controls.
- Play previews from the selected scene (from the beginning when none is selected).
- Phone: toggle between storyboard and preview. Desktop: storyboard and preview side by side, with a phone/desktop toggle on the preview.
- Every change autosaves. Drafts are private until published; changes to a published story go live as they save.

A new StoryMode must fit this model with a new renderer and a few settings. If it needs its own editor, it doesn't fit.

## Scene motion and text overlays

An Antenna piece should feel like a film unfolding, not slides changing. Both StoryModes share one scene engine built on four rules:

1. **Something is always on screen.** No hard cuts and no flashes to black.
2. **Images and text run on separate clocks.** Text changes many times while its image holds. Image changes are slower and overlap their neighbors.
3. **Images are always alive.** Every image drifts slowly, so a still photo never reads as a frozen slide.
4. **Text never sits on a raw photo.** Every text overlay has a scrim, and the scrim holds steady through transitions.

### Slide: an evolving story

**Within a scene**, the image stays and keeps drifting while beats change over it:

- The outgoing beat fades out. The incoming beat fades in with a slight upward rise, or types in at typer pace.
- The image's drift (slow scale and pan toward its focal point) runs continuously across all of the scene's beats and never restarts between them.
- A heading beat is a chapter card: the heading on its own, set in the display face, arriving whole rather than typed. A scene with no beats is a breather: the photo holds on its own until the reader taps on (or, auto-playing, for its breather length). It isn't a separate thing to make: the "+" under a scene inserts an empty one, and it stays a breather until beats are written into it. New scene in the toolbar starts a scene at the beat being edited: it and the beats below move in (Split first to break mid-beat).

**Between scenes**, a scene change is a dissolve:

1. The last beat's text fades out.
2. The new image dissolves in over the old one. The old image keeps drifting during the dissolve instead of freezing.
3. The new scene's first beat starts fading in when the dissolve is about 60% complete.
4. The new image begins its own drift.

**One transition:** every scene change is a dissolve. Chapter breaks are headings (a chapter card in Slide, a chapter title in Scroll), and time jumps read through the words. (A slow dissolve was tried in the scene engine sandbox and cut: it didn't read as different enough. A dip to black was built and then removed: headings mark chapters better, and it broke "something is always on screen".)

**Input:**

- Tap or swipe advances one beat; back returns one beat.
- A tap during a transition completes that transition instead of queueing another.
- At typer pace, the first tap finishes the typing and the next tap advances.
- The next two scenes' images preload and decode before they're needed. A dissolve never starts on an image that isn't ready.

### Scroll: scroll-linked scenes

- Each scene's image pins in place while its beats scroll over it.
- Scene transitions are tied to scroll position, not a timer. The next image dissolves in across a transition zone (35% of the viewport) as the reader scrolls, and the dissolve reverses when they scroll back up.
- Within a scene, the image drifts slightly with scroll progress.
- Beats fade in as they enter the readable band and fade out as they leave it, so text only appears where the scrim is strongest.
- Native scroll speed and momentum are never hijacked.
- **Wide photos on phones:** full screen with the writer's focal-point crop, like every scene. (A "fit" treatment, a scroll-linked pan and a half-screen photo band were tried and dropped. Paired photos are the planned answer for photos that need more room.)
- **Desktop columns:** the image is full-bleed behind the text, and the scrim's gradient sits on the column's side: left, right or center.

### Text over images

- **Two layers.** A base dim over the whole image, plus a gradient concentrated behind the text that is darkest where the text sits and fades toward the open part of the image.
- **Placement follows the text.** In Slide, text position is one cell of a 3 × 3 grid per screen shape. On a phone, up/down places a full-width band (top, center or bottom; never a half-width column) and left/right aligns its lines. On desktop, up/down places a column (top, center or bottom) and left/right picks its side, with lines aligned to match; the center cell is dead center. The story sets a default and a scene can override it (for a photo whose subject is where the text would sit). In Scroll only the desktop column (left, center or right) is a choice and lines are always left-aligned; on a phone the essay always reads full width in the lower band, over the bottom darkening. The title page has its own title position with fewer places, in both modes: a phone band (top and bottom left-aligned, center centered) and a desktop column, vertically centered, its lines centered in the middle column and left-aligned on either side. It starts centered on both screens. Bottom and top text get a gradient from that edge, center text a soft radial vignette, column text a side gradient, and a desktop corner a soft fade out from that corner.
- **Adaptive strength.** At import, Antenna measures each image's brightness and busyness in the text area and sets the scrim so body text meets a 4.5:1 contrast ratio. Authors set a scene's darkness on a 0–100 slider that starts at the automatic value (78 until brightness is measured), with a tick marking it; they can go darker or lighter, but once the image is measured, never below that floor.
- **Steady through transitions.** When two scenes' scrims differ, the scrim interpolates between them. It never drops to zero mid-dissolve, so the text area never flashes bright.
- **Type treatment.** Warm off-white text rather than pure white, with a soft shadow for edge definition. No outlined text.
- **Focal point.** Each image stores a focal point (author-adjustable, center by default). It drives cropping across phone portrait and desktop landscape, and the direction of the drift.

### Motion tokens

These are starting values to tune by eye on real photos, then lock in the design system.

| Token | Starting value |
| --- | --- |
| Scene dissolve | 1,400 ms, ease-in-out |
| Beat text out | 350 ms, ease-in |
| Beat text in | 500 ms, ease-out, 8 px rise |
| First beat after a scene change | Starts at 60% of the dissolve |
| Slide drift | Scale 1.00 to 1.08 across the whole scene, linear, never faster than over 20 s (tuned) |
| Scroll drift | Scale 1.00 to 1.05 across the scene's scroll distance |
| Scroll transition zone | 35% of the viewport height (tuned from 60%) |
| Typer speed | 30 characters per second; 250 ms pause at commas, 600 ms at sentence ends, 150 ms more at a line break (750 ms after a sentence) |
| Auto-play hold | Once a beat is fully on screen: a typed line 1.6 s + 30 ms a word (up to 3.2 s); a heading 3 s; a beat revisited by going back reading time at 250 wpm + 1.6 s (up to 8 s); a breather Short 2.5 s, Medium 4.5 s or Long 8 s after its photo dissolves in |
| Scrim base dim | 30% black |
| Scrim text gradient | Up to 75% black behind the text |

### Quality bar

- Only opacity and transforms animate, at 60 fps on a mid-range phone.
- Images are served at the size of the screen they're shown on.
- Video scenes (after the MVP) play muted and inline, and dissolve the same way as photos.
- With the system's reduced-motion setting on, drift and parallax stop and dissolves shorten. Text and scrims stay the same.

## Visual design

The editor ships dark-only, in the Broadcast direction from the [storyboard editor designs](https://claude.ai/artifact/ELpU6Rr3DJ23ZsEo3LXB8x). The most-used screen, edit in the reader, is a full-bleed photo with darkened text over it, so a dark editor matches what the writer is making and keeps Edit and Preview from switching between paper and cinema.

Build against the [Antenna Design System](https://claude.ai/artifact/GACgHrEy4dffQE3YP55MM6): its tokens, type styles, motion values and component guidelines are the source of truth for every screen.

**Theme**

- Dark only for the MVP. All colors are defined as named design tokens so a light theme can follow the system setting later without a redesign.
- Near-black base, sharp 3–4px corners, and a thin strip of TV color bars along the top edge.
- Off-white buttons with dark text.
- TV cyan marks what is selected or being edited. TV yellow marks what needs attention. Red is reserved for live (published) stories, shown as a red record dot with the label "Live".

**Type**

| Role | Font | Where |
| --- | --- | --- |
| Logo and titles | Gloock | The Antenna wordmark, story titles, display headings |
| Beats | The author's choice; default Newsreader | Beat text in the reader, Preview and the published piece |
| Editor UI | Space Grotesk | Buttons, settings, sheets |
| Script view | IBM Plex Sans | Beat text in the script view and the desktop script panel |
| Labels | IBM Plex Mono | Scene and beat labels, counts, status |

**Story font picker**

- The author picks the beat font in story settings, next to StoryMode and pace. Titles stay in Gloock.
- Ten fonts in three groups (serif, sans, handwritten), Newsreader first and the default, each tested over busy photos, with the text-darkening scrim and at typer speed.
- The font applies only where the story is shown. The script view always uses IBM Plex Sans, so structure work focuses on the words, not their styling.

| Font | Style | Best for |
| --- | --- | --- |
| Newsreader (default) | Book serif | Essays and most pieces |
| Lora | Warm, rounded serif | Nostalgic, personal stories |
| Playfair Display | High-contrast display serif | Elegant, editorial pieces |
| Cormorant Garamond | Elegant old-style serif | Poems and quiet, lyrical pieces |
| Courier Prime | Typewriter | Typer pace; letters, journals, raw drafts |
| IBM Plex Sans | Clean humanist sans | Any piece; the most legible over busy photos |
| Josefin Sans | Geometric, vintage sans | Travel, places, a touch of the 1920s |
| Helvetica | Neutral grotesque | Plain, modern pieces |
| Playpen Sans | Handwritten, friendly | Notes, family stories, lighter pieces |
| Klee One | Handwritten with a pen | Letters, journals, diaries |

## Scope

**MVP**

- Reader with "tap to begin", public share links and share previews, designed for both phone and desktop
- A "New story" sheet with four starts: paste a published Substack link, upload a Word or Google Docs file, paste text, or start blank. Imports keep photos in place
- Storyboard editor (scenes and beats) on phone and desktop, with recommended mode, fit check, preview and publish
- Two StoryModes: Slide and Scroll
- Silent and song-scored essays, with the soundtrack card, Spotify and Apple Music links, and fallbacks
- Writer accounts with Supabase Auth; readers need no account
- Dark-only editor and reader, with the story font picker

**Later**

- Mood scores: author uploads first, then a licensed production-music library and generated audio
- Music timing cues: beats or scenes timed to the song or score
- More StoryModes, only ones that work well on a phone
- Import from other platforms (Medium, Ghost, personal blogs)
- A native app (Expo) for writers, then readers
- Export from Riff into Antenna

**Non-goals**

- Hosting, streaming, embedding or remote-controlling commercial recordings
- Spotify or Apple Music developer SDK integrations
- Comments, feeds or a social layer inside Antenna
- Paid plans and monetization

## Build plan for Claude Code

The MVP builds in the existing repo `jarric22/storymotion`: Next.js 16 (App Router), Tailwind v4, Prisma 6, Supabase Auth and Storage (`media` bucket), deployed on Vercel. Follow the repo's workflow (`/letsstory` → `/new-feature` → `/test` → `/finish-feature`) and its migration rules: edit the schema, run `npm run db:diff`, save the SQL migration, and never run `prisma migrate dev`, `migrate reset` or `db push`.

**Data model (starting point)**

| Table | Key fields |
| --- | --- |
| stories | id, author\_id, title, byline, slug, status (draft, published), mode (slide, scroll), pace (typer, fade), scoring (silent, song), soundtrack\_spotify\_url, soundtrack\_apple\_url, soundtrack\_title, soundtrack\_artist, soundtrack\_artwork\_url, story\_font, cover\_media\_id, source\_url, published\_at |
| scenes | id, story\_id, position, media\_id, settings (JSON: darkness, text position override, Slide pace override) |
| beats | id, scene\_id, position, text, settings (JSON: hold) |
| media | id, story\_id, storage\_path, kind (image, video), width, height, caption, alt, focal\_x, focal\_y, luminance (measured at import), source\_url |

Reconcile this with the existing `essays` table (rename or migrate) rather than keeping both.

Settings are not a column each. Columns hold what is queried or filtered (owner, status, slug, mode, position); everything that only the reader uses (pace, darkness, text position, hold) lives in a typed JSON `settings` field per story, scene and beat, defined by the same TypeScript types the reader uses. New settings then need no migration.

**Import pipeline**

- One parser turns the document's ordered blocks (paragraphs, headings, photos) into scenes and beats.
  - Writers don't all put photos first. In the Baseball Love Letter draft most photos sit *after* the lines they illustrate. Text Match asks once, showing the scenes each way: words before each photo (the default) or after it; the writer can always move a scene break in the editor.
  - Front matter: short opening lines before the first real paragraph (a title, a date, "Chapter 1") aren't the story's first beat. Dates and markers become heading beats; an unstyled first line becomes the title only when it matches the file's name or sits by a date or marker, so a poem's first line is never lost.
  - Every source shares one import engine and one HTML reader. A manual import (a photo dump plus pasted text) is set aside: link import covers most writers, and Start blank (below) is the simpler way for phone-first writers.
- Every importer produces blocks for that parser (mammoth's HTML for Word, read on the device):
  - Substack link: fetch the public post server-side and take the post body.
  - Word file: convert .docx to HTML (for example with mammoth).
  - Google Docs: a link to a doc shared as anyone with the link, read from its mobile view, each photo fetched at the size Google keeps (a .docx download's photos are compressed, so Word upload is the fallback). Private docs need Google sign-in later.
  - Rich paste: read the clipboard's HTML, falling back to plain text.
- Each image is downloaded into the `media` bucket with its caption and dimensions. Nothing hotlinks the original host.
- Pasted or linked HTML is never stored: only the words (as plain-text beats) and the photos (as files, through the same resize and upload as the camera roll). Images embedded as data (base64) are decoded on the device; remote ones are fetched by the server from an allowlist of hosts, with size, type and time limits.

**Build order**

Build the product first and launch once, at the end: the readers, then the database and the editor, then bringing a story in, and finally publishing with a pilot of outside writers. Each step is usable on its own with Baseball Love Letter. Along the way, share pieces informally with the write club on preview links for early feedback. Every reader step includes a check on a real phone (iOS Safari and Android Chrome), not just a desktop window.

1. ✅ Story types in TypeScript, and Baseball Love Letter hand-written as a seed file that follows them (no database yet)
2. ✅ Design tokens and fonts from the design system in the Tailwind theme
3. ✅ Shared scene engine: preloading, dissolves, drift, scrims, focal-point cropping, motion tokens
4. ✅ Slide reader: typer and fade, cover with "tap to begin", Instagram-Stories taps, progress bars, end card, phone and desktop
5. ✅ Song scoring: soundtrack page between the cover and the story, link resolution, Skip soundtrack. Tested on desktop; real-phone checks happen in step 10
6. ✅ Scroll reader: scroll-linked dissolves that reverse on the way up, pinned full-screen photos, scroll-linked drift, beats that fade within a readable band, section headings, desktop columns. Photo captions are stored with each photo but not shown in the reader. Built on "Someday, Somewhere in Baja"
7. ✅ Database tables and migrations, built from the types as refined by the readers, tied to Supabase Auth: every story has an owner, row-level security lets writers edit only their own stories, and live stories are readable by anyone. Writers sign in with email and password; Google sign-in comes later. Reconcile with the existing `essays` table. Move Baseball Love Letter from the seed file into the database, so story text no longer lives in the public repo. Done: story links are `antenna.page/<username>/<slug>` (username picked at sign-up, slugs unique per writer); drafts open only for their owner; both stories are in the dev database, and copying them to prod comes with step 10
8. Editor, in three parts:
   - 8a. Phone script view and story settings: reorder, split and merge beats, move scene breaks, swap photos, focal point, beat font picker, autosave
   - 8b. ✅ Edit in the reader: Story view and Script view buttons switch between the two. Story is the real stage, page by page, with beats edited in place in the story's font (Slide beat by beat, Scroll scene by scene); title, section and song pages open their sheets. Preview plays the real reader from the page on screen; the header's Play previews from the selected page
   - 8c. ✅ Desktop three-panel layout (1024px and up): the Script, Story view in a phone or desktop device frame drawn at real size, and the selected page's settings inline (can be hidden). Selection follows both ways
9. New story sheet: (✅ Start from scratch: Title, Photos (at least one), Text (typed or pasted, one paragraph per beat, may be skipped: each photo a scene), Place (drag photos between the beats; leftovers wait in the editor) and Mode, in the import's steps, in place of paste text and start blank) (✅ part 2, first half: a link to a Google Doc shared as anyone with the link, or a Substack post, through the same steps; photos fetched at full size) Word upload first (✅ part 1: the .docx read on the device, then Begin Import, Photo Check (originals matched and swapped in), Text Match (words before or after each photo) and Choose Mode on the real stage; one paragraph per beat; photos uploaded once at full quality; a draft opened in the editor) (Baseball Love Letter's source is a .docx), then paste text and start blank, then Google Docs and Substack link import. Photos may sit before or after their text (see Import pipeline). Measure each photo's luminance and focal-area brightness at import so text meets the 4.5:1 floor. Mode recommendation and fit check
9.5. ✅ Your stories (`/stories`, the dashboard): the writer's home screen, designed. Story cards (cover, title, mode, Draft or Live, last edited), New story with link import first, edit, preview, copy link once published, delete; a first-visit empty state; phone and desktop. It gives step 10's Live status and share links a home
10. Publish and pilot (✅ 10f, the landing page and sign in, from the Broadcast mock-up with a Live example story; ✅ 10a, Publish: going Live and back, the link following the title until it locks at the first publish, the public reader on production, share previews, Copy link, Live and the tabs on Your stories; the newsletter snippet becomes a live embed and motion card, 10e):
   - First, test the soundtrack handoff on real phones: iPhone Safari, then the Gmail, Substack and Instagram in-app browsers ("Put it on" → music app → back → Begin, song still playing). If the in-app browsers break it, adjust Pillar 2 (for example an "open in Safari" hint)
   - Slug rules (follow the title until first publish, then lock; old links redirect after a rename), Live status, the public reader route on production, share previews (Open Graph image), newsletter snippet
   - Privacy-light reading events: started, reached the last beat, tapped "Put it on". They answer the "Read to the end" and "Music lands" goals
   - Custom domain, and custom SMTP for sign-in emails
   - Then the pilot (see Validation): invite the first outside writers

**Video:** decided: photos only for the MVP. Short muted video scenes come after launch.

**MVP is done when**

- [ ] Baseball Love Letter is imported with every photo in place and published as a Slide at typer pace with its soundtrack card
- [ ] A second essay is published as a Scroll and looks right on phone and desktop
- [ ] Scene changes in both modes have no hard cuts, no frozen images and no bright flashes behind text
- [ ] Every text overlay in both pieces meets the 4.5:1 contrast floor
- [ ] A song-scored piece opened from a newsletter link on an iPhone keeps the song playing for the whole read
- [ ] A writer gets from a pasted link to a published piece in under 20 minutes on a phone

## Validation, risks and open questions

**Pilot.** Once publishing works (build step 10), invite three Substack essayists to make one motion piece each from an essay they have already published, helped by us as needed. It's free. The signals are whether they share it, whether their readers finish it, and whether any of them ask for a second piece. Before then, the write club sees pieces informally on preview links as each step lands. (Earlier drafts ran the pilot before the editor; the plan now builds the product first and launches once.)

| Risk | Mitigation |
| --- | --- |
| Authoring takes too long for solo writers | Pilot measures real build time; beats and mode recommendation do the structuring |
| Writers use it rarely (special editions only) | Accept it as the use case; design for a great first piece, not daily habit |
| Readers skip the soundtrack card | Make the handoff feel like a ritual; measure the start rate; test the copy |
| In-app browsers break the music handoff | Test Gmail, Substack and Instagram in-app browsers before launch |
| Music rights for uploaded audio | Rights confirmation at upload and a takedown process |

**Open questions**

- [ ] Confirm phone-first web for the MVP, with native later
- [x] What do Slide and Scroll look like on desktop? Slide: full-bleed, text in the story's column, click either side or use the arrow keys. Scroll: full-bleed pinned photos, the essay scrolling in the story's left, centre or right column, with the darkening on that side.
- [x] How does a reader move through a Slide? Tap, Instagram-Stories style: right side forward (finishing typing first), left side back. No swipe for the MVP. A Slide story auto-plays by default, at either pace: each beat holds once it is fully shown (typed out, or faded in and given time to read), then the next follows. The author can turn auto-play off (then the reader taps); when it is on, the reader can pause and resume it for the visit, and taps still work to go faster. A faded-in line holds for its reading time (200 wpm + 1.6 s, up to 30 s); each scene keeps its own pace.
- [ ] How many photos are "enough" for the fit check?
- [ ] How should import handle paywalled posts, galleries and embedded video?
- [ ] Which production-music library to partner with, and on what terms?
- [ ] Verify the terms for reading Spotify's public track-page metadata and Apple's iTunes Search API at scale (both used keyless for song lookup)
- [ ] How do Spotify and Apple Music links behave when opened from in-app browsers?
- [ ] What is Antenna's relationship to Riff and Riff in Motion?
- [ ] Which three essayists to approach for the pilot?
- [ ] Test the six alternate beat fonts over real photos at typer speed
