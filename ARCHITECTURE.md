# Antenna — Architecture & Project Reference

Keep this file current. `/letsstory` reads it at the start of every session, and `/promote` checks it on every release.

## What is Antenna?

An app that turns finished personal writing — from a few lines that read like a poem to a full essay — into a scored, cinematic story readers move through on their phone. Why it exists, scope and open questions: [`PRD.md`](PRD.md). How it looks and behaves (StoryModes, motion, every screen): [`DESIGN-SYSTEM.md`](DESIGN-SYSTEM.md). What's next: [`TODO.md`](TODO.md).

## Current State (December 25, 2026)

### What's Working
- Live at antenna.page: landing page, sign up / sign in / sign out (Supabase Auth), password reset (Sign in and the Riff page)
- Your stories (`/stories`): bring a story in from a link (Google Docs, Substack, the writer's own Riff piece) or a Word file; or **New**: Write it here (a blank draft, no photos yet, straight to the editor) or Bring it all in (photos and folders, pasted text with a title, Place, then the intro)
- The import: an intro on the story's cover (Start editing when all's ready, else Review import or Straight to editor), then Photo Check, and Text Match only when the pairing is unsure. Mode, pace, pairing and cover are scored guesses (`GUESS`, `src/lib/import/guess.ts`), never asked; italics and bold in the source are kept
- The editor (phone and desktop): script, Story view, page settings, photos, songs, sections, ten beat fonts (Newsreader first), bold and italic (the beat tools and Cmd/Ctrl+B, I; markers faint in the script), Preview (Slide and Scroll in a phone frame on desktop)
- Slide and Scroll readers; Slide auto-play at either pace with a timed progress bar
- Publishing: Live links, share previews as a still of the cover player, Copy link (the newsletter snippet is still to come: TODO step 10)
- Riff × Antenna: the receive page, Riff links in the link bar, the embed and cover player inside Riff pieces, the signed link back to Riff
- Readers (`/stories/readers`): where the writer writes (a Substack or any site), then views, how many finished, shares, views from shares, clicks, click rate and where readers came from, overall and per story, last 30 days or all time. A story ends with its original post (`Story.sourceUrl`: kept by a Substack import, or added in the Publish sheet), else with where the writer writes
- Share as video (`/edit/<storyId>/video`): a Live story as a 1080 × 1920 MP4, Original (as the reader plays it) or laid out for Instagram Stories or Reels, made on the writer's device (canvas + WebCodecs via Mediabunny), never stored; shared through the phone's share sheet (Instagram, Save Video) or downloaded. Not yet tried on an iPhone (it needs production)
- The logo: the bold TV mark, all white in the app; the same drawing, its dot cyan, on the app icons and favicon

### Known Gaps / In Progress
- Auth emails use Supabase's built-in sender (a few an hour; reset links open only in the browser that asked). Custom SMTP would lift both (the reset template is ready in `/auth/callback`)
- More link sources (Medium, WordPress, Ghost, a general fallback) and the embed beyond Riff: not yet
- The dev server sometimes serves stale Tailwind CSS (new classes or keyframes missing) until `.next/dev` is cleared and it restarts

## Tech Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16 (App Router, React 19, TypeScript strict) |
| Styling | Tailwind CSS v4 |
| Database | Supabase Postgres, accessed via Prisma 6 |
| Auth | Supabase Auth via `@supabase/ssr` (cookie sessions) |
| Storage | Supabase Storage (`media` bucket) |
| Hosting | Vercel (`sfo1`) |

## Environments

| | Git branch | Vercel | Supabase project |
|---|---|---|---|
| Local | any | `vercel env pull` (Development) | `storymotion-dev` |
| Preview | any non-`main` branch (incl. `develop`) | Preview deployment | `storymotion-dev` |
| Production | `main` | Production deployment | `storymotion-prod` |

Env vars are injected by the Vercel ↔ Supabase integration (see `.env.example`). The Riff integration adds `RIFF_ANTENNA_SECRET`, `RIFF_URL` and `RIFF_PHOTOS_URL` per environment (see `.env.example` and `src/integrations/riff/config.ts`).

**Integrations.** Everything only about Riff lives in `src/integrations/riff/` (its `index.ts` maps it: what each file does, every place Antenna uses it, marked `integration: riff`, and how to remove it). Share as video lives the same way in `src/integrations/reel/` (marked `integration: reel`; removing it is that folder, its page `src/app/edit/[storyId]/video/`, the `mediabunny` package and the two marked links).

Production has one home, **antenna.page** (`siteUrl()`): `src/proxy.ts` sends page loads (GET, HEAD) on Vercel's `*.vercel.app` addresses for production there with a 308, same path and query; other requests (a save from an old tab) go through. `www.antenna.page` → `antenna.page` is a Vercel domain redirect. Page views go to Vercel Web Analytics (`<Analytics />` in the root layout; Hobby plan, no cookies).

## File Map

