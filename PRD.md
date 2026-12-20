# Antenna PRD v2: Mobile-First

> Why Antenna exists, who it's for, what's in and out of scope, and what's still open. How it looks and behaves lives in [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md); how it's built in [ARCHITECTURE.md](ARCHITECTURE.md); what's next in [TODO.md](TODO.md). Source of truth for the vision is the Claude Doc version of this PRD.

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
- A Scroll story can auto-play too, if its writer turns it on (off by default; readers get the writer's choice and can pause it): the essay drifts up on its own at reading pace, quicker through photo changes. The reader can hold it or scroll it themselves; once they let go it carries on, and only pause stops it. A speed button beside pause makes it 1.5× faster.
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

1. **Bring the essay, photos included.** Paste the link to a published post (Substack first), upload a Word or Google Docs file, or paste rich text. Antenna keeps every photo exactly where it sits in the essay, with its caption, and copies it into Antenna's own storage so the piece never depends on the original host. Pasting plain text is the fallback, with photos added by hand. A writer can also **start blank** (Write it here): a draft with no photos yet, straight to the editor, where each line typed is a beat and each photo added starts a scene (the first is the cover); or **bring it all in**: photos and pasted text, matched up in a few steps. Writing from scratch stays plain (beats and photos; bold and italic, no other formatting), so Antenna never becomes a full writing app.
2. **Import with as few decisions as possible.** Once the piece is read, an intro shows its cover full screen: **Start editing** when all's ready, else **Review import** or **Straight to editor**. Antenna guesses the rest (text pairing, Slide or Scroll, Typer or Beat, the cover) with scores tuned in one place (`GUESS`), and editing scene by scene comes after, in the editor. Review is only what's worth a look:
   - **Photo Check:** documents save compressed copies of photos, so small ones are flagged and the writer can batch-upload the originals from their photo library; each is matched to its photo by its look (a fingerprint that survives resizing) and swapped in. Replace and remove one by hand. Skipped when every photo is already full size.
   - **Text Match:** which words go with which photo (text before or after each photo), seen as the scenes it makes; only when the pairing isn't clear.
   - The mode is never asked: it's guessed (step 4 below) and changed in the editor's story settings.
3. **Build the storyboard.** Antenna turns the essay into a storyboard of scenes and beats (DESIGN-SYSTEM.md → Two StoryModes): one paragraph per beat, headings as heading beats. In the editor the writer merges or splits beats, moves scene breaks, reorders scenes, swaps or adds photos and short video from the camera roll.
4. **Get a recommended StoryMode.** Antenna reads length, tone and image count, then recommends Slide or Scroll with a starting pace or layout and a one-line reason, such as "Short, lyrical, lots of photos: Slide at typer pace." If the essay has too few photos to carry the visuals, Antenna says so before going further. It previews the piece in that mode using the writer's own words and photos. The other modes are one tap away, and the recommendation never locks.
5. **Score it.** Add song pages where the music should start or change (Pillar 2); none means silent. Mood scores come after the MVP.
6. **Preview as a reader.** The editor is the reader with a quiet edit layer. Tapping a beat edits it in place. Preview switches between phone and desktop.
7. **Publish and share.** A public link with a share preview (title, cover image, author), plus a short snippet to paste into a newsletter: "Read this one in Antenna."

The recommendation starts rule-based on length, tone and image count. AI-suggested beat breaks and placements are an option to test, not an MVP dependency.

## Scope

**MVP**

- Reader with "tap to begin", public share links and share previews, designed for both phone and desktop
- Bringing a story in: a link (Google Docs, Substack, the writer's own Riff piece) or a Word file, photos kept in place; or New: write it here (blank) or bring it all in (photos and pasted text)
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

**Non-goals**

- Hosting, streaming, embedding or remote-controlling commercial recordings
- Spotify or Apple Music developer SDK integrations
- Comments, feeds or a social layer inside Antenna
- Paid plans and monetization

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