### Pages
| Route | File | Notes |
|-------|------|-------|
| `/login` | `src/app/login/page.tsx` | Sign in, split with the example story's cover; `?mode=signup` for sign up (email, username, password); `?mode=reset` Reset your password (an email for a link); `?mode=new` Set a new password (only within 15 minutes of a reset link) |
| `/@[username]/[slug]` | `src/app/[username]/[slug]/page.tsx` | A story in its StoryMode's reader (Slide or Scroll). Published stories open for anyone; drafts only for their signed-in owner. 404 on Vercel production (`VERCEL_ENV`) until publishing (build step 10) |
| `/embed/[username]/[slug]` | `src/app/embed/[username]/[slug]/page.tsx` | A Live story's embed (Riff × Antenna edition): the story's reader as is, for Riff to show full screen over a piece. Live only (drafts 404, even for their owner); not indexed. With `?close=1` (Riff's full-screen layer) it shows a close button and tells the page around it "ready" and "close" (`EmbedReader`, `postMessage` to allowed framers only). Only Riff may frame it: `frame-ancestors` in `next.config.ts` from `src/lib/embed.ts` (production: letsriff.app; previews and dev: staging.letsriff.app, localhost) |
| `/embed/[username]/[slug]/cover` | `src/app/embed/[username]/[slug]/cover/page.tsx` | The embed's cover player (`MovingCover`): the story's cover photo breathing, a play button, its title, "Read with" and the Antenna mark, and the song's cover art; one photo and none of the reader. What Riff shows at rest in a piece, under the piece's own title and byline; Riff's own tap opens the full embed full screen, from the start. Same Live-only rule (`live-story.ts`) and framing as the embed |
| `/import/riff` | `src/app/import/riff/page.tsx` and `start/route.ts`, shells for `src/integrations/riff/receive/` | The receive page for Riff's "Make an Antenna edition" (Riff × Antenna, step 3). Riff's ticket goes through `/import/riff/start` once (`src/integrations/riff/server.ts`: HMAC with `RIFF_ANTENNA_SECRET`) and becomes the writer's place, a signed httpOnly cookie for an hour. The page fetches the piece from Riff's export (`RIFF_URL`) and shows its photo and title, three lines on what happens, and one button: Make it (signed in as the piece's author: the import from the piece, `NewStory` with `riff`, straight to Text Match), Switch account, Sign in to continue, or Create my account (created confirmed: Riff's email is trusted). The draft keeps the piece's link in `sourceUrl`; once Live, the Publish sheet offers Add to your Riff piece |
| `/dev/scene-engine` | `src/app/dev/scene-engine/page.tsx` | Dev only (404 in production). Tune the scene engine on Baseball Love Letter (signed in as its owner) |
| `/` | `src/app/page.tsx` | The landing page: the hero beside a phone playing `PHONE_STORY` (else the example story, `FEATURED_STORY`, while Live), the footer |
| `/substack` | `src/app/substack/page.tsx` | The landing page for Substack writers: a post becomes a story, every story ends with a way back to it, Readers shows what comes back. `src/proxy.ts` sends `/Substack` here |
| `/manifest.webmanifest` | `src/app/manifest.ts` | The web app manifest (home-screen name and icons); with `icon.svg`, `favicon.ico`, `apple-icon.png` and `opengraph-image.png` in `src/app/` (the site icons and share image) |
| `/terms` (and `/privacy`) | `src/app/terms/page.tsx`, `src/app/privacy/page.tsx` | Terms & Privacy, one plain-language page (adapted from Riff's); `/privacy` redirects to its privacy half |
| `/robots.txt`, `/sitemap.xml` | `src/app/robots.ts`, `src/app/sitemap.ts` | Search engines may see the landing page and sign in, not `/stories`, `/edit`, `/api`, `/auth` or `/dev`; the sitemap lists the landing page and `/substack` (stories stay `noindex` in the pilot) |
| (any missing page) | `src/app/not-found.tsx`, `error.tsx`, `global-error.tsx` | Not found (404), a page that broke (Try again), and the last-resort error: the not-found and error pages show `NoSignal` (`src/components/ui/NoSignal.tsx`, rolling scanlines) under a tuning wordmark |
| `/stories` | `src/app/stories/page.tsx` | Protected. Your stories: link import on the page, each story as its title page in miniature (opens the editor), ⋯ for Preview, Copy link, Share as video (Live) and Delete; the account chip (Sign out). `loading.tsx` beside it: its skeleton |
| `/stories/readers` | `src/app/stories/readers/page.tsx` | Protected. Readers: the writer's link (`ReaderLinkForm`), then views, how many finished, shares, views from shares, clicks, click rate and where readers came from over the last 30 days (`?range=all`: all time), all stories together then one row each |
| `/stories/growth` | `src/app/stories/growth/page.tsx`, `actions.ts` | Protected, growth team only (`canPitch`: a username on the list, on an account made before they joined, so a username taken over later isn't on the team; 404 otherwise). Growth stories: everyone's pitches on one page, with who each is for, who made it, and when it was sent, viewed and claimed (`?show=to-send`, `sent`, `viewed`, `claimed`). `sendPitchLink()` gives the link and marks the first copy as sent, `setPitchSent()` corrects the day (any team member); `moveToGrowth()` and `moveToYours()` (whoever made it) |
| `/edit/[storyId]/video` | `src/app/edit/[storyId]/video/page.tsx`, a shell for `src/integrations/reel/ReelMaker.tsx` | Protected. Share as video for one of your own Live stories (404 otherwise; a draft gets "Publish it first"). The reel is made in the browser: `layout.tsx` lays the text out out of sight on a 390 × 693 phone screen (iPhone width) with the readers' classes, once for each version's margins (`FORMATS`: Original, Story, Reel) and reads where every character landed; `slide.ts` and `scroll.ts` (directors) say what's on screen at any moment, from the readers' own timing (`MOTION`, `typerSchedule`, `beatHoldMs`, `scrollTimeline`, stepping through `useScrollAutoPlay`'s motion), darkening (`sceneScrim`) and drift; `frame.ts` (`Painter`) draws each frame on a canvas at 1080 × 1920; `encode.ts` encodes H.264 at 30 fps with Mediabunny (`CanvasSource`, `BufferTarget`) into an MP4 in memory; `photos.ts` loads photos from the site's image service a few at a time; `InstagramChrome.tsx` draws Instagram's controls over the Story and Reel previews. Nothing is uploaded or stored |
| `/p/[token]` | `src/app/p/[token]/page.tsx`, `actions.ts` | Public to whoever has the link, while the story is a draft (Live and unclaimed: 404). The pitch page: a writer reads the story made from their piece, makes its video, and claims it (`claimStory()`: moves the story to their account while it is still the founder's, so only once). The claim's day, and the byline and title as they were, are kept for Growth stories. noindex, no-referrer |
| `/edit/[storyId]` | `src/app/edit/[storyId]/(script)/page.tsx` | Protected. The phone script editor for one of your own stories (404 otherwise). `loading.tsx` beside it: its skeleton (the header, the Script's rows and beats, the preview frame) while it opens (in the `(script)` group, so the video page doesn't show it) |

### Route Handlers / Actions
| Path | File | Notes |
|------|------|-------|
| sign in / sign up / reset | `src/app/login/actions.ts` | Server actions: `signIn`, `signUp`, `requestReset` (the same message whether or not there's an account), `setNewPassword` (needs the reset marker; 8 characters, checked here) |
| `GET /auth/callback` | `src/app/auth/callback/route.ts` | The link in Supabase's emails: a `code` (same browser) or a `token_hash` (any device) becomes a session. A reset link sets the 15-minute reset marker and lands on Set a new password; one that ran out goes to Reset your password, keeping `next` |
| `saveStory` · `loadStoryIfChanged` | `src/app/edit/[storyId]/actions.ts` | Server actions: validate the editor's draft (zod), owner only, refuse if saved elsewhere since (conflict), write only changed rows in one transaction; catch up a window that fell behind. They use `getUser()`, not `requireUser()`: a redirect mid-autosave would lose edits, so signed-out returns a typed `signed-out` result and the editor keeps the edits and says so |
| `POST` `PATCH /api/stories/<storyId>/view` | `src/app/api/stories/[storyId]/view/route.ts` | A reader opened a story (`CountView`, on the story page and the embed, not the cover player; the embed only once its frame is on screen): adds a `story_views` row under the visit's own id (`src/lib/story/visit.ts`), with the kind of place they came from (`src/lib/story/source.ts`: the link's `utm_source`, else the referring site, else the app). `PATCH` marks that row finished when the ending comes on screen (`TheEnd`), sent once the view itself is in. Public. Live stories only; not the writer's own visits, crawlers or other sites |
| `POST /api/stories/<storyId>/share` | `src/app/api/stories/[storyId]/share/route.ts` | A reader shared a story from its ending (`ShareButton`): adds a `story_shares` row. Public, counted like a view. The link they pass on is marked `?from=share` (`src/lib/story/share.ts`); the view and `/go` routes read the mark from the page's address (`isFromShare`) |
| `POST /api/pitches/<token>/view` | `src/app/api/pitches/[token]/view/route.ts` | Someone opened a pitch link, or (`{ read: true }`) the story on it (`PitchPage`): keeps the first time of each on `story_pitches`, only while it's an unclaimed draft. Public, counted like a view; never the growth team, and nothing about who it was |
| `GET /go/<storyId>` | `src/app/go/[storyId]/route.ts` | The end card's link: sends the reader to the story's original post, else where the writer writes (never an address from the request) and, after responding, adds a `link_clicks` row. Public. Followed from another site it opens the story instead. Counts Live stories only; not the writer's own clicks, crawlers or prefetches |
| `saveReaderLink` | `src/app/stories/actions.ts` | Server action: checks the address (`readLinkAddress`) and its page, saves or removes it with a publication's name and logo (`src/lib/substack-page.ts`), and refreshes every story link the writer has |
| `POST /auth/signout` | `src/app/auth/signout/route.ts` | Signs out, redirects home |

### Lib
| File | Purpose |
|------|---------|
| `src/lib/limits.ts` | Beta limits for the free Supabase and Vercel plans: 50 photos a story (scenes, title page and spares; a sharper original swapped in on the editor still comes in, up to 100), 50 photos a drop or pick (300 read from a drop matched against the story: originals on the editor, Photo Check), 20 stories a writer, claimed ones too (none for the growth team, only 100 unclaimed pitches each). Enforced on the server (`addPhoto`: `full`; `createDraftStory`, `claimStory` and `moveToGrowth`: `limit`, with `storiesFull()` and `pitchesFull()` in `src/lib/limits-server.ts`) and said before a writer runs into them (Your stories, the photo sheet, Bring it all in, the import's check before uploading) |
| `src/lib/growth.ts` | Growth stories' list (`listGrowthStories()`): every pitch, how far it's got, and which are for the same writer |
| `src/lib/pitch.ts` | Pitch links: the growth team (`PITCHERS`, by username: add a teammate here), the token (128 random bits, in `story_pitches`), and the story behind one (`getPitch()`) |
| `src/lib/auth.ts` | `getSignedIn()`: who's asking, from the session token checked on our server against Supabase's published keys (`getClaims`, no call to Supabase); `getUser()`: the account as Supabase has it now, only where the account itself matters (Riff's confirmed email, deleting the account, sign-in flows); `requireUser()` (pages) and `requireAuth()` (API routes) use `getSignedIn()`. Both are React-`cache`d per request |
| `src/lib/passwordReset.ts` | `sendResetLink()` (Supabase's `resetPasswordForEmail`, landing on Set a new password then `next`), the reset messages, and the reset marker (`RESET_COOKIE`, `cameFromResetLink()`) |
| `src/lib/prisma.ts` | Shared Prisma client |
| `src/lib/supabase/server.ts` | Supabase client for server code |
| `src/lib/supabase/client.ts` | Supabase client for client components |
| `src/lib/supabase/admin.ts` | Server-only Supabase client with the service role, for storage writes after an ownership check |
| `src/lib/media/store.ts` | Server-only: prepare photos (upright, ≤2048px, JPEG, all metadata stripped) and cover art, store and remove files in the `media` bucket |
| `src/lib/supabase/proxy.ts` | Session refresh + protected-route redirects |
| `src/proxy.ts` | Next.js proxy (middleware) entry point |
| `src/lib/story/types.ts` | Story, Scene, Beat, Media types and their `settings`; `hasSomethingToRead()` (a cover and a real scene: what Publish needs and a Live story keeps). Shared by readers, editor and the database |
| `src/lib/story/db.ts` | Stories from the database as `Story`: `getStoryByLink(username, slug)`, `getStoryByLinkCached()` (kept between visits per link and deployment, an hour as a backstop; the reader, embed, share image and landing phone read it), `refreshStoryLinks()` (server actions: forget a link's kept copy on every change: save, publish, unpublish, rename, create, delete, account deletion), `getOwnStory()`, `canRead()`, `storyPath()`, `listStoriesByOwner()` (each card's cover photo only). Server only |
| `src/lib/story/story-rows.ts` | Database rows → `Story` (`storyInclude`, `toStory`); plain-Node safe, so scripts use it too |
| `src/lib/story/draft.ts` | The editor's save shape: zod `storyDraftSchema` (a draft may have no cover and no scenes yet), `draftFromStory()`, `storyWithDraft()` |
| `src/lib/story/inline.ts` | Bold and italic as markers in a beat's text (`**`, `*`; never both on a word): one reader (`inlineRuns`) and one writer (`write`, `writeImported`); `plainText` (for counts and timing), `toggleMark`, `marksAt`, `splitMarked`, `markerPieces` |
| `src/lib/story/words.ts` | Word counts for Scroll: `countWords()`, `sceneWords()`, `wordsLabel()` |
| `src/lib/story/edit.ts` | Pure storyboard edits: split/merge beats, new scene at a beat, split a scene at a beat (`splitSceneAt`), remove a page and rejoin what it split (`removePage`), breather, replace photo, remove scene (keeps its beats), settings, focal |
| `src/lib/story/stats.ts` | `getWriterStats()`: a writer's stories with views and clicks for a range; `clickRate()` |
| `src/lib/story/readers.ts` | `isFromReader()`: whether a request counts as a reader (views and clicks) |
| `src/lib/reader-link.ts` | `readLinkAddress()` (where a writer writes) and `readPostAddress()` (a story's original post): what was typed, in any form, into the one stored address; `toEndLink()` and `linkAction()`: what the end card shows; `linkHref()`, the counted link. `originalPost()` (`src/integrations/riff/config.ts`): a `sourceUrl` readers can be sent to, never a Riff piece |
| `src/lib/substack-page.ts` | `readPublication()`, `fetchLogo()`: a Substack publication's name and logo from its home page (server only) |
| `src/lib/username.ts` | Username rules (format, reserved names, that could pass for us; mirrored by `is_reserved_username()` in the database) |
| `src/lib/fonts.ts` | Core fonts (Gloock, Space Grotesk, IBM Plex Sans/Mono) loaded in the root layout |
| `src/lib/story/beat-fonts.ts` | The author's beat font: ten in three groups, Newsreader first (the default, preloaded), and `BEAT_FONTS` (classes per `BeatFont`); retired fonts map through `beatFontOf` in `types.ts` |
| `src/lib/story/media.ts` | `mediaUrl()` for files in the `media` bucket, `getMedia()`, `getCover()` (throws on a story with no cover: only a draft has none) |
| `src/lib/story/resize-photo.ts` | Shrinks a camera-roll photo on the device before upload |
| `src/lib/story/decode.ts` | Reading camera-roll photos without running out of memory: `withDecodeSlot()` (full-size decodes take turns, three at a time: `samplePhoto`, `resizePhoto`) and `imageSize()` (a photo's upright size from its header, not decoded) |
| `src/lib/story/photo-measure.ts` | `guessFocal()`: a new photo's focal point from its pixels (spectral residual saliency and skin tones, across only), sent with its upload |
| `src/lib/story/motion.ts` | `MOTION` tokens, `transitionTiming()`, auto-play holds (`beatHoldMs()`, `breatherMs()`), scene-length estimates for drift |
| `src/lib/story/focal.ts` | Focal point → `object-position` / `transform-origin` |
| `src/lib/story/scrim.ts` | Scrim strengths (`sceneScrim()`, 4.5:1 math) and gradient shapes |
| `src/lib/story/text-layout.ts` | Classes that place story text from a grid cell per screen: phone band and line alignment, desktop column (top/center/bottom × left/center/right), its lines left-aligned or centred in the centre column (`desktopLineAlign`); Scroll's column |
| `src/lib/music/links.ts` | Parse and clean Spotify / Apple Music links; Spotify search links |
| `src/lib/music/resolve.ts` | Server-side song lookup from a link (Spotify page metadata + iTunes Search); `findAppleSong()` ranks Apple's songs for a Spotify title (its version dropped to search), sure or a few choices (`appleMusicChoices` for the song sheet's Change); `npm run song:resolve -- <link>` |
| `src/lib/story/typer.ts` | Typer timing: 30 chars/s with comma and sentence pauses |
| `src/lib/story/preload.ts` | `preloadPhoto()` and the shared scene-photo image props |

### Components
| File | Purpose |
|------|---------|
| `src/components/story/ScrollReader.tsx` | The Scroll reader: pinned photos, scroll-linked dissolves, the essay column, end section |
| `src/hooks/useScrollAutoPlay.ts` | Scroll auto-play: scrolls the page a little each frame along `scrollTimeline()` (`src/lib/story/scroll-autoplay.ts`: paragraphs at reading pace, glides through open stretches); holding or scrolling takes it, and once let go it carries on (at a forward flick's speed, else from still after a moment); only pause stops it; `speed` (`SpeedButton`) scales every stretch |
| `src/hooks/useScrollScenes.ts` | Scroll engine: per-frame photo blends, drift and beat fades from the scroll position (the window's, or a box's: `container`, measured with the frame's scale undone) |
| `src/hooks/useSoundtrack.ts` | Soundtrack state shared by both readers (ready, preferred service) |
| `src/components/story/SlideReader.tsx` | The Slide reader: cover, beats, tap zones, keys, auto-play, progress, end card |
| `src/components/story/AutoPlayButton.tsx` | The reader's pause / play for an auto-playing story |
| `src/components/story/InlineText.tsx` | A beat's words with their bold and italic, markers gone; typer-aware (`revealed`) |
| `src/components/story/BeatOverlay.tsx` | A beat over its photo: position, font, typer or fade |
| `src/components/story/StoryCover.tsx` · `StoryProgress.tsx` · `StoryEnd.tsx` | Cover page, per-scene progress bars (a step per beat; while auto-playing, running with time), closing card |
| `src/components/story/SoundtrackCard.tsx` | Soundtrack page between cover and story (Put it on, Skip soundtrack, Begin) and the end-card credit |
| `src/components/ui/Button.tsx` | Primary / secondary button; `buttonClasses()` for button-styled links |
| `src/components/editor/StoryEditor.tsx` | The script editor: scenes and beats, drag to reorder (`@dnd-kit`), toolbar, sheets, autosave; at 1024px and up the desktop editor (Script, framed Story view, inline page settings) |
| `src/components/editor/MarkedField.tsx` | A beat field showing its bold and italic markers faintly (a textarea over a copy of its text); Cmd/Ctrl+B and I |
| `src/components/editor/ScriptScene.tsx` | One scene in the script: SceneRow header and its beats (auto-growing text boxes, drag handles), the "+" under the selected beat |
| `src/components/editor/useSwapOriginals.ts` | Photos dropped on the desktop Script: matched by fingerprint to the story's photos; sharper ones swap in (keeping crop and details), new ones become scenes at the end while the story has 0 or 1 scenes; with 2 or more, or on a Live story, they wait under Not in a scene yet (`newPhotosAsScenes`) |
| `src/components/editor/StoryView.tsx` | The editor's Story view: the real stage page by page, beats editable in place, Preview from here |
| `src/components/editor/DeviceFrame.tsx` | The desktop editor's preview frame: a phone or desktop screen at real size, scaled to fit; `data-screen` picks the story's layout |
| `src/components/import/NewStory.tsx` | Bringing a story in, right on Your stories: the link field, Word, and **New** (a sheet: Write it here, a blank draft straight to the editor; or Bring it all in); then the import's intro and full-screen steps |
| `src/components/import/LinkSources.tsx` | Other services' marks in their own colours (`GoogleDocsMark`, `SubstackMark`, `InstagramMark`, `RiffMark`) and the link bar's "works with" row |
| `src/components/landing/LandingShell.tsx` | What the landing pages share: the screen backdrop, header and footer |
| `src/components/landing/SubstackScenes.tsx` | `/substack`'s pictures: the end card the hero's phone shows, How it works' post, settings and Note, Readers in small (made-up numbers) |
| `src/components/landing/HeroPhone.tsx` | The landing page's phone: the phone story playing in `StoryScreen` (scenes dissolving, lines typing, fading in or rising), with an Instagram-like song bar when it's scored |
| `src/components/landing/WriterStatement.tsx` | The landing's second scene, a window-wide TV: "You're not a content creator. You're a writer.", a channel change (static, then colour bars) each time its scene is in |
| `src/components/landing/MadeToMove.tsx` | "Some stories were made to move.": Shot in photos (a contact sheet), Told in scenes (a scene typing its beat on a loop), Scored with music (its song playing), from the phone story |
| `src/components/landing/HowItWorks.tsx` | How it works: Receive (Substack, Google Docs, New) → Antenna → Broadcast (Substack, Instagram, antenna.page); side by side with wires from lg, tickers and an animated signal on phones |
| `src/components/landing/Wires.tsx` | How it works' wires: drawn at the column's measured width, colour-bar dots riding them |
| `src/components/landing/SceneChain.tsx` | The landing page as scenes on one pinned stage (the hero, the statement, Made to move, How it works): each scrolled through if taller than the window, held, then crossfaded into the next in place; hands a scene whether it shows and its progress (`useSceneChain`) |
| `src/components/landing/TvToLastCall.tsx` | How it works' own motion inside the scene chain: the diagram fades and its TV glides to the centre over the last call ("Pages worth watching.", Try it now); pins itself outside a chain; still with reduced motion or on a screen too short |
| `src/components/landing/constants.ts` | Plain landing constants the page (a server component) reads: How it works' scroll length |
| `src/components/landing/Wordmark.tsx` | `AntennaMark` (the bold TV, all in the text colour) and `Wordmark` (the mark and "antenna" in Gloock) |
| `src/lib/story/featured.ts` | `getPhoneStory()`: what the landing phone and sign-in TV play: `PHONE_STORY` (Live or a draft), else the example story (`FEATURED_STORY`), only while Live |
| `src/components/editor/PublishSheet.tsx` | Publish: the link (editable until it locks), Publish, then Copy link, Unpublish |
| `src/lib/story/slug.ts` / `slug-server.ts` | A story's link name: from the title, valid form, the first free -2, -3… (and, server-only, the writer's names in use) |
| `src/lib/site.ts` | `siteUrl()`: the site's own address for absolute links |
| `src/app/[username]/[slug]/opengraph-image.tsx` | A Live story's share preview image: a still of the cover player (cover at its focal point, scanlines and darkening, READ WITH and the mark, play button, the song's art, colour bars), a ~65KB JPEG (`sharp`, the label with `next/og` in IBM Plex Mono from `src/assets/fonts/`) |
| `src/components/stories/StoryCard.tsx` | A story on Your stories: its title page in miniature (cover at its focal point, title, byline), opening the editor; Live or Draft and when edited |
| `src/components/stories/StoryActions.tsx` | A story's ⋯ sheet: Edit, Preview, Copy link (once live), Delete story |
| `src/components/stories/AccountButton.tsx` | The writer's initial chip and account sheet (Sign out, Delete account) |
| `src/lib/import/guess.ts` | `GUESS`: every number the import guesses with (pairing, mode, pace, photo sharpness, the cover), each with its reason; `band()` scores a value on a scale. Read by `guessPairing` / `guessMode` / `guessPace` (`scenes.ts`) and `isSmall` / `coverAt` (`plan.ts`), for import and Bring it all in alike |
| `src/components/import/ImportIntro.tsx` | The import's intro, once the source is read: the cover full screen, what's worth a look, Review import or Straight to editor |
| `src/components/import/ImportPhotos.tsx` | Import step Photo Check: WORTH A CHECK (a drop zone: full-size originals swap in, by drop, folder or upload), KEEPERS, NOT IN A SCENE YET (extras, imported as spares) |
| `src/components/import/PhotoPreview.tsx` | Photo Check's full-screen preview: phone (and desktop on computers) at real size, Keep · Swap · Remove, a full-size swap's reveal and Old · New |
| `src/components/import/ScratchPhotos.tsx` | Bring it all in's Photos step (a single dropped folder's name becomes the title): Add photos, or photos and folders dropped anywhere (a dashed zone on computers) |
| `src/components/import/ScratchText.tsx` · `ScratchPlace.tsx` | Bring it all in's Text step (the title, then pasted text read by `textToBlocks`, `src/lib/import/text.ts`) and Place step (the photos placed among the beats, from a tray; more can be added there, newest first) |
| `src/lib/import/drop.ts` · `src/hooks/useFileDrop.ts` | Dropped files and folders (images only, up to 50, or 300 for a drop matched against the story, `more` when cut) and the drop handling both photo steps share (overlay, no flicker, waits while a folder is read, notes) |
| `src/components/import/ImportWords.tsx` | Import step Text Match: Before photo · After photo, every scene as a card (photo beside its words) |
| `src/components/import/ImportScreen.tsx` | The import's full-screen frame: the editor's header (colour bars, back, eyebrow and title, actions) |
| `src/lib/import/plan.ts` | `PhotoEntry`, `Removed` and `planScenes()`: the one place each scene's words are worked out (pairing, removed photos) |
| `src/lib/import/match.ts` | `samplePhoto()` (a small upright copy's pixels), `fingerprint()` (a 64-bit difference hash) and `matchPhotos()`: which file is which photo's original |
| `src/lib/import/docx.ts` | `readDocx()`: a .docx's words and photos in order (mammoth, in the browser) |
| `src/lib/import/link.ts` | `readLink()`: a shared Google Doc, a Substack post or the writer's own Riff piece into an import source; photos fetched at full size. `riffSource()`: a Riff piece (pasted link or the receive page) with its cover |
| `src/lib/import/source.ts` | `ImportSource` (what every source gives the import), `ImportPhoto`, `htmlToBlocks()` (any source's HTML into the parser's blocks) |
| `src/lib/import/remote.ts` | Server-only guarded fetch for links: HTTPS, ordinary public addresses only (`ipaddr.js` ranges, checked on the address actually connected to), every redirect checked, size and time caps |
| `src/lib/import/photo.ts` | `loadPhoto()`: one linked photo from Google's or Substack's photo servers, as it is or shrunk to 2048px |
| `src/app/api/import/photo/route.ts` | `GET /api/import/photo?url=` (`requireAuth`): linked photos for the import, a route so several load at once |
| `src/components/import/useImport.ts` | The import engine, the same for every source: title, photos, matching, pairing, mode, building the draft |
| `src/lib/import/scratch.ts` | `scratchLayout()`: Bring it all in's photos placed among its words, as the parser's blocks (and the photos left unplaced); `remapPlacements()`/`alignParagraphs()`: placed photos follow their paragraphs when the text changes |
| `src/lib/account.ts` | `deleteAccountData()`: deletes a writer's sign-in account (the database follows: profile, stories, scenes, beats, media by cascade) and each story's photo folder. Called by `deleteAccount()` (`src/app/stories/actions.ts`, username-confirmed) |
| `src/lib/import/text.ts` | `textToBlocks()`: typed or pasted text (Bring it all in) into the parser's blocks; per block, lines read as hard-wrapped prose (joined), verse (kept) or, when unsure, one paragraph each (`paragraphsOf`) |
| `src/lib/import/scenes.ts` | The import pipeline's one parser: `pairScenes()` (words before or after a photo), `importTitle()`, `guessPairing()` and `guessMode()` (and whether each is sure, so the step can be skipped) |
| `src/app/stories/actions.ts` | `createDraftStory()`: an empty draft with a unique slug, byline and default settings (a Riff piece's link as `sourceUrl`, from the signed place cookie). `fetchPage()`: a linked page for the import; a Riff link (this environment's `RIFF_URL`, `/read/`, `/p/` or `/write/`) asks Riff's export with the writer's own email, so only the piece's author gets it, and holds the place cookie |
| `src/components/editor/PageSheets.tsx` · `AddAfter.tsx` · `SongSetting.tsx` · `TitlePositionPicker.tsx` | Title page, Section and Song sheets; the "+" that adds a Scene, Section or Song; the song picker (Find song); the title position picker |
| `src/components/story/SectionPage.tsx` | A section's title page in the Slide reader |
| `src/components/editor/PhotoSheet.tsx` · `FocalSheet.tsx` · `SceneSettingsSheet.tsx` · `StorySettingsSheet.tsx` | New scene photo (from the "+" under a selected beat, or after a scene, or Add your first scene) and Swap photo, focal point with phone/desktop crops, scene settings (photo, darkness, overrides), story settings (font picker, title page) |
| `src/hooks/useAutosave.ts` | Saves a value a second after it stops changing (and when the page hides); one save at a time; stops on conflict |
| `src/components/ui/PositionGrid.tsx` | Screen-shaped 3 × 3 picker for where text sits (story default, scene overrides, title position) |
| `src/components/ui/Segmented.tsx` · `Sheet.tsx` · `Toolbar.tsx` · `SceneRow.tsx` · `ColorBars.tsx` · `icons.tsx` | Shared UI from the design-system catalog |
| `src/components/ui/StatusDot.tsx` | Live / Draft / Attention dot with its label |
| `src/hooks/useKeyboardInset.ts` | How much of the page the on-screen keyboard covers (visual viewport), so the beat tools ride above it |
| `src/components/ui/Bone.tsx` | A loading skeleton's grey stand-in (the editor's and Your stories' `loading.tsx`) |
| `src/components/ui/TuningMark.tsx` | The loading mark: the Antenna mark with its ears tuning, beside a status line (TV centred on the text), or above words |
| `src/components/ui/PhotoSize.tsx` | A photo's pixels with a green (full size) or yellow (may look soft) dot: Photo Check, scene settings, the title page's cover |
| `src/hooks/useStoredValue.ts` | A value remembered in local or session storage (music service, ready to begin) |
| `src/hooks/useStableCallback.ts` | A handler that keeps its identity but runs the latest code: for memoized children (the Script's `ScriptScene`s re-render only when their own scene changes) |
| `src/hooks/useTyper.ts` | Types a beat out at typer pace; can finish instantly |
| `src/components/scene/SceneStage.tsx` | Scene engine: dissolves between scenes, first-beat cue, finish-on-tap, preloading, one blended scrim |
| `src/components/scene/ScenePhoto.tsx` | Full-bleed photo, focal-point crop, time or scroll drift |
| `src/components/scene/Scrim.tsx` | Base dim + text gradient by placement |
| `src/hooks/usePrefersReducedMotion.ts` | System reduced-motion setting |

## Database Schema (Key Models)

- **Profile** (`profiles`): one per auth user. `id` = `auth.users.id`. `username` (unique; lowercase letters, numbers, hyphens, 3–30, enforced by a database check) is the writer's link name. Created by the `on_auth_user_created` trigger, which takes the username chosen at sign-up from the account's metadata (or makes one from the email). `linkUrl`: where they send readers next, or null; `linkKind`: `substack` or `site`; `linkName`, `linkLogo`: a Substack publication's name and logo (a small data URL).
- **Story** (`stories`): `authorId → Profile`, `title`, `byline`, `slug` (unique per writer; links are `/@<username>/<slug>`), `status` (draft, published), `mode` (slide, scroll), `coverMediaId`, `sourceUrl`, `publishedAt`, `settings` (JSON, `StorySettings`).
- **Scene** (`scenes`): `storyId → Story`, `position`, `mediaId → Media`, `settings` (JSON, `SceneSettings`). A row is a page in the story's sequence: a scene, or (`settings.kind`) a **section** (`settings.section`: label, title; `titlePosition`) or a **song** (`settings.song`). Sections and songs have no beats. A section shows its own photo; a song page always sits on the photo before it (the cover for one that comes first), set by `withSongPhotos()` on every save. The story's own title page isn't a row: it's the story's title, byline, `coverMediaId` and `settings.cover`. There's no story-wide soundtrack: a story with no song rows is silent.
- **Beat** (`beats`): `sceneId → Scene`, `position`, `text`, `settings` (JSON, `BeatSettings`).
- **Media** (`media`): `storyId → Story`, `kind`, `storagePath` (in the `media` bucket: seed files under `seed/`, a writer's photos and copied cover art under `stories/<storyId>/`), `width`, `height`, `alt`, `caption`, `focalX`/`focalY`, `luminance`, `sourceUrl`.
- **StoryPitch** (`story_pitches`): a story's pitch link (`storyId`, `token`), who made it (`pitchedById`), and when it was sent (`sentOn`, a day), the link first opened (`openedAt`), the story first opened from it (`readAt`) and claimed (`claimedAt`, with the byline and title as they were). A story with one is in Growth stories, not its maker's Your stories; it goes when the story is deleted. Its own table, with no policy, because anyone can read a Live story's row through the public API.
- **StoryView** (`story_views`): `storyId → Story`, `fromShare` (a reader's share brought them), `source` (the kind of place, never an address; null when unknown), `finished`, `createdAt`. One reader opening a Live story, once per tab; nothing about the reader is kept.
- **LinkClick** (`link_clicks`): `storyId → Story`, `fromShare`, `createdAt`. One reader following the link at the end of a Live story; nothing about the reader is kept.
- **StoryShare** (`story_shares`): `storyId → Story`, `createdAt`. One reader sharing a Live story from its ending; nothing about the reader, or who they sent it to.

Deleting a story deletes its scenes, beats, media rows, views and link clicks.

**Adding photos and songs.** The editor's server actions (`src/app/edit/[storyId]/actions.ts`) check the signed-in user owns the story, then write to storage with the admin client: `addPhoto` re-encodes each photo with sharp (2048px, JPEG, no GPS or other metadata) and adds its media row; `removePhoto` deletes a photo nothing uses (no scene, not the title page), row and file; `findSong` resolves a Spotify or Apple Music link and copies the cover art from the services' own image hosts, and when a save changes which songs the story's song pages use, `saveStory` removes cover art no song page uses any more (and any copy over an hour old that was never kept). Storage budget: the free tier's 1 GB holds a few thousand photos at ~300–700 KB each. The browser never writes to storage, so the bucket needs no upload policy. Reader-only settings live in the JSON `settings` columns, typed by `src/lib/story/types.ts`, so a new setting needs no migration.

RLS is on for every public table. The policies are **read-only** (migration `20261209231447_security_access`): a signed-in writer can read their own profile and stories (with their scenes, beats and media) through Supabase's public API, and anyone can read published stories, but nobody can write through it. Every write goes through the app's server: Prisma, which bypasses RLS, behind server code that validates input and checks ownership (`canRead()`, the editor's actions). A new client-side write would need a policy added on purpose. The sign-up trigger's function (`handle_new_user`, SECURITY DEFINER) can't be called through the API either (`20261212200000_revoke_handle_new_user`: EXECUTE revoked from `anon` and `authenticated`; the trigger still fires). Photo storage: the `media` bucket is public (a photo's exact address works, as the reader needs) with no storage policies, so nobody can list, upload or delete through the API; uploads go through the server's service-role client. A stored photo's path is never reused, so files are uploaded with a year's `cache-control`, and Next's resized copies are kept 31 days (`images.minimumCacheTTL`).

Usernames: the database enforces the format and the reserved words too (`is_reserved_username()`, the same list as `RESERVED` in `src/lib/username.ts`: keep them in step), and the sign-up trigger falls back to an email-based name for a reserved one. `scripts/check-usernames.mts` (part of `npm run lint`, so CI too) fails when the two lists differ. Only names that could pass for us are reserved: pages need none, because a story's link starts with "@". A new list in the database doesn't check who's there already: before reserving a word, make sure nobody has it (their profile couldn't be saved again).

**Story links.** `/@<username>/<slug>`, always made by `storyPath()` (`src/lib/story/link.ts`); `readWriter()` reads the first part back. No page of ours may start with "@". A link without it (from before December 26, 2026) redirects to the one with it, for good, when there's such a story. The embed (`/embed/<username>/<slug>`) has no "@", and neither does the `<username>/<slug>` signed for Riff (`riffReturnUrl`); the link handed back to Riff does.

**Deleted accounts.** The database deletes a writer's stories with them, so their links stop working and their username is free again; whoever takes it starts with nothing of theirs.

**Story files.** `npm run story:import:dev -- <story.json> --owner <email>` (or `:prod`) loads a `Story` JSON into a database under an owner, with fresh ids. `npm run story:export:dev -- <username>/<slug> <out.json>` (or `:prod`) saves one back out, for backups. Story files are personal writing: keep them out of git (backups of the two seed stories are in the git-ignored `docs/story-backups/`).

**Generating a migration.** `npm run db:diff` prints the SQL from the last committed schema (what the database has, since each migration is committed with its schema) to your uncommitted edits. It compares schema files rather than reading the database, because Prisma can't read the cross-schema `profiles_id_fkey`. Add RLS policies by hand.

## Authentication

1. Sign up → Supabase sends a confirmation email → link hits `/auth/callback` → session cookie set → `/stories`
2. Forgot password → `requestReset` (or `resetFromRiff`, to the Riff email) → Supabase's reset email → `/auth/callback` signs in and sets the 15-minute reset marker → Set a new password → on to `next` (back to a Riff piece, say)
3. `src/proxy.ts` refreshes the session on every request (checked with `getClaims`, on our server: no call to Supabase unless the token needs refreshing) and redirects signed-out users away from protected prefixes (`PROTECTED_PREFIXES` in `src/lib/supabase/proxy.ts`)

## Branch Strategy

`feature/*` → PR → `develop` (preview) → `/promote` → `main` (production)
