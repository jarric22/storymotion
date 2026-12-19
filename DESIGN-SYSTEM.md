# Antenna — Design System

The single source of truth for Antenna UI. `/new-feature` and `/review` check UI work against this file. How Antenna looks and behaves lives here, StoryModes and motion included; why it exists and what's in scope live in [`PRD.md`](PRD.md), the build order in [`TODO.md`](TODO.md).

- **Visual reference (Broadcast dark):** [Antenna Design System](https://claude.ai/artifact/GACgHrEy4dffQE3YP55MM6) — tokens, type specimens and component previews
- **Screen designs:** [Storyboard editor designs](https://claude.ai/artifact/ELpU6Rr3DJ23ZsEo3LXB8x) — use the **Broadcast** boards (reader, script view, new scene, desktop) plus Landing, Library, New story and Start blank
- **Machine-readable tokens:** [`design-system/tokens.json`](design-system/tokens.json). They are in the Tailwind v4 `@theme` in `src/app/globals.css`; see "Using the tokens in code" below.

Antenna turns a finished piece of personal writing into a scored, cinematic piece that readers move through on their phone. It is for writers and storytellers: a Slide of short, emotional lines reads like a poem; a Scroll of longer paragraphs reads like an essay. This system is the **Broadcast** direction: a dark, sharp-cornered editor that steps back so the writer's photos and words carry all the colour, with a thin strip of TV colour bars as its signature.

Two rules come before everything else:

1. **The story is the hero.** Photos and the author's words get the colour and the big type. The tool around them stays near-black, quiet and neutral.
2. **Colour is a signal, not decoration.** Each accent has one job (see Colour). If a colour does not mean something, it is not there.

The product is dark only for now. Every colour is a token, so a light theme can be added later without redesigning components.

## Voice and copy

- Plain, warm and short. Write like a friend who also edits: "Bring your story", "Where does this photo go?", "Every change saves itself."
- Don't assume the form. Say "story" or "piece", not "essay", unless the writer called it that. Then use their words: scene, beat, photo, song. Avoid production jargon in UI copy (no "assets", "timeline", "render").
- The broadcast idea lives in the visuals, not the words. Never write "On Air" in the UI. A published story is **Live**.
- Status words and counts are mono and uppercase (`label`): `2 LIVE · 2 DRAFTS`, `SC 02 / BT 03 · 05`. Sentences are never uppercase.
- No emoji. No exclamation marks in the tool.

## Colour

| Token | Meaning | Use it for | Never |
| --- | --- | --- | --- |
| `accent` (TV cyan) | Selected or being edited | Active beat outline and EDITING tag, selected scene, the cut line in the script, slider fills, links | Button fills, decoration |
| `attention` (TV yellow) | Check this | A scene with too many beats, a photo too bright for its text. Always a dot plus a short label | Errors that block work |
| `live` (TV red) | Live | The record dot labelled LIVE on a published story | Errors, deletes, decoration |
| `draft` | Draft | The grey dot on an unpublished story | Disabled states |
| `saved` (TV green) | Saved | The editor's `SAVED` status, once the server confirms a change. Saving is `ink-muted`; problems (not saved, changed elsewhere) are `attention` | Success messages, buttons, decoration |

- **Buttons are ink.** The primary button is an `ink` fill with `on-ink` text. Secondary buttons are an outline in `border-strong`. Selected toggles use an `ink` fill when they choose a mode (Edit / Preview), `control` when they pick a setting.
- **Surfaces step up in lightness:** `bg-sunken` < `bg` < `surface-alt` < `surface` < `control`. Divide with `border` hairlines, not shadows. Shadows (`shadow-float`, `shadow-stage`) are only for things that float over a photo or present a screen.
- **The colour bars** (`bar-*`) appear in one place: a 3–4px strip across the top edge of a screen (and the bottom of the landing page). In order: white, yellow, cyan, green, magenta, red, blue, equal widths. Magenta and blue carry no UI meaning anywhere else; green appears once more, as `saved`.

## Type

| Role | Family | Styles |
| --- | --- | --- |
| Logo and titles | Gloock | `display-hero`, `display-page`, `display-title`, `display-header`, `display-cover`, `display-cover-wide`, `display-section`, `display-section-wide` |
| Beats | Newsreader by default, or the author's pick | `beat`, `beat-wide` (Slide); `essay`, `essay-wide` (Scroll paragraphs) |
| The tool | Space Grotesk | `ui-heading`, `ui-body`, `ui-button`, `ui-small` |
| The script | IBM Plex Sans | `script-beat` |
| Labels | IBM Plex Mono | `label`, `label-small` |

- The wordmark is "Story*motion*": Gloock, with *motion* in italic. Story titles are always Gloock, whatever beat font the author picks.
- **Beat fonts.** The author picks one in story settings, from ten in three groups (the picker's order: serif, then sans, then handwritten). Newsreader is a new story's default:

| Font | Style | Best for |
| --- | --- | --- |
| Newsreader (default) | Book serif | Essays and most pieces |
| Lora | Warm, rounded serif | Nostalgic, personal stories |
| Playfair Display | High-contrast display serif | Elegant, editorial pieces |
| Cormorant Garamond | Elegant old-style serif | Poems and quiet, lyrical pieces |
| Courier Prime | Typewriter | Typer pace; letters, journals, raw drafts |
| IBM Plex Sans | Clean humanist sans | Any piece; most legible over busy photos |
| Josefin Sans | Geometric, vintage sans | Travel, places, a touch of the 1920s |
| Helvetica | Neutral grotesque (the device's own; Arial where there's none) | Plain, modern pieces |
| Playpen Sans | Handwritten, friendly | Notes, family stories, lighter pieces |
| Klee One | Handwritten with a pen | Letters, journals, diaries |

- **Bold and italic per font** (`BEAT_FONTS` `bold` / `italic`): every font has both except **Playpen Sans** (no italic) and **Klee One** (neither: no italic, and 600 is its heaviest). Italic and 700 are loaded where a font has them (a browser fetches them only when a story uses them). Where a font lacks one, its button is greyed out and marked words show plain, never a faked slant. Headings (Gloock) take neither.

- Each option has its own size so they read at the same visual weight. Retired fonts read as their nearest today (`beatFontOf`: Fraunces → Lora, Anton → Josefin Sans, Caveat → Playpen Sans), so no stored story breaks.
- The beat font appears only where the story is shown: the reader, Preview and the published piece. The script view always uses `script-beat`, so structure work focuses on the words, not their styling.
- Every family loads from Google Fonts.

## Text over photos

Text never sits on a raw photo.

1. A base dim, `scrim-base`, over the whole image.
2. A gradient behind the text, darkest (`scrim-text`) where the text sits and fading toward the open part of the photo. It follows the text position: from the bottom, top or a soft centre vignette on phone; on desktop from the column's side, the top or bottom edge, a centre vignette, or for a corner cell a soft fade out from that corner (nine shapes in all).
3. In product the darkening adapts to each photo so body text meets 4.5:1. Authors can set a scene darker or lighter on a 0–100 slider (`DarknessSlider`, starting at the automatic value, 78 until brightness is measured, with a tick there), never below that floor once the photo is measured. The whole-photo dim scales with it, so 0 means no darkening at all.
4. Story text is `ink` with a soft shadow for edge definition. No outlined text.

## Motion

A piece should feel like a film unfolding, not slides changing. One scene engine serves both StoryModes, on four rules:

1. **Something is always on screen.** No hard cuts, no flash to black.
2. **Images and text run on separate clocks.** Text changes many times while its photo holds; photo changes are slower and overlap.
3. **Images are always alive.** Every photo drifts slowly toward its focal point, so a still never reads as a frozen slide.
4. **Text never sits on a raw photo** (Text over photos), and the scrim holds steady through transitions: between two scenes' strengths it blends, never dropping to zero mid-dissolve.

**One transition:** every scene change is a dissolve (the old photo keeps drifting through it; the next scene's first beat starts at 60%). Chapters are headings, not transitions: a chapter card in Slide, a chapter title in Scroll. (A slow dissolve was tried and cut as not different enough; a dip to black was built and removed: it broke rule 1.)

**Input (Slide):** a tap or swipe moves one beat; a tap during a transition completes it instead of queueing another; at Typer pace the first tap finishes the typing and the next moves on. The next two scenes' photos load and decode ahead, so a dissolve never starts on a photo that isn't ready. **Scroll** never hijacks native scroll speed or momentum; its dissolves follow the scroll position and reverse on the way back up.

**Quality bar:** only opacity and transform animate, at 60 fps on a mid-range phone; photos are served at the size of the screen they're shown on.

| Motion | Value |
| --- | --- |
| Scene dissolve | 1,400 ms, ease-in-out |
| Beat text out | 350 ms, ease-in |
| Beat text in | 500 ms, ease-out, 8px rise, starting at 60% of a scene dissolve |
| Slide drift | scale 1.00 → 1.08 across a scene, linear, never faster than over 20 s |
| Scroll drift | scale 1.00 → 1.05 across the scene's scroll distance |
| Scroll transition zone | 35% of the viewport height (tuned from 60%) |
| Scroll parallax | During a dissolve the outgoing photo eases up 15% of the viewport height while the incoming one rises 15% into place (`MOTION.scrollParallax`; none with reduced motion). Phones only: desktop always plainly dissolves |
| Loading mark (`TuningMark`) | The ears turn −9° ↔ +5° (left) and +9° ↔ −5° (right), 1.1 s a swing, ease-in-out, alternating, the right 0.45 s behind; still with reduced motion |
| Typer | 30 characters/s; 250 ms pause at commas, 600 ms at sentence ends, 750 ms after an ellipsis ("..." or "…", a trailing-off; `ellipsisExtraMs` 150), 150 ms more at a line break (750 ms after a sentence) |
| Auto-play hold (`MOTION.autoPlay`) | Once a beat is fully on screen: a typed line 1.6 s + 30 ms a word (up to 3.2 s); a line faded in (Beat pace) reading time at 250 wpm + 1.6 s (up to 30 s; about Typer's pace overall); a heading 3 s; a beat revisited by going back reading time at 250 wpm + 1.6 s (up to 8 s); a breather Short 2.5 s, Medium 4.5 s or Long 8 s after its photo dissolves in |
| Embed cover player (`MovingCover`, `MOTION.cover`) | The story at rest in another site's page (Riff's edition; Claude Design → Antenna × Riff, option 1 "Cover player"). The story's cover photo, breathing scale 1.03 → 1.13 and back, 14 s each way, ease-in-out, endlessly, under broadcast scanlines (a `bg-sunken` line every 3px at 6%), a faint lighter band rolling down (`ink` 10%, a quarter of the frame tall, every 7 s) and a vignette (edges and corners darkening to `bg-sunken` 45%, clear for the middle half), on the photo only: every overlay sits above them; the story's **title** top left (`display-header`, 16px in, up to two lines) over a light darkening from the top (`bg-sunken` 60% → none over a third); a gradient rising from the bottom (`bg-sunken` 80% → 10% at 40% → none). No words of the story. A round play button in the middle (52px, `bg-sunken` 55%, a 1.5px `ink` 60% ring; round, as the mock-up, unlike the reader's square buttons). Along the bottom, a row: **READ WITH** and the logo (`label`, `ink-soft`, then the `AntennaMark` alone, sized by `ui-small`: about 24px tall) on the left, and the song's cover art on the right (48px, `radius-sm`; the first song with art, else nothing). The row lines up along its bottom: READ WITH's bottom with the art's bottom edge (the mark hangs centred on the label's middle line without making the row taller), over the colour bars on the bottom edge. The breathing and the band rest off screen; reduced motion: still. **In a wide frame** (`wide-frame:`, 560px and up, a desktop reading column; phones stay under it) everything but the photo grows: title `display-page`, the mark sized by `ui-body` (about 28px), play button 64px (icon 24px), cover art 72px, edges 24px in. Never on the story itself. In the full-screen embed, the end card adds a quiet **Made with Antenna** (the mark, `label`, `ink-soft`) under its action, not linked |

With reduced motion on, drift stops and dissolves shorten to 400 ms. Text and scrims do not change.

In code these live in `MOTION` (`src/lib/story/motion.ts`); never hardcode a duration. Tune them by eye in the dev sandbox at `/dev/scene-engine` (local only).

## Shape and space

- Corners are sharp: `radius-sm` (3px) for thumbnails, segments and outlines; `radius-md` (4px) for buttons, cards and panels. Round only status dots (`radius-round`) and marketing phone mockups (`radius-device`).
- Phone screens use a `space-4` gutter; floating controls sit `space-3` from the edge. Touch targets are at least 44px.
- The landing page uses a 1200px column with a `space-8` gutter and `space-24` section padding.

## Iconography

- Line icons on a 24px grid, 1.8px stroke, round caps, `currentColor`. Filled only for the play triangle (Play in the editor header and Story view), the overflow dots and the drag handle (a grip of six dots).
- Toolbar icons always carry a `label-small` caption (SPLIT, MERGE, HEADING).
- No emoji, no illustrated icons.

## Photos

The author's photos are the only imagery. Marketing uses real Antenna pieces, never stock.

## Two StoryModes, two voices

One storyboard, two ways to read it: a story is a title page and an ordered run of pages (**scenes**, each one photo with its **beats**; **sections**, a part's own title page; **songs**), and the StoryMode only changes how they're rendered, so switching never loses work. A new StoryMode must fit this model with a renderer and a few settings; one that needs its own editor doesn't fit.

- **Slide reads like a poem.** Short, punchy, emotional lines arrive one at a time, often typed out slowly. Suits lines of a few words to a couple of sentences.
- **Scroll reads like an essay.** Longer paragraphs unfold continuously as the reader scrolls, with photos dissolving underneath. Each photo has a focal point that sets its crop on phone and desktop and the direction of its drift.

## Tokens

### Colour (dark theme)

| Token | Value | Use |
| --- | --- | --- |
| `bg` | `#111013` | App background: editor, library, landing page. |
| `bg-sunken` | `#0a0a0c` | Stage behind the story preview on desktop, so the photo frame reads as a screen. |
| `surface` | `#1b1a1f` | Panels, cards, toolbars and segmented-control tracks. |
| `surface-alt` | `#151418` | Alternate page band on the landing page. |
| `control` | `#2e2c34` | Selected segment in a secondary toggle; control borders. |
| `border` | `#26242b` | Hairline dividers between panels and sections. |
| `border-strong` | `#44414c` | Outline buttons and dashed drop targets. |
| `ink` | `#f4f1ea` | Primary text on bg and over darkened photos. Also the fill of primary buttons. |
| `ink-soft` | `#d8d4cc` | Secondary text over darkened photos; labels on photo chips. |
| `ink-muted` | `#ada9b3` | Secondary text and unselected tabs on bg and surface. |
| `ink-faint` | `#85818c` | Mono labels and counts on bg (meets 4.5:1 on bg; use ink-muted on surface). |
| `on-ink` | `#111013` | Text and icons on an ink-filled (primary) button. |
| `accent` | `#4cc9d8` | TV cyan. Selected or being edited: active beat outline, selected scene, cut line, slider fill, links. Never a button fill. |
| `attention` | `#f2d23c` | TV yellow. Needs attention: a scene with too many beats, a photo too bright for its text. Dot plus a short label. |
| `live` | `#e5483d` | Live (published) stories only, as the red record dot labelled LIVE. Never an error colour or decoration. |
| `draft` | `#5c5964` | The grey dot for a draft story. |
| `saved` | `#5cc46b` (= `bar-green`) | The editor's SAVED status. Nothing else. |
| `scrim` | `#000000` | Scrim colour. Its layers set their own opacity (the `scrim-base` and `scrim-text` strengths). |
| `scrim-base` | `rgba(0, 0, 0, 0.30)` | Base dim over the whole photo whenever text sits on it. |
| `scrim-text` | `rgba(0, 0, 0, 0.78)` | Darkest point of the gradient behind text. Adaptive in product: never lighter than 4.5:1 for the text. |
| `bar-white` | `#c9c6bf` | Color-bar strip only (first bar). |
| `bar-yellow` | `{attention}` | Color-bar strip only. |
| `bar-cyan` | `{accent}` | Color-bar strip only. |
| `bar-green` | `#5cc46b` | Color-bar strip only. Not used for UI meaning. |
| `bar-magenta` | `#e2539f` | Color-bar strip only. Not used for UI meaning. |
| `bar-red` | `{live}` | Color-bar strip only. |
| `bar-blue` | `#3f63e0` | Color-bar strip only. Not used for UI meaning. |

### Type families

Load every family from Google Fonts via `next/font/google` (Gloock, IBM Plex Sans, IBM Plex Mono, Space Grotesk; beat alternates Newsreader, Lora, Playfair Display, Cormorant Garamond, Courier Prime, Josefin Sans, Playpen Sans, Klee One; Helvetica is the device's own). Load the beat alternates only on pages that show a story using them.

| Family token | Stack |
| --- | --- |
| `display` | `Gloock, Georgia, serif` |
| `beat` | `"IBM Plex Sans", system-ui, sans-serif` |
| `ui` | `"Space Grotesk", system-ui, sans-serif` |
| `script` | `"IBM Plex Sans", system-ui, sans-serif` |
| `mono` | `"IBM Plex Mono", ui-monospace, monospace` |
| `beat-newsreader` | `Newsreader, Georgia, serif` |
| `beat-cormorant` | `"Cormorant Garamond", Garamond, serif` |
| `beat-lora` | `Lora, Georgia, serif` |
| `beat-playfair` | `"Playfair Display", Georgia, serif` |
| `beat-courier` | `"Courier Prime", "Courier New", monospace` |
| `beat-josefin` | `"Josefin Sans", sans-serif` |
| `beat-helvetica` | `"Helvetica Neue", Helvetica, Arial, sans-serif` |
| `beat-playpen` | `"Playpen Sans", cursive` |
| `beat-klee` | `"Klee One", cursive` |

### Type styles

| Style | Family | Size | Line height | Weight | Tracking | Use |
| --- | --- | --- | --- | --- | --- | --- |
| `display-hero` | display | 76px | 78px | 400 |  | Landing page hero only. |
| `display-page` | display | 28px | 32px | 400 |  | A page's own heading: **Your stories**, sign in (Welcome back), an import or Bring it all in step's heading. A step above the story titles (`display-title`) it holds. |
| `display-title` | display | 24px | 28px | 400 |  | Story titles: the editor and import headers (on one line), the library cards, the reader; sheet titles. |
| `display-header` | display | 20px | 24px | 400 |  | A heading beat in the scene preview. |
| `display-cover` | display | 44px | 46px | 400 |  | Story title on the title page and end card, and section titles (Slide section pages, Scroll section openers), phone. |
| `display-cover-wide` | display | 64px | 65px | 400 |  | The same, desktop. |
| `display-section` | display | 30px | 35px | 400 |  | Section headings inside a Scroll story, phone. |
| `display-section-wide` | display | 40px | 44px | 400 |  | Section headings inside a Scroll story, desktop. |
| `beat` | beat | 23px | 32px | 400 |  | Beat text over a photo on phone, in IBM Plex Sans (one of the beat fonts; the `option-*` styles are the others). |
| `beat-wide` | beat | 28px | 38px | 400 |  | Beat text over a photo on desktop. |
| `essay` | beat | 18px | 28px | 400 |  | Paragraphs in a Scroll story, phone. Size and leading only: the family is the author's beat font. |
| `essay-wide` | beat | 20px | 32px | 400 |  | Paragraphs in a Scroll story, desktop. |
| `option-newsreader` | beat-newsreader | 24px | 32px | 400 |  | Book serif, the default. Essays and most pieces. |
| `option-lora` | beat-lora | 22px | 32px | 400 |  | Warm, rounded serif. Nostalgic, personal stories. |
| `option-playfair` | beat-playfair | 22px | 32px | 400 |  | High-contrast display serif. Elegant, editorial pieces. |
| `option-cormorant` | beat-cormorant | 27px | 36px | 500 |  | Elegant old-style serif. Poems and quiet, lyrical pieces. Set larger: it runs small. |
| `option-courier` | beat-courier | 21px | 30px | 400 |  | Typewriter. Typer pace; letters, journals, raw drafts. |
| `option-josefin` | beat-josefin | 24px | 32px | 400 |  | Geometric, vintage sans. Set larger: it runs small. |
| `option-helvetica` | beat-helvetica | 22px | 32px | 400 |  | Neutral grotesque, the device's own (Arial where there's none). |
| `option-playpen` | beat-playpen | 21px | 32px | 400 |  | Handwritten, friendly. Set smaller: it runs wide. |
| `option-klee` | beat-klee | 22px | 32px | 600 |  | Handwritten with a pen; semibold, to hold up over photos. |
| `ui-heading` | ui | 20px | 26px | 600 |  | Sheet and section headings in the tool; the song title on a song page. |
| `ui-body` | ui | 15px | 22px | 400 |  | Body text in sheets, settings and the landing page. |
| `ui-button` | ui | 15px | 18px | 600 |  | Button labels; the song title on Scroll's inline song card. |
| `ui-small` | ui | 13px | 18px | 500 |  | Setting labels, toggles, links in cards. |
| `script-beat` | script | 15px | 22px | 400 |  | Beat text in the script view and desktop script panel. Always this face and size, whatever the story's font. |
| `beat-preview` | (the story's font) | 15px | 20px | (the font's) |  | A beat in the editor's small scene preview. Size and leading only: the family comes from the story's font. |
| `font-sample` | (each font) | 0.75em | 1.2 | (the font's) |  | A font's name in the font picker, inside that font's beat style, so each shows at 75% of its reading size and every font looks the same size. |
| `label` | mono | 11px | 16px | 500 | 0.06em | Scene and beat labels, counts, status words, small tags (Now, Default, Heading, screen names). Always uppercase. |
| `label-small` | mono | 10px | 14px | 500 | 0.04em | Only where 11px doesn't fit: toolbar captions under icons, the editor header's counts line and the landing footer's BETA tag. |

**Clipped display text:** Gloock's descenders (g, j, p, y) reach slightly below its line (about 0.4px at 24px, 0.8px at 28px), so `truncate` or `line-clamp-*` shaves them flat. Add `descender-room` (0.06em of bottom padding inside the clip, taken back with a negative margin: layout unchanged; just past the overhang and inside the line's own spacing, so a clamped title's hidden next line never peeks through) to any clipped display or beat-font text: the story card titles, the editor and import header titles, the scene settings preview.

**Text fields on iOS:** iOS zooms in on a field under 16px when it's focused (and stays zoomed). So on iOS only, fields set in the small UI styles (`ui-body`, `script-beat`, …) type at 16px, line heights unchanged (`globals.css`, `@supports (-webkit-touch-callout: none)`). Desktop and Android are unchanged; never fix this by turning off zoom in the viewport (that stops pinch-zoom on Android). **Every text field uses a named type style** (`type-*`): a field sized some other way would be overridden on iOS. Something drawn to look like the field it turns into (the Script's "Write a beat" line) carries `data-field-text` so it matches on iOS too.

**The scale.** Every text size is one of the styles above; never a raw size (`text-[18px]`) in a component. Line heights are whole pixels, snapped to the 4px grid where that's within 1px. Adjacent sizes in one context should differ by at least 2px, or they read as the same. The beat and font-option sizes are tuned by eye so every font looks equally large: keep them as they are. If a new size is truly needed, add a named style here, to `tokens.json` and to `globals.css` first.

### Spacing

| Token | Value | Use |
| --- | --- | --- |
| `space-1` | `4px` | Gap between toolbar buttons; segmented-control padding. |
| `space-2` | `8px` | Gap between a dot and its label; between stacked chips. |
| `space-3` | `12px` | Phone screen edge inset for floating controls; card padding. |
| `space-4` | `16px` | Phone screen side gutter; panel padding. |
| `space-6` | `24px` | Gap between cards in a grid; desktop stage padding. |
| `space-8` | `32px` | Landing page side gutter. |
| `space-12` | `48px` | Space above a page section heading. |
| `space-24` | `96px` | Vertical padding of a landing page section; gap between hero text and phone. |

### Radius

| Token | Value | Use |
| --- | --- | --- |
| `radius-sm` | `3px` | Thumbnails, segments, beat outlines, labels on photos. |
| `radius-md` | `4px` | Buttons, cards, panels, the toolbar. The largest radius in the tool: Broadcast is sharp. |
| `radius-device` | `36px` | Phone mockups on marketing pages only. |
| `radius-round` | `9999px` | Status dots and the account avatar. |

### Shadows

| Token | Value | Use |
| --- | --- | --- |
| `shadow-float` | `0 8px 24px rgba(0, 0, 0, 0.35)` | Toolbars and sheets floating over a photo. |
| `shadow-stage` | `0 20px 50px rgba(0, 0, 0, 0.5)` | The story preview frame on the desktop stage and device mockups. |
| `ring-live` | `0 0 0 4px rgba(229, 72, 61, 0.2)` | Soft halo around the live dot. |
| `text-beat` | `0 1px 12px rgba(0, 0, 0, 0.45)` | Soft text shadow on story text over a photo, for edge definition. Never an outline. |

### Using the tokens in code

The tokens live in the Tailwind theme in `src/app/globals.css`, so they are ordinary Tailwind classes:

| Token kind | Classes |
| --- | --- |
| Colour | `bg-bg`, `bg-surface`, `text-ink`, `text-ink-muted`, `border-border`, `border-border-strong`, `text-accent`, `bg-live` … (every colour token above) |
| Type style | `type-display-title`, `type-ui-body`, `type-ui-button`, `type-label` … Each sets family, size, line height and weight (and uppercase for labels). Prefer these to `text-*` sizes |
| Family only | `font-display`, `font-ui`, `font-beat`, `font-script`, `font-mono` |
| Radius | `rounded-sm` (3px), `rounded-md` (4px), `rounded-device`, `rounded-full` (dots) |
| Shadow | `shadow-float`, `shadow-stage`, `shadow-ring-live`; text: `text-shadow-beat` |
| Spacing | Tailwind's 4px scale is the token scale: `space-3` = `p-3`/`gap-3` = 12px |

Fonts load with `next/font`: the four core families in `src/lib/fonts.ts` (root layout), and the six beat alternates in `src/lib/story/beat-fonts.ts`, which also maps a story's `beatFont` to its classes (`BEAT_FONTS`). Alternates are not preloaded, so a reader only downloads the one its story uses. Gloock has no italic, so the wordmark's *motion* is a synthesized italic.

Tailwind's default palette (`neutral-*`, `red-*` …) is still available but is off-limits: use tokens only.

### Rules

- Never hardcode a colour, font, radius or shadow that isn't a token here. Add it here (and to `tokens.json`) first.
- Dark only for now. Name things by role (`surface`, `ink`), never by value, so a light theme can slot in later.
- Always respect `prefers-reduced-motion` (see Motion).

## Shared Component Catalog

Reuse these before creating new components. Full guidelines also live in [`design-system/components/`](design-system/components/).

### Story reader (Scroll)

Built: `src/components/story/ScrollReader.tsx` with `useScrollScenes()` (`src/hooks/useScrollScenes.ts`). Native scrolling only, never hijacked.

- **Photos** stay pinned behind the text (`position: fixed`). Scene *i* dissolves in as its text section rises across `MOTION.scrollTransitionZone` (35%) of the viewport, and reverses on the way up. Drift follows scroll progress (1.00 → `scrollDriftScale` 1.05; none with reduced motion). One scene behind and two ahead are mounted; the next ones preload.
- **Wide photos on phones** use the focal-point crop like every other scene: the writer picks the best crop (FOCAL in the editor). A "fit" treatment and a scroll-linked pan were both tried and dropped as clunky or distracting; paired photos (see TODO) are the planned answer for photos that need more room.
- **Text** flows in `scrollColumnClasses()` (full width on phone, the story's column on desktop) with `textBlockClasses()`. Paragraphs use the story's beat font family at `essay` / `essay-wide`, with a normal paragraph gap (`space-6`); section headings (`beat.settings.style: "heading"`) use `display-section` / `display-section-wide`; captions aren't shown. On phones a scene's photo starts dissolving as its first line appears at the bottom of the screen and is fully in 35% of a screen later. On desktop a scene's photo starts dissolving once its first line is 30% up the screen and is fully in at 60% up, so the new section's text is established first. On phones each scene starts after a break (50svh) so its photo gets a moment; on desktop the essay reads as one continuous text with no breaks, and section headings get a chapter break of 70svh above them (the new heading enters at the bottom as the previous section's last line reaches 30% from the top) and `space-8` below, so chapters, not scenes, set the rhythm. Each fades within its readable band (phone: 30–94% of the viewport; desktop: 12–90%).
- **Opening and end:** the same `StoryCover` and `SoundtrackCard` as Slide; `StoryEndContent` closes the essay with "Back to top" while the last photo darkens.
- **One scrim**, fixed to the screen above every photo, so the darkening behind the text holds steady while photos slide and dissolve underneath. When the next scene's darkening differs (shape, side or strength), the new one fades in with its photo over the old one, which holds at full until covered: never lighter mid-change, never a jump. It respects the writer's `scrim` (darkness) setting.
- The engine writes opacity and transform straight to elements once per frame; React only re-renders when the top scene changes.

### Story reader (Slide)

Built: `src/components/story/`. Compose these for any Slide view (the reader, and later Preview).

- **`SlideReader`** — `story`. Cover → beats → end card over a `SceneStage`. Instagram-Stories input: tap the right ~70% to go forward (finishes typing first, completes a dissolve), the left ~30% to go back (revisited beats show whole). Desktop: click either side, or keys → Space Enter forward and ← back. No on-screen arrows. A story auto-plays, at either pace, unless its author turned it off (`autoPlays()`): each beat holds once fully shown, then the next follows; taps still work, and it waits while the tab is hidden. Stops on the end card; the cover and soundtrack page still wait for the reader.
- **`AutoPlayButton`** — the reader's pause / play while reading an auto-playing story: a 44px icon button (`PauseIcon` / `PlayIcon`, `ink`) on a translucent `bg`/50 chip with a light blur, `radius-sm`, in the top-right corner, just under the progress bars. Paused, the story moves by tapping. The choice lasts for the visit.
- **`StoryCover`** — cover photo (or the first scene's, continuing seamlessly), title in `display-cover` / `display-cover-wide`, byline in `ui-body` `ink-soft`, placed by `coverTextPosition()`: a phone band (top and bottom left-aligned, centre centred) and a desktop column (vertically centred; lines centred in the middle column, left-aligned on either side, so a right-hand title reads like a caption), from the title page's own title position (`settings.cover.textPosition`, `{ phone: band, desktop: column }`), centred on both screens until the writer picks. It draws its own darkening, shaped for the title's position (the first scene's photo at that scene's darkness, or its own photo at the default); the scenes' darkening stays hidden under it (`SceneStage` `hideScrim`) and cross-fades in as the story begins. Phone text sits 80px below the top safe area (12px under the auto-play button) and 64px above the bottom one, so bottom text isn't on the very edge. On phones the title page uses a wider `space-8` side margin than story text (`space-6`), for its large title. "Tap to begin" (`label`, `ink`) sits apart at the bottom centre of the screen, never right under the byline.
- **`StoryProgress`** — one 2px bar per scene, `ink` fill on `ink`/30 track, `space-1` gaps; the current bar fills a step per beat (transform only). While the story auto-plays, it runs with time instead: a typed beat's share fills half with the typing and the rest over its hold, a line that arrives whole (faded in, a heading) or a breather over its hold (`progress-run`, linear), so the reader sees when the next line comes; paused, it waits at the start of the hold (resuming starts the hold again).
- **`StoryEnd`** — "The end" label, title, byline, a credit line for every song in the story, and a primary `Button` ("Read again") over the darkened last photo. Sharing joins it when publishing lands (build step 10).
- **`SoundtrackCard`** — a song page, over its photo (the first usually right after the title page, labelled `SOUNDTRACK` with Begin and Skip soundtrack; a later one `NEXT SONG` with Continue and Skip song), over the cover photo for the first with an extra 50% `scrim`: 160px art (`rounded-sm`, `shadow-float`), `SOUNDTRACK` label, title (`ui-heading` `ink`), artist (`ui-body` `ink-soft`), "Put it on, then come back to begin.", Spotify and Apple Music as equal secondary `page` buttons (never one favoured), then "Skip soundtrack" as a quiet link set well apart below them (`space-12`), so it reads as an opt-out, not a third choice. Once the song is on: a full-width primary Begin, "Open … again" and "Choose a different app" (back to the two buttons). `SoundtrackCredit` is its one-line form for the end card.
- **`SectionPage`** — a section's title page in the Slide sequence: optional label (`label`, `ink-soft`) over the title (`display-cover` / `display-cover-wide`), placed by `sectionTextPosition()` like the story's title page, with its own darkening (the scenes' hides under it). A tap continues; auto-play waits. Progress bars count scenes only, and hide on song pages.
- **`SongInline`** — Scroll's later songs: a card in the essay (`bg`/60 with a light blur, `radius-md`): 64px art, `NEXT SONG`, title, artist, and Spotify / Apple Music as secondary `tool` buttons. It doesn't stop the scroll.
- Typing: `useTyper()` (`src/hooks/useTyper.ts`) with `typerSchedule()` (`src/lib/story/typer.ts`) from `MOTION.typer`.

### Scene engine

Built: `src/components/scene/`. The layers under every story view; readers and the editor's preview compose these rather than animating photos themselves.

- **`SceneStage`** — `story`, `index`, `textPosition` (optional override, `{ phone: {v, h}, desktop: {v, h} }`, one grid cell per screen; defaults to each scene's own), optional `reducedMotion`, `onFirstBeat(index)`, `onSettled(index)`, `ref` → `finishTransition()`, `isTransitioning()`. Changing `index` dissolves to that scene (the only transition), unless the new scene has the same photo: then there's no transition at all (the photo stays, still drifting, and the text comes straight in), waits for the photo to decode, keeps two scenes ahead loaded, and blends one scrim across the change. Children render above the scrim (story text, controls). Fills its positioned parent.
- **`ScenePhoto`** — one full-bleed photo cropped by its focal point. `drift`: `time` (Slide: starts on mount, never restarts, creeps on after the estimate so it never freezes), `progress` (Scroll: driven by scroll, 0–1) or `none`.
- **`Scrim`** — base dim plus a placement-shaped gradient. When the shape changes (the next scene's text sits elsewhere), the new shape fades in over the old while the old fades out, over `transitionMs` (the dissolve, or a beat change on the same photo), so the darkening never jumps; with `transitionMs` 0 (Scroll, which blends with the scroll) it swaps; `strength` from `sceneScrim()` (`src/lib/story/scrim.ts`), which meets 4.5:1 for `ink` once a photo's luminance is measured. `transitionMs` blends strengths; 0 when scroll drives it.


### Button

Built: `src/components/ui/Button.tsx` — `variant` (`primary` · `secondary` · `accent`), `size` (`page` 52px · `tool` 44px · `compact` 40px, for stacked pairs such as Swap photo / Focal point), plus any button attributes. For a link that should look like a button, use `buttonClasses(variant, size)` on the `<a>`.

Ink-filled primary buttons, outline secondary buttons and square icon buttons, all with 4px corners.

- **Primary**: `ink` fill, `on-ink` text, `ui-button`. One per screen area: "Bring your story", "Add photo", "Publish", "Done".
- **Accent**: `accent` (cyan) fill, `on-ink` text. Only the landing hero's **Try it now**: one "start here" moment. Never inside the app, where cyan means focus and selection.
- **Secondary**: transparent with a 1px `border-strong` outline and `ink` text ("Watch an example").
- **Icon button**: 44×44 target, `ink` icon, `aria-label` always set. On photos, sits on a translucent `bg` chip.
- Heights: 52px for page CTAs, 44–50px in the tool, 38–40px in toolbars.
- Never fill a button with `accent`, `attention` or `live`; those colours are states, not actions.

### PositionGrid

Built: `src/components/ui/PositionGrid.tsx` — `screen` (`phone` · `desktop`), `label`, `value` (a `{v, h}` cell), `onChange`, optional `cells` (limit the choice to a few places; the title position uses three per screen), optional `lineAlign` (draw a cell's lines aligned other than to its side, as the title does). Where text sits, drawn as the screen: a tall phone outline (`aspect-[9/16]`, 96px wide) or a wide desktop one (`aspect-[16/10]`, 192px), `surface-alt` with a `border-strong` edge, split into a 3 × 3 grid. `compact` draws it smaller (phone 64px wide, desktop 128px), side by side in the desktop editor's settings panel (scene overrides, and the title position of the title page and sections).

- **Cells:** the chosen one shows a tiny block of three text lines in `accent`, aligned as the text would be, on a `control` fill; the others show a small `draft` dot.
- **Required** (story default): radio buttons, so arrow keys and screen readers work.
- **Override** (`allowNone` with a `fallback`): nothing chosen until a cell is tapped; the fallback cell shows its lines in `ink-faint`. Tap the chosen cell again to clear it. Toggle buttons underneath. Used for scene overrides.
- Shown in pairs, phone then desktop, centred, with the screen name under each in `label-small`.

### Segmented

Built: `src/components/ui/Segmented.tsx` — `label`, `options`, `value`, `onChange`, `hint`, `tone` (`setting` · `mode`). Radio buttons underneath, so arrow keys and screen readers work.

- **Quiet** (`quiet`): words only, no track, in the `label` style: the choice `ink`, the rest `ink-muted`; the label is for screen readers. For a light switch beside what it changes (the scene preview's Phone · Desktop). Options can carry an `icon`. On a track it sits beside the label (the import's Slide · Scroll). Quiet (`PhoneIcon`, `DesktopIcon`): each becomes a 44px icon segment (the label kept for screen readers), the choice on a `control` chip so it stands apart from icon buttons beside it.
- **Override** (`allowNone`): nothing is selected until the writer picks a choice, and the default applies (an optional `hint` can say which; scene settings show none). Tap the selected choice again to clear it. Toggle buttons underneath. Used for a scene's pace and Scroll column overrides.
- **Labels:** say what the setting does in plain words ("Text column · desktop", "Text column override · desktop"). The shared choices live in `src/components/editor/options.ts`.

A row of mutually exclusive options on a `surface` track with 3px padding.

- **Mode toggle** (not in use; the editor switches views with icon buttons): the selected segment is an `ink` fill with `on-ink` text, because it changes what the whole screen does. `hideLabel` keeps its label for screen readers only, since its place in the header says what it is.
- **Setting picker** (Slide / Scroll, Typer / Beat): the selected segment is `control` with `ink` text; others `ink-muted`.
- Over a photo, the track is translucent `bg` (about 70%) so the image shows through.
- Segments are at least 32px tall in panels and 36px on phone.

### StatusDot

Built: `src/components/ui/StatusDot.tsx` — `status` (live, draft, attention) and `label`. Used on Your stories, under each story card.

A small round dot with a mono label that says what state a story or scene is in.

- **Live**: `live` dot with the `ring-live` halo and the label `LIVE` in `ink`. The only use of red in the product.
- **Never alone:** the label carries the meaning, so the dot always has one. **One exception:** Your stories' cards show a Live story's dot alone, pulsing (see Your stories).
- **Draft**: `draft` dot, label `DRAFT · EDITED TODAY` in `ink-muted`.
- **Attention**: `attention` dot with a short label in `attention`, such as `6 BT, CUT?`.
- Dots are 7–10px; the gap to the label is `space-2`. Labels use `label`, uppercase.
- Never a dot alone where the state matters: the label carries the meaning for people who cannot tell the colours apart.

### BeatOverlay

Built (reading state): `src/components/story/BeatOverlay.tsx` — `beatId`, `text`, `revealed` (characters typed so far; omit for the whole beat), `visible`, `rise`, `font`, `heading`, `position`, `align`. A heading beat is a chapter card: `display-section` / `display-section-wide` in Gloock, arriving whole (never typed). A leaving beat only fades; an arriving beat rises in or types in. **Typed, each letter is its own piece**, all laid out from the start (invisible), and typing only makes the next one visible (`InlineText` with `revealed`), the way text-animation tools do it: nothing about the line's layout changes as it types, so no browser re-measures it. (Two pieces, typed and untyped, made Safari measure the half-typed word differently, so a word could hop lines and the block bounce.) A typed beat keeps this form while it's on screen, fading out included, so its spacing never changes at the end. Announces each whole beat to screen readers. The editing state comes with the editor (step 8b).

A beat of the story set over its photo, with the scrim that keeps it readable, in reading or editing state.

- **Layers**: the photo (cropped by its focal point), `scrim-base` over all of it, a gradient to `scrim-text` behind the text, then the text in the author's beat font (`beat` on phone, `beat-wide` on desktop; IBM Plex Sans by default) in `ink`.
- **Editing**: the active beat gets a 1.5px `accent` outline at `radius-sm`, a faint `bg` fill and an `EDITING` tag in `label-small` on `accent`. The previous beat stays visible at 45% opacity so the writer keeps their place.
- **Position** (story default, scene can override). Phone: a full-width band at the bottom (default, above the toolbar, growing upward), centre or top. Desktop: a column on the left (default), centre or right; its lines left-aligned, centred in the centre column (`desktopLineAlign`: the right column too, like a caption, as the title does; the position grid draws them so). Never a half-width column on a phone. The gradient follows the position on each screen.
- **Alignment** (per story): left (default), centre or right, on phone and desktop.
- Layout classes come from `textFrameClasses()` / `textBlockClasses()` in `src/lib/story/text-layout.ts`.
- The consumer provides the photo and its focal point; the darkening level comes from the photo's measured brightness.

### PhotoSize

Built: `src/components/ui/PhotoSize.tsx` — `width`, `height`, `className`. A photo's size and whether it holds up full screen: an 8px dot (`bar-green`: full size; `attention`: may look soft, `isSmall`, the same test as Photo Check) then its pixels (`768 × 1024`, `label-small`, `ink-muted`; over a photo `ink-soft` with the reader's text shadow), and "full size" or "may look soft" for screen readers. The pixels are the dot's context, so the two always show together. Used in Photo Check's preview (top, over the photo), scene settings (under the photo and its tools) and the title page's settings (beside COVER PHOTO, for the cover). Never in the script: the rows stay quiet. The fix for a yellow one is dropping the original on the desktop Script.

### SceneRow

Built: `src/components/ui/SceneRow.tsx` — `number`, `photoSrc`/`photoAlt`/`focal`, `note` (optional: the beat count in Slide, the word count in Scroll via `wordsLabel()` in `src/lib/story/words.ts`, `breather` for a scene with no beats). In Scroll the count (or `breather`) turns `attention` yellow with its dot when the scene is short for desktop: under 100 words (`SHORT_SCENE_WORDS`), unless it's the last scene or the next scene opens with a heading (`shortForDesktop()`); its settings sheet explains why, `attention`, `selected`, `onOpen` (scene settings), `handle` (the drag handle, owned by the sorting list). Used by the script view (`src/components/editor/ScriptScene.tsx`).

One scene in the script view: a header with its photo thumbnail and mono label, and its beats indented beneath on a hairline.

- **Header**: `surface` bar, `radius-sm`, 56×40 thumbnail, `label` text like `SC 02 · little league`. The selected scene gets an inset 1px `accent` ring.
- **Beats**: `script-beat` in `ink-soft`, indented with a 1px `border` rule on the left. The active beat gets a 2px `accent` rule and `ink` text.
- **Cut line**: where a new scene will start, a 2px `accent` line with a square end and the label `CUT · NEW SCENE`.
- A scene with no beats is a breather; its label says so (`breather 3s`).
- A scene that needs attention adds an `attention` StatusDot to its header.

### MusicServiceLogo

Built: `src/components/ui/MusicServiceLogo.tsx` — `service` (`spotify` · `apple`). The service's mark, 20px, single-colour in `currentColor` (so `ink` on our buttons; no brand colours), from the CC0 `simple-icons` set. Always beside the name on Spotify / Apple Music buttons (song page, Scroll's inline song card, the editor's Song sheet), never alone; decorative, since the button carries the name.

### Story view (editor)

Built: `src/components/editor/StoryView.tsx`. The editor's second view, beside the Script. The Script's header has a **Story view** button (a frame's four corners, by Story settings); Story view has the matching **Script view** button (four lines from the corners in, as in the Claude Design mockup): the reader with a quiet edit layer. **Full screen**, exactly as readers see it (same crop, places and darkening). The colour bars run along the top edge, as in the Script's header. The editor's header gives way to a floating **Script view** button (top left, 36×48 like a page in the strip, `bg`/50 with blur; it stays put while the strip scrolls beside it), and the bottom bar floats over the photo (`bg`/60). **Mobile web:** the editor page fills the whole screen (`viewport-fit: cover`, like the reader), so Story view and Preview match the reader; the Script's header and page bottom keep clear of the notch and home indicator. Story view and the Slide reader turn off double-tap zoom and the browser's pull-to-refresh while open. The bars stay up; they fade only while words are dragged, and while a beat is being edited (Preview shows the story without them).

- **The real stage:** `SceneStage` (photos, darkening, dissolves, same-photo pages with no transition), the title page (`StoryCover` without its begin prompt), `SectionPage`s and song pages (`SoundtrackCard`, not interactive here), in reading order. Nothing moves on its own: no typing, no auto-play.
- **Moving:** as in the reader: tap the left 30% to go back and anywhere else to go forward, on every page (no swipes). Slide steps beat by beat, Scroll scene by scene. ← → work too, and the strip jumps. Taps on the words edit them; a tap while a beat is being edited just finishes it.
- **`EditableBeat`** (Slide): a beat exactly as the reader lays it out (`textFrameClasses` / `textBlockClasses`, the beat font or heading style, `text-shadow-beat`). Tapped, it becomes an auto-growing textarea in the same style, with a 1px `accent` outline 4px out. Escape or tapping away ends editing.
- **Drag to place** (Slide words, and title and section titles in both modes): pressing the words and moving more than 6px starts a drag; less is a tap, which edits. While dragging, the places show as dashed guides (`ink`/25; the one under the finger in `accent` with `accent`/10). The words and the darkening jump to the cell under the finger as it moves. Letting go sets this scene's override for the screen in use (phone or desktop), or clears it when that's the story's own place. Titles snap to their three places. The stage ends above the bottom bar, so words placed at the bottom stay clear of it.
- **Scroll:** a scene's paragraphs in its column and the essay style, each an editable textarea with the same accent outline on focus.
- **What it's for:** composition and proofreading, how the story *looks and reads* on the photo. The Script is for writing and structure: Split, Merge, headings, scene breaks, reordering and adding pages all live there. Story view changes how it looks; the Script changes what it says. Light typo fixes (tap the words) are the one deliberate overlap.
- **Bottom bar (the look bar):** a translucent `bg`/60 bar with a `control` border, `shadow-float` and blur. Tools only, no label:
  - **Darkness** (opens the `DarknessSlider` above, live on the stage)
  - **Swap photo**
  - **Focal point**
  - **Story settings**
  - **Preview from here**
  Darkness, Swap photo and Focal point are for scenes: on title, Section and Song pages they stay in place, dimmed (`ink-faint`) and disabled, and on the title page they work on the cover photo; on a Song page the photo button becomes **Swap song** (music icon). Tapping these pages moves on, like any page. Scene sheets close back to the stage; prev and next are the edge zones, a swipe or ← →.
- **Scene rail:** every page as a 36×48 thumbnail in a horizontal strip (`radius-sm`, 8px apart), from the title page on: scene photos at their focal point, songs as their cover art. Pages that aren't scenes carry a small mark on a `bg`/80 strip (T, ♪, §). The page on screen is ringed in `accent` (with a `bg` gap), and the others are at 75%. A yellow `attention` dot marks a scene with a long beat. It sits at the top (beside the back button) while the words are centre or bottom on this screen, and above the bottom bar while they sit on the top row. Tap to jump to a page's first beat. It scrolls sideways, keeps the current page in view, and fades with the bars.
- **Long beats:** a beat that fills more than 70% of the room for words on this screen (measured on the real layout), or breaks a short-lines font's rule, puts the attention dot on its page in the rail. Switching to the Script keeps your place, so the beat is right there to split.
- **Scroll:** Story view is on desktop only. On a phone, Scroll's reading is the scroll itself, so the header's play opens Preview from the scene you're in.
- **Pages open their sheets:** tapping a title, section or song page opens its sheet; scenes use the bar's settings button. Splitting, merging and new scenes stay in the Script.
- **Read-only** (`readOnly`, the import's How it reads): the words show as plain text, nothing drags, and a tap anywhere moves through the story.
- **Your place carries across views:** Script → Story opens on the beat you were in; Story → Script puts the cursor back on the beat you were on.
- **Preview:** the real reader (`SlideReader` / `ScrollReader` with `start` and `onExit`) on the draft (`storyWithDraft()`), in place of the editor until closed. It starts on the chosen page with no title page first (the title page when played from there). A close button sits top left (44px, translucent `bg` chip, like the pause button opposite), and Escape also closes it. The editor header's **Play** opens it at the selected page (the title page when none is selected). On the desktop editor's Phone frame it plays in a phone-sized `DeviceFrame`, Slide and Scroll alike (Scroll scrolls a box of its own there: `ScrollReader` `box`).

### Desktop editor

Built: `StoryEditor.tsx` (at 1024px and up, `useIsWide`) with `src/components/editor/DeviceFrame.tsx`. Three panels under a one-row header, following the Claude Design "Broadcast · Desktop editor" mock-up:

- **Header:** back, the title (`display-title`) with the scene count and save status, then on the right (Publish last, on the far right; see Publish) a quiet **Phone · Desktop** `Segmented` with icons (the preview's screen; starts on Desktop), the **settings panel** toggle (`PanelIcon`, `accent` while shown), Story settings and Play (Preview from the selected page; on the Phone frame a Slide story plays in a phone-sized `DeviceFrame` on `bg-sunken`, so it reads as a phone shows it; Scroll still plays full window). No Story view button: the frame is Story view.
**Empty story** (Write it here, or every scene removed): a draft may have no photos and no scenes. The TITLE PAGE row still shows (an empty `bg-sunken` thumbnail until there's a cover), then one secondary **Add your first scene** (`PlusIcon`, full width) in place of Score it and the "+"; the preview (the desktop frame, or the phone's Story view) is the title (`display-cover`, the reader's text shadow) with a primary **Add your first scene**, on `bg-sunken`, or over the cover once there is one (cropped at its focal point, under the title page's `Scrim` at `DEFAULT_SCRIM`, centred). Preview / Play are greyed out (nothing to play). The first photo used becomes the cover; no Song is offered before it (a song sits on the photo before it). Title page settings, with no photos yet, offer **Add a cover photo** (secondary, `PlusIcon`, full width: the cover's photo sheet, Upload or choose), with "Or your first scene's photo becomes the cover." under it (`ui-small`, `ink-muted`). Publish already asks for a photo and a scene. Its own link (`/[username]/[slug]`) goes to the editor for its owner and is not found for anyone else; its card has no Preview (nor any draft with no scene). A Live story always keeps a cover and a scene (`hasSomethingToRead`: a section or song page alone isn't a story): its last scene, or its last page of any kind, can't be removed (Remove is greyed out), and the save refuses one without, even one begun before it went Live. Publish asks for the same. Story view (phones) isn't offered until there's a scene.

- **Script** (360px, left, its own scroll, `border` on the right): the Script as on phones. **Drop photos** (`useSwapOriginals`): photos or whole folders dropped anywhere on it. While dragging, a dashed `accent` box: **Drop photos** (`ui-heading`) over "Sharper copies of your photos swap in. New ones become scenes at the end." (`ui-small`, `ink-muted`). Each file is matched by fingerprint to a photo the story shows: one sharper than the stored copy is uploaded and takes its place everywhere it's used, keeping its focal point, description, caption, source and measured brightness (`addPhoto`'s `replaces`: the server copies them from the old photo; the copy it replaced waits under Not in a scene yet); one no sharper is left. One that matches a photo no scene shows (under Not in a scene yet) is already there, and left (ALREADY IN YOUR PHOTOS); the photos scenes show are matched first. A copy of one already there or already in the drop is skipped (1 COPY SKIPPED), and a file that can't be read isn't added (1 COULDN'T BE READ). A file that matches nothing is a new photo: uploaded as a new scene at the end, in the order dropped (a story with no cover yet takes the first). On a **Live** story readers would see a new scene at once, so there it only joins Not in a scene yet, to be placed by hand ("2 ADDED TO NOT IN A SCENE YET"; the overlay says so). A `label-small` `ink-muted` line at the top says what happened ("ADDING 2 OF 3…", then "2 SWAPPED IN · 3 NEW SCENES AT THE END · 1 ALREADY SHARP", with a ✕). Desktop only, no button. The beat tools float at the bottom of this column. Putting the cursor in a beat, or opening a page's settings, selects it; the preview and the settings panel follow.
- **Preview** (the rest, `bg-sunken`, 24px padding): Story view (`embedded`) in a **`DeviceFrame`**: the screen drawn at its real size (phone 390 × 844, desktop 1280 × 800) and scaled to fit, centred, `radius-md`, `shadow-float`. Inside, the story lays itself out for that screen (`data-screen` and the `desktop:` variant; the screen's height in 1% steps as `--sh`, which the Scroll reader's heights use in place of `svh`), so type, crops and places are exactly a reader's, and dragging words sets that screen's position. Taps move pages as in the reader and select the page in the Script, scrolled into view without taking the cursor. No strip, toolbar or back button in the frame: the panels around it do those jobs.
- **Settings panel** (340px, right, its own scroll, `border` on the left): the selected page's sheet shown inline (`SheetPanel`): title, eyebrow and contents, no close button. The header's **Story settings** shows Story settings there instead (the button `accent` while it does; again closes the panel); selecting another page, or opening a page's settings, brings the page's back. Scene settings leave out their small Phone · Desktop preview (the frame shows it). Swap photo, Focal point and photo pickers still open as sheets. It starts hidden beside the desktop frame and shown beside the phone frame (where there's room); switching screens resets it, the toggle shows or hides it, and opening a page's settings from the Script shows it. Hidden, the preview takes the room.

**The `desktop:` variant** (`globals.css`): the story's desktop layout. In readers it's Tailwind's `md` (768px); inside an element with `data-screen="desktop"` or `"phone"` that choice wins, whatever the window's width. Every story layout class uses it in place of `md:`.

### Landing

Built: `src/app/page.tsx` (its own title, "Antenna · Pages worth watching."), from the Claude Design "Broadcast · Landing page" and "Antenna · home page hero", in a column up to 1200px:
- **The colour bars**, then a header: the **`Wordmark`** (`src/components/landing/Wordmark.tsx`: the **`AntennaMark`**, white here, next to the colour bars (see Logo), sized in em; beside "antenna" in lowercase Gloock; `display-section`, 30px, as in the mock-up; the ears reach above the wordmark's box, so it centres on the TV and the word, level with the header button) left; **Log in** (`ui-body`, `ink-muted`) right, or **Your stories** (primary) once signed in. Sign-up is the hero's **Try it now**, so the header stays one line on phones.
- **The hero:** left, **Pages worth *watching.*** (`display-cover`, `display-hero` from `lg`), one paragraph (`essay`, `ink-soft`): "Turn static words and photos into moving stories.", then **Try it now** (`accent`: the one cyan-filled button in the product, dark `on-ink` text, `accent`/85 on hover; landing hero only, so cyan elsewhere keeps meaning focus and selection; page size, to sign up; **Your stories** once signed in). Right, **`HeroPhone`**. The hero is centred in the space between the header and footer (top and bottom space equal), and the pair sits close: the words' column hugs them (up to 520px), 80px from the phone. On phones (below `md`) the words, the phone, then the button, each centred but the words. No "Watch an example" until there's a public example story.
- **`HeroPhone`** (`src/components/landing/HeroPhone.tsx`): a phone (24px corners, a 6px graphite bezel: `control` ring with a 1px `border-strong` edge, `shadow-stage`; behind it a faint glow, 20%, fading out softly (a radial mask, not a blur: Safari drew the blur as a hard-edged box), so it stands off the dark page, its colour following the scene: `bar-magenta`, `bar-blue`, `bar-yellow`, `bar-green`, `bar-red`, `bar-blue`, cycling, each easing into the next over a second) whose screen is a real 390 × 844 phone screen (`data-screen="phone"`, so `desktop:` styles stay off) scaled to the frame: 523px tall on phones; on wider windows the height left after the header, footer and padding (`calc(100svh - 280px)`), 440 to 720px, so the landing always fits one screen; corners scale with it, playing **`PHONE_STORY`** (`username/slug`, a short story made for it, Live or a draft; else the example story) in **`StoryScreen`** (`src/components/landing/StoryScreen.tsx`: the player, shared with the sign-in TV; laid out at a given screen size in the reader's phone layout and scaled, by a set factor or to fill its parent's width; `chrome` adds the progress bars and song note). Up to eight scenes. **Tuning in**, as each loop opens (and when the page loads): about 1.2s of static (`TUNE_STATIC_MS`; **`TvStatic`**, `src/components/landing/TvStatic.tsx`: grey noise, 30–229, drawn at 130 × 281 and scaled up pixelated, redrawn every frame), then the seven colour bars full screen for 50ms (`BARS_MS`: about three frames; one frame alone was sometimes dropped), then scene one, which keeps its full time. **Changing channel** between scenes: a flash of static (0.15s, `STATIC_MS`), then the same 50ms of colour bars, the next scene cutting in beneath. No logo on the phone. Reduced motion: neither, a soft fade. Each photo drifts to 108% at its focal point, over the reader's scrim (`Scrim`, `screen="phone"`, `sceneScrim`). It mixes both StoryModes and both Slide paces, scene by scene (`PLAYS` in `featured.ts`: typer, scroll, fade, scroll, typer, fade, repeating): **typer** scenes type up to three lines one after another at the reader's typer pace (`useTyper`, each letter its own piece, made visible in turn, as the reader's); **fade** scenes fade and rise each line in; a scene's beats share its time evenly (`beatSlotMs`), each fading out at the end of its share before the next; both sit where the reader puts text on a phone (`textFrameClasses`, `textBlockClasses`) in the story's beat type. **Scroll** scenes show up to four lines as paragraphs (the same beat type as Slide, not Scroll's smaller `type-essay`, so the size holds across scenes; the Scroll column, bottom left), starting with only the first line on screen above the reader's bottom margin and rising at 55px a second from the scene change (under the static, so it's already moving when the scene appears) through the scene and on as it fades out (a Web Animation, so it carries on after the scene changes): for the feel, not for reading it all. **Every scene is on for the same time, 6.3s** (`SCENE_MS`, scene one's cadence: its line typed in and held), whatever its words. Progress bars along the top; `♪ SCORED · SONG FROM YOUR MUSIC APP` (`label-small`, the note in `accent`) when it has a song. Waits while the tab is hidden; reduced motion: no drift, typing or rising; Slide beats hold 4.2s. No story: a dark screen with the colour bars and the wordmark.
- **Footer:** two quiet labels above a hairline (`border`): **© 2026 ANTENNA.PAGE** left, with a quiet **BETA** tag after it (`label-small`, a 1px `border-strong` outline, `radius-sm`), and **TERMS & PRIVACY** right (`label`, `ink-faint`; the link `ink` on hover). No wordmark (the header has it) and no colour bars at the bottom (they open the page, along the top).
- **What the phone and the sign-in TV play:** `getPhoneStory()` (`src/lib/story/featured.ts`, on the server): `PHONE_STORY` (`username/slug`, Live or a draft), else the example story `FEATURED_STORY` (default `jarric/baseball-love-letter2`, only while it's Live, looked up only when needed). Scenes without words or whose photo is gone are skipped, so these pages always render; with neither story, their quiet fallbacks.

### Logo

From Claude Design's "Antenna · thicker TV border" (`AntennaMark`, `src/components/landing/Wordmark.tsx`): the TV page with bent rabbit ears and three lines ending in a dot, its border 9 units thick. Two versions:
- **White** (the default): the whole mark in the text colour, the dot too. Use it **next to colour bars** (Home, Terms, the error and not-found pages, the landing phone's first screen, the share image), **over a photo** (the cover player, the end card), **in a menu or any small space**, and for the **favicon** (white on `bg`).
- **Colour** (`color` on `AntennaMark` and `Wordmark`): the TV's border is the seven colour bars, clockwise from the bottom centre (`bar-white`, `bar-yellow`, `bar-cyan`, `bar-green` at the top, `bar-magenta`, `bar-red`, `bar-blue`), the dot `accent`, ears and word lines in the text colour. Only where **no colour bar is beside it** (Sign in, the Riff receive page) and on the **app icons**. Never over a photo, in a menu or anywhere small.

### TuningMark

Built: `src/components/ui/TuningMark.tsx` — `size` (`inline` | `md`), `className`. The loading mark: the **white** Antenna mark (`AntennaMark` `tuning`) with its rabbit ears tuning, each turning on the joint at the top of the TV, out of step with the other (left −9° ↔ +5°, right +9° ↔ −5°, 1.1 s a swing, ease-in-out, alternating, the right ear 0.45 s behind; `antenna-tune-*` in `globals.css`). Only the ears move. Still with reduced motion. Decorative (`aria-hidden`): the words beside it say what's happening, and they stay.

- **Beside words** (`inline`, the default): the **TV is centred on the line of text, about a capital letter's height (0.75em), and the ears stick up above it**. Never centre the whole mark (ears and all) on the line: the TV would sit low. The component does this itself (1.42em tall, raised 0.3em), so it lines up the same in any text style; put it first in an `items-center` row with `gap-2`, in the text's colour. In a button it takes the place of the button's icon while it waits.
- **Above words** (`md`, 36px wide): centred over them, as on the import's intro while it imports.
- **Not for opening a page whose layout is known:** it shows its skeleton instead (see Loading skeletons). The editor's (`src/app/edit/[storyId]/loading.tsx`): the header under the colour bars (the title and its line, the tools), then the Script (the title page's and two scenes' rows, `surface` with a `bg-sunken` thumbnail, and their beats as `surface` bars beside the `control` rule); from `lg` beside it, the preview's 16:10 frame on `bg-sunken`, as wide as fits. "Opening the story…" for screen readers.

### Loading skeletons

Built: **`Bone`** (`src/components/ui/Bone.tsx`) — `className`. A grey stand-in for text or a control: a `surface` block, `radius-sm` unless given its own corners (a round button's), pulsing gently (`animate-pulse`; still with reduced motion), sized as what it stands for. A page whose layout is known shows itself in grey while it loads (its `loading.tsx`), each piece where it'll be, so the page fills in without a jump; words that never change (a page heading) stay real. Screen readers hear one status line. The editor (see TuningMark) and **Your stories** (`src/app/stories/loading.tsx`, "Loading your stories…"): the colour bars, **Your stories**, a count-line bone and a round account bone; the link field and New and Word (side by side from `sm`); the All · Live · Drafts tray; and six cards (16:10, `radius-md`, `border` on `bg-sunken`, a title and a byline bone bottom left), in the page's grid. Not on the reader or the embed (a story's first look is its cover) or on quick pages.

**Where:** waits that take seconds. Reading a link, a Word file or a Riff piece (the status line under the link field, and Riff's receive page); importing (above the counts on the intro; Bring it all in's Text step with no words); Write it here's "Starting…"; Photo Check's "Matching…"; Photos and Place adding photos; the editor's drop note ("SWAPPING IN 2 OF 5…") and the photo sheet's "Adding 2 of 5…". **Not** for quick ones (autosave's SAVING…, Publish, Delete, Finding a song): a mark that shows for a moment reads as a flicker.

### Site icons and share image

Rendered to files from the board, once:
- **Favicon:** `src/app/icon.svg` (32 grid, rounded, the white mark on `bg`, centred) and `src/app/favicon.ico` (16, 32 and 48px, from the same drawing).
- **Apple touch icon:** `src/app/apple-icon.png`, 180px, square (iOS rounds it): the colour mark on `bg`, centred, no strip.
- **Web app manifest:** `src/app/manifest.ts` (Antenna, standalone, `bg` as background and theme colour) with `public/icon-192.png` and `icon-512.png` (rounded, the colour mark centred, no strip) and `icon-maskable-512.png` (the colour mark smaller, full bleed, for Android's circle).
- **Share image:** `src/app/opengraph-image.png`, 1200 × 630: the colour bars along the top, the white mark, "Pages worth *watching.*" in Gloock (as outlines). Under it the title is simply **Antenna**, with the tagline as the description (`layout.tsx`: Open Graph and a large Twitter card). A Live story's own preview replaces it on its page.

To change one, redraw it on the board and render it again (the SVGs rendered with headless Chrome, which draws the colour border's dashes; the share image's mark composited with `sharp`); nothing draws them at runtime.

### Terms & Privacy

Built: `src/app/terms/page.tsx` (`/privacy` redirects to its `#privacy` half). One plain-language page adapted from Riff's: the colour bars, the wordmark (home), **Terms & Privacy** (`display-page`) and the date (`label`, `ink-faint`), then sections with `display-title` headings and `essay` text in `ink-soft`, in a 672px column. Privacy first (what we collect, bringing a story in, what's public, music, where it's stored, cookies and analytics, emails, deleting your data: stories from their ⋯, the whole account from the account sheet), then the terms (your stories are yours, be cool, the fine print), and the contact address. Linked from sign up ("By creating an account, you agree to the Terms & Privacy.", `ui-small`, `ink-faint`; on sign in, the link alone) and the landing footer (**TERMS & PRIVACY**, its only link). Keep it true to what the app does: when that changes (a new service, emails, account deletion), update the page and its date.

### Not found and errors

Built: `src/app/not-found.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx`. The colour bars, then a narrow column (448px) lifted a little above centre: the wordmark (home), a `display-page` heading and one `ui-body` `ink-muted` line, then the way out.
- **Not found** (a wrong link, a story that isn't Live; status 404): **Nothing on this channel** / "This page doesn't exist, or the story isn't Live." · **Go home** (primary, page size).
- **Error** (a page broke while showing): **No signal** / "Something went wrong showing this page. Try again, or head home." · **Try again** (primary: re-renders the page) and **Go home** (secondary).
- **No signal** (Not found and Error, `NoSignal`): behind the page, faint scanlines (an `ink` line at 3% every 3px) and a lighter band (`ink` 5%, a quarter of the screen tall) rolling down every 7 s, the cover player's look, quieter; the wordmark's ears tune and never settle (`Wordmark` `tuning`). The band stops with reduced motion; the content sits above it all.
- **Global error** (the site's own frame failed): the same words in plain HTML in the site's colours, since its styles and fonts may not have loaded.

### Sign in

Built: `src/app/login/page.tsx`, on **`AuthSplit`** (`src/components/landing/AuthSplit.tsx`), the split screen it shares with the Riff receive page: the picture side (half the screen on desktop; a `28svh` band on phones) with the colour bars along its top, and the logo at the top of a `max-w-sm` column (on phones too, on the dark, not over the picture), gaps `4` / `6`, padding `8` / `12` (`6` at the bottom on phones); on phones the column starts at the top, under the picture, rather than floating in the middle. A page with a control in the column's top left corner (`corner`: the receive page's back) starts its column lower on phones (`space-20`), on every step, so the logo never sits under the control. Change the layout there, never in one page. Split on desktop: **`LoginTv`** (`src/components/landing/LoginTv.tsx`) fills the left half, the colour bars along the top: a photo of an old CRT TV by a lamp (`public/login/tv.jpg`, Unsplash, 2400 × 1600) cropped to cover at 115% (zoomed in), centred on the whole TV as far as the photo allows, with the landing phone's story playing on its glass (`StoryScreen` in the reader's **desktop** layout, `layout="desktop"`: desktop text places, scrim and wide beat type, laid out at 1024 × 803, the glass's shape; Scroll scenes are desktop columns, the first on the right, the next on the left, alternating; without progress bars or song note; rounded corners, the tube's dark edges an inset `scrim` shadow); the form on the right (up to 384px): the wordmark (home), **Welcome back** or **Create your account** (`display-page`), a **Sign in · Create account** switch (links on a `surface-alt` track, the chosen one on `control`, keeping `?next=`), the fields (`inputClasses`, `label` captions; the username hint "Your stories live at antenna.page/username" in `ui-small`, `ink-faint`), and **Sign in** / **Create account** (primary, page size). On phones the TV is a short band (28% of the screen, at least 176px) so the whole form and its button fit on one screen without scrolling: the whole TV set to the right (the photo 180% of the band's height, so its antenna shows), the wordmark at the top of the form below it (`space-6` to the heading, as on desktop), the form with tighter spacing (`space-4` between its parts, `space-8` above, `space-6` below). Errors and messages in one `ui-small` line. The actions (`signIn`, `signUp`) are unchanged. The photographer is credited on the photo, barely there: "Photo: Friedrich Victoria" (`label-small`, `ink` at 35%, bottom left, desktop only).

**Password reset**, on the same split: **Forgot password?** (a `ui-small` `ink-faint` underlined link, right-aligned under the Password field; on the Riff page's Welcome back, a button with the same look) opens **Reset your password** (`?mode=reset`): a `ui-body` `ink-muted` line, Email, **Send link** (page Button), **Back to sign in**. Sent, it says the same whether or not there's an account. The email's link (`/auth/callback`, `src/lib/passwordReset.ts`) signs them in and lands on **Set a new password** (`?mode=new`: New password, **Save password**), then goes on to `next` (Your stories, or back to the piece from Riff, within the hour its place is kept). Set a new password opens only for 15 minutes after the link (a marker cookie the callback sets), so a signed-in session alone can't change a password. The reset email's template links with a `token_hash`, so it works on any device. A link that ran out lands on Reset your password with a line saying so, keeping `next`.

### Receive page (from Riff)

Built: `src/integrations/riff/receive/` (`ReceivePage.tsx` and `ReceiveRiff.tsx`; the route is `src/app/import/riff/page.tsx`), where a writer lands from Riff's "Make an Antenna edition". **The same `AuthSplit` as Sign in**: same sizes, spacing and logo places (the logo is the **antenna × Riff** lockup, `AntennaRiffWordmark` in `src/integrations/riff/RiffWordmark.tsx`: Antenna's `Wordmark`, a `ui-body` × in `ink-muted`, then Riff's real logo, from Riff's `riff_logo.svg` as a 9 KB PNG at 3× in `public/brand/riff-logo.png`, and "Riff" in Playfair Display Black Italic, loaded only here). The picture side is **their piece**: its first photo (from Riff's storage, resized like Antenna's photos and loaded first), kept bright: a light `bg-sunken` 15% veil, darker only behind the title (a radial `bg-sunken` 65% fading out by 70%), with its title and "by …" (`ui-body`) centred like a Riff cover (`display-page` on phones, `display-cover` on desktop). The column, first for everyone: **Turn your piece into a moving Story** (`display-page`), three lines on what happens (`ui-body`, `ink-soft`, each after an `accent` ▸), and **Make it** (primary, page size). Signed in as the piece's author, Make it opens the import. Otherwise the column turns to the account step, with a back icon (‹, `ink-muted`, 44px) in the dark side's top left corner (on phones above the logo: the column starts lower on this page, on every step): **Welcome back** (an account with that email: the email as text, not a field, since it's Riff's; and the password), **Create your account** (new: the email as text, a username they choose, a password, the Terms line), or **Switch account** (signed in as someone else). Every account button says **Continue**, and once they're in, the import opens by itself: no second Make it. Problems (link run out, piece not found, Riff unreachable) take the heading's place with one line on what to do. Make it opens the import's steps from the piece, starting at Text Match.

### Your stories

Built: `src/app/stories/page.tsx`, the writer's home, from the Claude Design "Broadcast · Your motions" mock-up. The colour bars across the top, then a column up to 1152px wide:
- **Header:** **Your stories** (`display-page`) over a counts line (`label`, `ink-muted`: `3 DRAFTS`, or `1 LIVE · 2 DRAFTS`), and **`AccountButton`** on the right (`src/components/stories/AccountButton.tsx`): a 40px round chip (`surface`, `control` border) with the writer's initial, opening a `Sheet` (their name, `@USERNAME`, email, **Sign out**, and a quiet **Delete account** link, `ui-small`, `ink-faint`, underlined). Delete account opens below a hairline: what goes ("This deletes your account and every story in it, Live ones too, with all their photos. It can't be undone.", `ui-body`, `ink`), **Type <username> to confirm** (the input, focused), then **Cancel** (secondary) and **Delete account** (primary, `TrashIcon`; disabled until the username matches; "Deleting…"). It deletes the sign-in account (the database follows by cascade) and each story's photo folder (`deleteAccountData()`, `src/lib/account.ts`), signs out and goes home.
- **Bring a story in:** `NewStory` right on the page, full width (lined up with the card grid): the link field, then its buttons (side by side with it from `sm`, under it on phones), the reading status under them, errors in one line. The buttons follow the field: empty (or not yet a web address), **New** (secondary, `PencilIcon`: the New story sheet, Write it here or Bring it all in, see New story) and **Word** (secondary, `UploadIcon`: a Word file), both outlined so the field leads; the field's edge is brighter than other inputs' (`ink-faint`, not `border-strong`; `accent` still only on focus), sharing the width on phones; holding a link (`http(s)://` and a domain), the two give way to **Import story** (primary). The steps open from there.
- **Stories**, newest edit first: one per row on phones, 2 across from `md`, 3 from `lg` (24px apart), each a **`StoryCard`** (`src/components/stories/StoryCard.tsx`):
  - **The title page in miniature** (16:10, `radius-md`, a hairline `border` that turns `border-strong` on hover, so dark covers don't melt into the page; on hover, desktop only, the colour bars shoot across its bottom edge, left to right in 500 ms, ease-out, and slide back out on leave (`ColorBars`, clipped; at once with reduced motion)): the cover photo cropped at its focal point; darkened from the bottom (`scrim`/70 to `scrim`/5) and deepest in the bottom-left corner behind the title (a radial `scrim` wash, 70% at the corner fading out by three quarters of the way across); the title (`display-title`, three lines at most) and "by …" (`ui-small`, `ink-soft`) bottom left, with `text-shadow-beat`. On hover it drifts in slowly (to 105% over 4s, from the focal point; none with reduced motion). The whole card opens the live story once it's Live (as readers see it), or the editor for a draft. A story with no photo shows a quiet `PhotoIcon` (`ink-faint`) in the middle.
  - **On the photo, nothing under it:** a **Live** story's red dot top left, **alone** (a draft, the usual state, carries no mark): the `live` dot (8px) on a small dark circle (28px, `bg`/70 with blur) so it reads on any photo, its glow pulsing slowly (a `live` halo growing to 2.6× and fading, 2.2 s, `live-pulse` in `globals.css`; a still faint halo with reduced motion), with "Live" for screen readers and as a tooltip. **The one exception** to StatusDot's never-alone rule: the grid reads as covers, and the dot's meaning is taught right above it (the Live filter, the header's count), and **⋯** top right (a 36px round `bg`/70 chip, `MoreIcon`), beside the card's link rather than inside it. The mode, scenes and songs live in the story, not on its card; when it was edited is in the ⋯ sheet.
  - **⋯** opens **`StoryActions`** (`src/components/stories/StoryActions.tsx`), a `Sheet` titled with the story (eyebrow `DRAFT · EDITED 2H AGO`): **Edit** (primary), then for a Live story **Copy link** ("Copied" for a moment) and **Unpublish**, for a draft **Preview** (the reader) and **Publish…** (the editor's Publish sheet), and **Delete story** (`RemoveButton`, note "Its photos and words are deleted. This can't be undone.").
- **First visit** (no stories): the bring-in is the page, centred up to 576px: **Bring your first story in** (`display-cover`), one line ("Paste a link or start from scratch."; the field itself says which links), and `NewStory` larger (52px field and page-size button), up to 576px.
- **Delete** (`deleteStory`, `src/app/stories/actions.ts`): the owner's story row (its scenes, beats and photo rows cascade), then its `stories/<id>/` storage folder (`removeStoryFolder`); seed photos elsewhere are kept.
- **All · Live · Drafts:** once anything is live, tabs under the bring-in (links, `?show=live`, on a `surface-alt` track; the chosen one on `control`; Live with a 6px `live` dot).

### Publish

Built: `src/components/editor/PublishSheet.tsx` (actions `publishStory`, `unpublishStory`, `isSlugFree` in `src/app/edit/[storyId]/actions.ts`; link rules in `src/lib/story/slug.ts`).
- **The link** (`antenna.page/<username>/<slug>`): while a story has never been published, it follows the title on every save (`slugFrom`, made unique among the writer's stories with -2, -3…). At the first publish it locks for good (`publishedAt` set): renames and unpublishing never move it, so a shared link never breaks.
- **The editor's header:** **Publish** (primary, compact; once live, a `LIVE` chip: `StatusDot` in a `control`-bordered 36px pill), both opening the sheet. On desktop it's last, on the far right after Play. On phones and tablets the header is back, the title and **☰** (`MenuIcon`, ✕ while open): it drops down a row under the header (solid `bg`, `border` below, `shadow-float`) of icons over `label-small` captions, spread across: **STORY VIEW** (when offered), **PREVIEW**, **SETTINGS** and **PUBLISH** (`PublishIcon`; once live, a `live` dot and **LIVE**). A choice, a press outside the header or Escape closes it. Your stories' ⋯ → **Publish…** opens the editor with the sheet up (`?publish`).
- **For a draft:**
  - **Link** (`label`): the site and username (`ui-small`, `ink-faint`) before an editable name (`inputClasses`), lowercase letters, numbers and hyphens, checked as it's typed ("That link is taken by another of your stories."). The title's link is offered first, or its next free -2, -3….
  - One line (`ui-small`, `ink-muted`): "Once it's live, this link won't change."
  - **Publish** (primary). It waits for every change to be saved ("Saving your changes…"). A story with no scenes shows "Add a photo first." instead.
  - Published before: the link read-only, "It was published before, so it keeps this link.", **Publish again**.
- **Once live** (title **Live**): `StatusDot` LIVE, the link (`ui-body`), **Copy link** (primary; where it's pasted, the share preview brings the picture). A story from a Riff piece (its `sourceUrl` on this environment's Riff) leads with **Add to your Riff piece** (primary: asks the server for Riff's signed link, then opens it; Riff adds the story to the piece and opens the piece; "Riff's link couldn't be made. Try again." if not), Copy link then secondary. Then **Unpublish** (`RemoveButton`, note "The link stops working until you publish again."). Confirmations in one `ui-small` line: "It's live.", "Link copied".
- Publishing and unpublishing don't count as edits: the story's `updatedAt` is kept, so the editor's next autosave isn't mistaken for a conflict.

### Share preview

Built: `src/app/[username]/[slug]/opengraph-image.tsx` (1200 × 630 JPEG), with the page's Open Graph and Twitter tags (`generateMetadata`; absolute links from `siteUrl()`, `src/lib/site.ts`). For Live stories only: **a still of the cover player** (`MovingCover`), so a pasted link (Substack, iMessage, Slack, X; anywhere that can't run the live embed) looks like the embed and opens the story. The cover photo cropped to 1200 × 630 around its focal point, under the player's scanlines, vignette and darkening from the top and bottom; **READ WITH** (IBM Plex Mono, `ink-soft`) and the white mark **top left** (the mark's top 48px in, its TV level with the label); the **play button** in the middle (120px, `bg-sunken` 55%, a 3px `ink` 60% ring); the first song's **art** bottom right (128px, rounded), when there is one; the **colour bars** along the bottom (8px). **No title:** the link's own card (Substack, iMessage, Slack) shows it under the image. About twice the player's wide-frame sizes, 48px from the edges. Effects drawn with `sharp`; READ WITH with `next/og` in IBM Plex Mono Medium, shipped with the route (`src/assets/fonts/`, OFL; `next.config.ts` traces it in), drawn while the cover is fetched. If the label can't be drawn, the card goes with the mark alone, top left; the photo is turned upright first (a camera's rotation). A JPEG (quality 82, about 65KB). A draft, a story without a cover, or an unknown link gets the site's share image (`src/app/opengraph-image.png`). Stories stay `noindex` during the pilot: shared links unfurl, search engines don't list them.

### New story

Built: `src/components/import/NewStory.tsx`, right on Your stories (see Your stories), with two ways to import and one to start from scratch (below):
- **A link:** a field ("Paste a link", `inputClasses`; while it's empty, the marks of what it takes at its right edge, **`LinkSources`** in `src/components/import/LinkSources.tsx`: Google Docs, Substack and Riff in their own brand colours (the only place other brands' colours appear: Google Docs blue `#4285F4` with a `#A1C2FA` fold, Substack orange `#FF6719`, Riff's logo as it is), 16px, 10px apart, named for screen readers as the field's description) and **Import story** (primary, shown once the field holds a link). The server fetches the page (`fetchPage`); it's read on the device (`readLink()`, `src/lib/import/link.ts`). A Google Doc shared as "anyone with the link" comes as its plain mobile view (the HTML export packs its photos into the page, too big to pass on), its photos fetched one by one at the size Google keeps (`=s0`, up to 2048px: far bigger than a .docx download's); a Substack post as its body, without captions, subscribe buttons or other furniture. Each photo is fetched by the server (`fetchPhoto`) at full size (Substack's original upload) and shrunk to 2048px when bigger. Nothing is stored until Import. Below the buttons, a `ui-small` `ink-muted` status line: "Reading the page…", then "Getting photos 3 of 12…". Errors in one line (`ui-small`, `ink`): an unshared doc ("This doc isn't shared yet. In Google Docs: Share → Anyone with the link, then try again."), any other link ("Paste a Google Docs, Substack or Riff link."), nothing there, no words. A paid post imports its free part, and the counts line says `FREE PART ONLY`. **A Riff link** (`/read/`, `/p/` or `/write/` on this environment's Riff) brings the writer's own piece from Riff's export, never its page (Riff builds it in the browser): only for its author (the signed-in writer's email must be the piece's author's), else "Only the piece's author can bring it over. Sign in to Antenna with your Riff email." It goes through the import's steps like any link (Riff's title), the piece's cover becomes the story's, and the draft keeps the piece's link, so the Publish sheet offers "Add to your Riff piece".
- **A Word file**, the fallback: **Word** (beside the empty link field, with `UploadIcon`) opens a `.docx` picker; `readDocx()` (`src/lib/import/docx.ts`, mammoth) reads it on the device ("Reading the document…"). It's tucked away because a Word file's photos come out compressed; a doc's link brings most of them at full size. It's read on the device, never uploaded: `readDocx()` (`src/lib/import/docx.ts`, mammoth).

Every source gives the same `ImportSource` (`src/lib/import/source.ts`: blocks, photos, its own name for the story); one walker (`htmlToBlocks`) reads any of their HTML, keeping words and photos in order (and italic and bold, as markers: see Bold and italic), and `pairScenes()` (`src/lib/import/scenes.ts`, the import pipeline's one parser) makes the scenes, one paragraph per beat, with headings as heading beats. The engine (`useImport`) is the same for every source. Text before or after a photo is suggested from the shape: a source that opens with a photo pairs words after their photos. **Front matter** (`markFrontMatter()`): the short lines at the very top, before the first real paragraph (up to 8 words with no sentence ending, or a date or part marker), only when real writing follows within a few lines, so a poem's short lines are left alone. Dates and markers ("March 14, 2024", "Chapter 1") become heading beats: kept, but not the first paragraph. Without a Title-styled line in Word, the first other line becomes the title (and leaves the words) only when it matches the source's name for the story (the file's name, a page's headline), or a date or marker sits right next to it; otherwise it stays an ordinary paragraph, so a poem's first line is never lost, and the title is the source's name. Titles are cut to 200 characters. Words and photos within one Word paragraph keep their order. A document with no photos stays in the sheet (`NO PHOTOS · 5 BEATS`, **Upload photo**): the first photo carries every word, and any others come in as new scenes.

Once the source is read comes the **Intro**, then (on **Review import**) up to two full-screen steps, one decision each: **Photo Check · Text Match**, and **only the ones with a question to ask** (`NewStory`'s `flow`, decided when the source is read): Photo Check when photos may look soft, Text Match only when the pairing isn't sure (`guessPairing`; rare). The last one's button is **Import**, and the import's progress plays over the cover, on the intro. **Every number below lives in `GUESS`** (`src/lib/import/guess.ts`), each with its reason: tune there, not in the guessers. **The mode is never asked** in an import: it's guessed (`guessMode()`, below) and changed, if need be, in the editor's story settings. **Nor is Slide's pace** (`guessPace()`, `src/lib/import/scenes.ts`; Bring it all in too): Typer when beats are short (a one-liner types in about a second and reads as it's written), Beat when they run long (a 60-word beat takes 4 to 5 seconds to type, and the reader waits on the cursor). Each beat is measured by its longest line, so verse (short lines in one beat) counts as short. Leans: the typical prose beat (the median of beats of 13 words or more, as for the mode: 20 words or fewer +2, up to 35 +1, 36 to 50 0, up to 70 −1, over 70 −2), one-liners (12 words or fewer: half the beats or more +1) and long beats (over 60 words: a quarter or more −1). Typer at 0 or above (the default wins a tie). One pace for the story (no per-scene overrides); auto-play stays on. At best (sharp photos, a sure pairing) that's the intro's **Start editing**: one tap. **The cover** is the source's own (a Riff piece's), else the first photo, as the writer opened with it, even if it may look soft (the script marks it; dropping its original fixes it). Only when it's far too small (under 800px on its long side) does another stand in: the first sharp landscape photo (the title page shows on desktops too), else the first sharp one (`coverAt`, `src/lib/import/plan.ts`). There's no Begin Import step and no title to set: the import uses the source's title (edited later, in the editor); what came in is on the intro. Each step opens on a sensible default with its button ready. No originals is a fine answer: small photos import as they are. Score isn't a step: the editor's Score it row adds a song just as easily.

**Intro** (`ImportIntro.tsx`), for every import (a link, Word, a Riff piece) once the source is read and before the steps, and for Bring it all in after Place (or Text): the wow moment. Feedback was that Import read as "finish" before any editing, so this screen only helps the writer choose: review now, or straight to the editor.
- **The story's cover**, full screen and drifting as on the reader's title page (`ScenePhoto`, `slideDriftMinMs` to `slideDriftScale`; still with reduced motion), darkened as the reader's title page is (`Scrim` at `DEFAULT_SCRIM`, shaped for words in the middle on both screens; a photo's brightness is only measured once stored, so the default strength), and a little more at the top, for back. No header, steps or colour bars: back sits top left as the reader's overlay button (44px, `bg`/50, blur, `radius-sm`): **Cancel import** (✕), or **Back** to the receive page for a Riff piece.
- **Over it**, centred in the 672px column on every screen (centre-aligned, buttons stacked at equal width on phones, side by side from `sm`), with the reader's text shadow: what came in (`label`, `ink-soft`, e.g. `9 PHOTOS · 41 BEATS`), the title (`display-cover`, three lines at most), and one line (`ui-body`, `ink-soft`): "Worth a look: 2 photos · text match" (only what applies: photos that may look soft, an unsure pairing; 16px below the title, 8px elsewhere), or "Looks ready." A dot leads the line, inline so it stays by the first word when it wraps: `attention` (yellow) when something's worth a look, `bar-green` when it looks ready; none while importing or after a failure.
- **Something's worth a look:** two `page` buttons, **Review import** (primary, first: the steps) and **Straight to editor** (secondary on the overlay's backing, `bg`/50 and blur: imports with the guesses, pairing and mode, and opens the editor).
- **All ready** (sharp photos, a sure pairing and a sure mode): one button, **Start editing**, which imports and opens the editor in that one tap.
- While importing, the line is the progress ("Adding photo 3 of 12…") and the button waits; a failure shows its message, with Try again or Back.
- Back from the first step returns here.

Every step has the same parts (`ImportScreen`), top to bottom:
1. **Header**, the editor's: colour bars; back (on the first step, **Back** to the intro); `NEW STORY` (`label-small`, `ink-muted`) over the story's title (`display-title`); on the right, the step's action, a primary `compact` button, a word alone like the editor's Publish: **Next** on every step before the last, then **Import** (Photo Check's or Text Match's, whichever is last; on the last step, looking through every photo doesn't import by itself).
2. **Progress**, centred: the steps this import shows (e.g. **PHOTO CHECK · TEXT MATCH**), each a 2px bar (`ink` up to and including this step, `control` after) over its name (`label-small`; this step in `ink`, the others `ink-faint`, `ink-muted` on hover). Each is a 44px-tall button to that step (not while matching or importing). With one step alone there's no bar. Back goes to the step before; from the first, to the intro.
3. **The band**, in the shared column (672px, centred, 16px sides): the step's heading (`display-page`), one line under it (`ui-body`, `ink-muted`), then its controls, up to 384px wide from `sm`. Controls carry no label of their own (the heading says it); a step's one choice is a `Segmented` with `tone="mode"`. With a stage below, a `border` line under the band.
4. **The body**, in the same column: a scrolling list (Photo Check, Text Match, Bring it all in's steps).

- **Photo Check** (`ImportPhotos.tsx`): the photos, judged by the writer. Sources often keep smaller copies (Word, Google Docs, Riff); keeping them is a fine choice, and swapping in originals is easy. Quality only: reordering and adding are structure and belong in Match, where the words show. **Not shown** when every photo is already full size.
  - The line says what the step is for, naming the source (`ImportSource.origin`): "This step checks how sharp your photos from Riff will look full screen." (Word, Google Docs, Substack likewise; no source: "your photos"). With nothing soft, it adds "They're all full size, so they're set." Which photos may look soft (`isSmall()`): soft full screen on phones *and* desktops: a phone fills by the photo's height (fine from about 1350px tall), a desktop by its width (fine from about 1280px wide). A photo sharp on one screen is only shaped against the other, so it isn't flagged.
  - **Check, then swap: the swap box.** WORTH A CHECK is one box (`radius-md`, padding 12px, 16px from `sm`): on computers a 1px dashed `border-strong` drop zone, on touch screens a plain card (1px `border`, no dashes: there's no dragging there). Inside: the heading, the photos, then **`AddPhotos`**: a line (computers: "Drop full-size photos or a folder here, or upload them. They'll swap in."; touch: "Have the full-size originals on your device? Upload them and they'll swap in."; `ui-body`, `ink-muted`) and one button, **Full-size photos** (secondary, `UploadIcon`, full width, many files from the photo library; "Matching…" while it works): the icon says upload, the label says what. Under it, inside the box, **Skip, keep these photos** (a quiet text link, `ui-small`, `ink-muted`, underlined, 44px tall, centred): the same as Next, a reminder that the step is optional. While files are dragged over the step, the box lights (`accent` border, `accent` at 10%) and shows **Drop to swap them in** (`display-page`) over `bg-sunken`/80. With nothing worth a check there's no box: under KEEPERS, "Have more photos? Add them and they'll wait in the editor for new scenes.", the same button labelled **More photos** and `OR DROP PHOTOS OR A FOLDER ANYWHERE HERE` (`label-small`, `ink-faint`, computers), and a drag lights the whole step instead. Originals swap in, and a full-size one dropped or uploaded here moves straight to KEEPERS (the writer supplied it, nothing left to decide; tap it for Old · New). A swap in the full-screen preview instead stays put until Keep, so it never moves out from under the writer mid-check. The rest are extras for the editor (a story told in Slide often wants more photos than the document had). The band's controls hold only what couldn't be read (`2 COULDN'T BE READ`, `1 LEFT OUT`).
  - **Drop anywhere** (computers, always): drops land anywhere on the step. Dragging files over it shows a full-screen overlay (inset 12px, a 2px dashed `accent` border, `bg-sunken` at 85%, above the step), the same on Photos and Place: with photos worth a check, **Drop to swap them in** (`display-page`) over "Full-size originals replace the photos worth a check."; otherwise **Drop your photos** over "They'll wait in the editor for new scenes." (`ui-body`, `ink-muted`). Files and whole folders (walked all the way down, `src/lib/import/drop.ts`), images only, up to 300; matched like any upload.
  - **Matching** (`src/lib/import/match.ts`): each file's 64-bit difference hash (a 9 × 8 grey grid, neighbours compared) against the document photos not yet swapped: the same shape within 8%, at most 12 bits apart, closest pairs first, one to one. A match at least as big swaps in (ORIGINAL); a smaller one is the same photo (ALREADY IN).
  - Three groups, each a `label` heading in `ink-muted` with its count (no warning colour): **WORTH A CHECK** first, the photos that may look soft; **KEEPERS**, the full-size photos and the ones kept as they are (a swapped-in original or a kept photo moves there); **NOT IN A SCENE YET** (the editor's name for them), added photos that matched none, with `THEY COME INTO THE EDITOR, READY FOR NEW SCENES` (`label-small`, `ink-faint`). WORTH A CHECK and KEEPERS are grids of 4:3 tiles (2 across, 3 from `sm`, 12px gaps, `radius-sm`). **Just the photo:** no size, no scene number and no buttons on the tiles (every action is in the preview), only `NEW` (`bg`/80 chip, `label-small`, `ink-muted`) top left on a photo added at Text Match. A swapped photo has no tag: being in KEEPERS says it. On hover (and keyboard focus) the photo zooms in a little, 105% over 300ms (none with reduced motion): it opens.
  - **NOT IN A SCENE YET**: smaller tiles (3 across, 4 from `sm`) with a 24px ✕ to leave one out. Imported into the story in no scene (the editor's **Not in a scene yet**, in the photo sheets), unless used here: tapped, **Use in place of** shows the photos (worth a check first) to swap it in for. A photo swapped out that the writer had added goes back to this group, so nothing added is lost.
  - **The flow:** open a photo worth a check, then Keep or Swap each in turn. A photo stays in WORTH A CHECK until it's kept (swapped or not), so the order holds while the writer looks; the preview walks through them, and once every one is kept the import moves on to Text Match by itself.
  - A tile opens its photo truly full screen, **`PhotoPreview`** (`src/components/import/PhotoPreview.tsx`, a native modal dialog on `bg-sunken`): the photo as the reader shows it (cover crop, the reader's base darkening), with everything floating over it. Top (over a `scrim`/60 fade): close; an 8px dot (`bar-green`: full size; `attention`: may look soft, named for screen readers) and the size (`label-small`, `ink-soft`; no scene number); and on computers a quiet **Phone · Desktop** switch (Desktop fills the window; Phone is a 390 × 844 screen at its real size, scaled down only to fit, never bigger). On a phone it's the phone screen only, filled: no switch. Previous / next (icon buttons, 44px, `bg`/80, over the sides; arrow keys, a swipe) through the photos of the group it was opened from, in the grid's order: WORTH A CHECK's, or KEEPERS' (never from one into the other). Bottom (over a `scrim`/70 fade): equal icon buttons (44px, square with 4px corners, `bg`/80, `ink`; the Button convention's icon button on a photo), each named under it (`label-small`, `ink-soft`): **Keep** (`CheckIcon`: it moves to KEEPERS and the next photo to decide opens; keeping the last one moves the import on to Text Match; not on a keeper, already decided, where closing is done: only Swap and Remove, and Keep comes back after a swap to choose Old or New), **Swap** (`SwapIcon`: any file in place of this photo, matched or not), **Remove** (`TrashIcon`; the first tap arms it, `ink` fill, with "Its words join the photo before it. Tap again to remove." above; not for the only photo). **After a swap:** an **Old · New** switch above (on New), and Keep keeps whichever is showing (Old puts the source's copy back; the file waits in NOT IN A SCENE YET). A full-size swap stays on screen for the payoff: the old copy wipes away left to right to the new (600ms, after 150ms; none with reduced motion), and only Old · New and Keep are left. A still-small swap keeps Swap and Remove too. Kept photos are held by the import (`NewStory`), so they stay kept going back and forth.
- **Text Match** (`ImportWords.tsx`): how the words go with the photos, and nothing else (no adding or reordering: scenes are edited one by one in the editor).
  - **Skipped when the import is sure** (`guessPairing()`, `src/lib/import/scenes.ts`). The two pairings only differ for words between two photos (words before the first photo and after the last go to it either way). The evidence is weighed: sure when they make the same scenes (one photo, or no words between photos); otherwise each pairing is scored for how **lopsided** it leaves the scenes (a photo with no words, or one taking two stretches of words with a photo between them). A photo without words beside another photo doesn't count: a run of photos (a gallery) leaves one without words either way. Two or more apart is sure; one apart is sure when the **document's shape** agrees; level, the shape decides, and is sure. The shape is votes: how it opens (a photo before any writing: words after their photos, 2 votes) and each heading right before a photo (1 vote for after). Captions are deliberately not used. Sure: it isn't in the import's steps at all. Not sure (one apart, the shape disagreeing): the step shows, on the less lopsided pairing.
  - The line: "How should we import your story? You can edit individual scenes later." Controls: **Text before photo · Text after photo** (words only, no icons; only when the document has photos), which re-pairs live, and `5 SCENES · 7 BEATS`.
  - Every scene as a card (`surface`, `radius-sm`): its photo (4:3, 128px; 160px from `sm`) beside `SC 01 · 3 BEATS` (`label`; `PHOTO ONLY` with no words) and its words (`ui-small`, three lines each; headings in `ink`, semibold). A scene of more than four beats shows its first two, `· · · 4 MORE · · ·` (`label-small`, `ink-faint`), then its last, so where it starts and ends is plain.
  - The rules live in one place, `planScenes()` (`src/lib/import/plan.ts`): a document photo's words from the pairing, a removed photo's words to the scene it joined, each scene's words in document order. Text Match, Mode and Import all read it.
- **The mode** is never asked (an import, or Bring it all in): no Choose Mode step. No title field in an import either: it uses the source's title (a document's own, or a page's headline), and the writer edits it later in the editor; what came in (`7 PHOTOS · 7 BEATS`, with a note such as `FREE PART ONLY`) is on the intro.
  - **The mode is guessed** (`guessMode()`, `src/lib/import/scenes.ts`) from the writing and its photos. Slide shows one paragraph at a time over a photo, so a paragraph must fit a phone's screen (a line holds about 5 words at the beat size: 60 words is about 12 lines, under half the screen; 100 is about 20 lines, the 70% the editor flags as a long beat), and every paragraph is a tap. **Sure Scroll**, whatever else: a quarter of the paragraphs or more over 100 words, over 100 taps, or a photo per 400 words or more. Otherwise each measure leans Slide (+) or Scroll (−): the **typical prose paragraph** (the median of paragraphs of 13 words or more, so captions, dates and one-liners don't drag it down: 50 words or fewer +2, up to 60 +1, up to 80 −1, over 80 −2), paragraphs over 100 words (over a tenth −1), **taps** (30 or fewer +1, up to 50 0, up to 80 −1, more −2), **length** (800 words or fewer +1, up to 1,500 0, more −1) and **words per photo** (100 or fewer +1: dense photos want their moment, and in Scroll they'd barely land; up to 200 0, more −1). A lean of 2 or more is sure. **Level:** past 50 taps Scroll (Slide starts to feel like work), else Slide. A long paragraph in Slide is never split for the writer: the editor flags it as a long beat, and they choose. The mode can be changed later in the editor's story settings.

**New story** (no doc or link): **New** (beside the empty link field, the same small secondary button on the first visit: the link stays the lead) opens a sheet, **New story**, with two ways to start, each a full-width row (an icon, then the name in `ui-heading` and one `ui-body` `ink-muted` line; at least 64px, `border` between, `control` on hover):
- **Write it here** (`PencilIcon`): "A blank story. Add photos and write scene by scene." One tap makes a draft titled **New Story** with no photos and no scenes (`createDraftStory`) and opens the editor ("Starting…" on the row meanwhile; a failure says so under the rows). See Editor → Empty story.
- **Bring it all in** (`FolderIcon`): "Drop your photos, paste your text, and match them up." The full-screen steps below.

**Bring it all in**: the full-screen steps **PHOTOS · TEXT · PLACE** (`ImportScreen`'s `steps`, `SCRATCH_STEPS`), one job each, on the import's engine (`useImport`: `startScratch`, `addScratchPhotos`, `setScratchText`, `placeScratchPhoto`; the layout in `scratchLayout()`, `src/lib/import/scratch.ts`), then the import's **Intro** (the cover, "Looks ready", **Start editing**; Back returns to Place, or Text with one photo). No Title or Mode step: the mode and pace are guessed from the words and photos (`guessMode`, `guessPace`), as for an import. Photos' back is **Cancel** (✕).
- **Photos** (`ScratchPhotos`): a drop zone (a `radius-md` card, dashed `border-strong` on computers with "Drop photos or a folder here, or add them." over the button; on touch screens no card, just the button) holding **Add photos** (secondary, several at once). Photos and whole folders dropped anywhere on the step come in too (`useFileDrop` and `src/lib/import/drop.ts`, shared with Photo Check: images only, up to 300; the step waits, as "Adding…", while a folder is read), with a "Drop your photos" overlay while dragging (never while adding). A drop with no photos says NO PHOTOS IN THAT DROP; one cut at the cap, THE FIRST 300 CAME IN. Then the photos in the order they came, 4:3 tiles with a ✕ chip and no tags (where they go is the Place step's job). No count (the photos show it); a line under the button only when one can't be read ("1 COULDN'T BE READ · TRY A JPEG OR PNG"). At least one photo to go on.
- **Text** (`ScratchText`): the story's **title** first (the input, placeholder "New Story", which it's called if left empty (an import with no title is "Untitled", as the editor names one); a single dropped folder's name fills it, until the writer types one: `droppedImages`' `folder`), then a text area in the input's look, growing with its words; one paragraph per beat (`textToBlocks`, `src/lib/import/text.ts`: blank lines always separate; each block between them is read three ways (`paragraphsOf`), **splitting when unsure** (a wrong split is one Merge in the editor; a wrong join buries paragraphs in one beat): **verse** first (all lines 12 words or fewer, most not ending a sentence) one beat with its lines kept, so a poem's run-on lines are never joined; **hard-wrapped prose** (email, Markdown, a wrapped .txt: every line but the last 40 to 100 characters and within a quarter of each other, most breaks mid-sentence; `looksWrapped`) joined back into one paragraph; **anything else**, each line its own paragraph (pasted writing with single breaks between paragraphs, dates, headings, dialogue)). The counts line ("5 BEATS"). Left empty it's skipped: "NO WORDS · SLIDE", and **Create story** builds it here as Slide, each photo a scene of its own in the order picked (no Place or intro; progress and Try again shown on the step). With one photo, Next skips Place (it holds every word).
- **Place** (`ScratchPlace`, "Place Photos"): the beats as `surface` cards (three lines each) down the column, the photos in a tray along the bottom (`PHOTOS`, 112px 4:3 tiles, scrolling sideways). More photos can come in here too, for when placing shows one's missing: an **ADD** tile at the end of the tray (112px 4:3, dashed `border-strong`, `PlusIcon` over `label-small`; "ADDING…" while they're read) and photos or folders dropped anywhere on the step ("Drop your photos", as on Photos). They lead the tray, newest first (about to be placed), before the photos brought on Photos; nothing placed moves. Drag a photo (dnd-kit, pointer or keyboard) into the space before a beat and a scene starts there; placed photos show their scene number (SC 01…) and a ✕ back to the tray. Or tap a photo (outlined in `accent`) and every space shows **Place here**. Spaces are thin lines until a photo is dragged or chosen, then dashed drop zones (`border-strong`; `accent` at 10% under the pointer); the space above the first beat always shows ("DRAG A PHOTO HERE TO START") and needs a photo for **Next** (the first scene, and the cover). The counts line: "2 OF 4 PLACED · THE REST WAIT IN THE EDITOR": photos left in the tray join the story in no scene (the editor photo sheet's Not in a scene yet). Several photos in one space play back to back, the first a photo-only scene. Each beat card has a ✕ (32px, `ink-faint`, "Remove this line") to trim a line on the spot (a chapter break, an old caption); the Text step then shows the trimmed text. **Photos stay with their words** whenever the text changes, here or back on Text (`remapPlacements()`, `alignParagraphs()` in `scratch.ts`: unchanged paragraphs line up as in a diff, an edited one is still itself when it shares enough words): a photo whose line was deleted moves to the next line and shows **MOVED** (bottom left, `attention`), worth a check; nothing else moves, and no alert.

### Adding photos, sections and songs (editor)

- **Photo sheets** (`PhotoSheet`, New scene and Swap photo) — lead with two secondary `tool` buttons side by side: **Upload photo** (`PlusIcon`) and **Choose existing** (only when scenes use photos; it shows or hides **In scenes**, filled `control` while open). Upload photo (several photos at once; "Adding 2 of 5…" while uploading). Below it, **Not in a scene yet**: the story's photos no scene uses (swapped out, or extras from a multi-add), newest first, hidden when there are none. Each has a small ✕ (24px round `bg`/80 chip, top-right) to delete it: tapping it arms the photo (darkened with `scrim`/60, a 44px `ink` `TrashIcon` centred on it, focused); tapping the trash can deletes, and a tap anywhere else (or Escape) cancels. No red: `live` is reserved for LIVE. The sheet only picks the photo: where the scene goes comes from how it opened. From the "+" under a beat it's titled **New scene from here**, with the opening words of the beat that starts it quoted under the title (`ui-body`, `ink-muted`, two lines at most); from the "+" under an item it's **Insert scene**. **In scenes** (legend in `ink-faint`) shows only after Choose existing: a photo can sit under more than one scene (back to back, it simply holds with no dissolve). In Swap photo, this scene's photo is marked Now. One photo added from the camera roll is used straight away (the scene is added or the photo swapped, and the sheet closes); several wait under Not in a scene yet to be picked; a file that can't be read is named in a `ui-small` `ink-muted` line.
- **`SongSetting`** (in the Song sheet) — a new song page asks for a link: a field with a secondary `tool` button, Find song (Finding… while it looks up); what couldn't be found is named underneath, and missing title or artist become fields. Once found, the song shows as the reader will see it: 160px art (`rounded-sm`, `shadow-float`), title (`ui-heading`), artist (`ui-body`, `ink-muted`), then Spotify and Apple Music as secondary `tool` link buttons to try it. **The Apple Music match** (from a Spotify link, `findAppleSong`): searched by the title without Spotify's version (an ending that reads as one: " - Remastered", " - Live at …", " - Radio Edit", a year; "Pt. 1 - The Beginning" is all title), again with the whole title if nothing by the artist comes back, names compared as letters and digits in any script, then ranked among the artist's songs: the same version, the same album, the plain song over extra tags, then the edition sharing the version (or the standard over a deluxe). One clear winner is used with no question; a tie, a version that changes the song (Live, Acoustic, an edit) not found, or only near misses, and **WHICH ONE ON APPLE MUSIC?** (`label`, `ink-muted`) offers up to four (until one is picked, the Apple button is a search, never a guess): full-width rows (`radius-md`, `border`, the current one `accent`), the title (`ui-body`) over "album · year" (`ui-small`, `ink-muted`); a tap picks it; "None of these: search for it" (`ui-small` underlined link) makes the button a search. Nothing by the artist: a search link, named underneath. Otherwise, for a song found from Spotify, "Change the Apple Music song" (the same link style; "Find it on Apple Music" while it's a search) offers the choices again (a song brought from Apple Music is the writer's exact pick there: no Change). What Find song said (the choices, the note) carries over to the new page's sheet, until a pick, closing it or moving to another page. From an Apple link, Spotify is always a search (no keyless way to find the track). No change field for the song itself: to change it, remove the page and add another.

- **Script order** — the script reads as the reader meets the story: a **TITLE PAGE** row first (cover thumbnail, story title; never moves, opens the Title page sheet: cover photo, with a `FocalIcon` button beside its label for the cover's focal point, and `TitlePositionPicker`), then, when the story doesn't open with a song, a dashed **Score it** row (`border-strong` dashed, `MusicIcon` and label centred, `label` in `ink-muted`; opens the new Song sheet), then the sequence of scenes, **SECTION** rows (label · title) and **SONG** rows (cover art, title · artist), all `SceneRow`s (`label` in place of the scene number; scenes are numbered among themselves). Section and Song rows drag like scenes and open their own sheets (`PageSheets.tsx`: label, title, title position, photo, Remove section; song, Remove song; a song page always sits on the photo before it, the cover for the first), removed with the same `RemoveButton` as scenes.
- **`AddAfter`** — a small round "+" (28px, `control` border, `ink-faint` icon, `ink` on hover) under every item, and under the title page only when the story doesn't open with a song (so a removed opening song can be put back). **Between beats:** one more "+" under the **selected beat** (the one with the cursor), never under a scene's last beat (the scene's own "+" is right below) and never under the others (too noisy); the scene's left line runs on past it. Its **Scene** takes the beats below into the new scene on the new photo; **Section** or **Song** goes between them, splitting the scene, and the beats below carry on after it on the same photo (`splitSceneAt`, only once the page is added, at the beat as it is then: closing the sheet changes nothing, and a section added in this session and left empty is dropped, joining the scene again: on phones when its sheet closes, in the desktop editor when the selection moves on; an older empty section is the writer's and stays. Removing a section or song that went between beats in this session, from its settings, joins the halves too). Tapped, it opens in place into three pills (`label` type, `border-strong`): **Scene · Section · Song**; a tap elsewhere or Escape closes it. Song isn't offered next to a song (no two in a row). Scene and Section pick a photo; a Song opens its sheet straight away, and the page is only added once Find song has found its song (closing first leaves nothing behind). A Section closed with no label or title is removed. An empty scene reads "Write a beat" like any blank beat (`script-beat`, `ink-faint`); tap it to write, or leave it and the photo holds on its own (a breather). Backspace in a blank beat removes it. No hint text: the conventions are the ones writers know from documents.

### Sheet

Built: `src/components/ui/Sheet.tsx` — `open`, `onClose`, `title` (Gloock `display-title`), `eyebrow` (a `label` line), children. A bottom sheet on `surface` with a `control` top border and `radius-md` top corners. A tall sheet rises to just below the page's header (the editor shares its header height as `--sheet-top`) and scrolls from there; elsewhere it leaves 12% of the screen showing. A native modal dialog: focus stays inside, Escape and a tap on the dimmed area close it. The dialog covers the screen and a plain box inside it does the scrolling (touch scrolling on the dialog element itself is unreliable on phones), so the sheet scrolls wherever the finger or pointer is, beside the phone-width sheet on desktop too. Used for scene settings (which open with the scene's photo shaped like the screen it previews (phone 9:16 at 60% width, centred; desktop 16:10 full width) and cropped around its focal point as the reader crops it, darkened live as the reader will draw it while the darkness slider moves, with the scene's first beat over it (up to three lines, in the story's font or the heading face, at the scene's text position for one screen, picked by a quiet Phone · Desktop `Segmented` with icons that starts on the screen in use and follows whichever position grid was changed last). That switch shares one row above the photo with **Swap photo** and **Focal point** as 44px icon buttons (`PhotoIcon`, `FocalIcon`) on the right), story settings, New scene, Swap photo and the focal point. Sheets opened from scene settings return to it when closed. **Inline:** inside a `SheetPanel` (the desktop editor's settings panel) a sheet renders as a plain section, `useSheetInline()` tells its contents.

### RemoveButton

Built: `src/components/ui/RemoveButton.tsx` — `label` ("Remove scene"), `confirmLabel` ("Remove scene 3"), `note`, `disabled`, `onRemove`. The one way things are removed, matching the photo picker's delete: a full-width secondary button; the first tap **arms** it (an `ink` primary button with `TrashIcon` and the confirm label, focused, with the `note` above in `ui-small` `ink-muted`, e.g. "Its text moves to scene 2."); a tap on the trash can removes; a press anywhere else (a capture `pointerdown`, as the photo picker does), tabbing away, or Escape cancels, leaving the sheet open. Safari doesn't focus a pressed button (a press inside a sheet focuses the sheet), so focus leaving for the sheet around it isn't a cancel, and the press focuses the button itself. While `disabled` (e.g. "Deleting…") it stays armed but a press does nothing, so the action never runs twice. No red: `live` is reserved for LIVE. Used for Remove scene, Remove section, Remove song and the import's Remove photo.

### Toolbar

Built: `src/components/ui/Toolbar.tsx` — `label`, `actions` (`label`, `icon`, `onClick`, `disabled`, `pressed`), `placement` (where it floats: centred at phone width by default; the desktop editor's Script column). Buttons don't take focus on press, so the beat keeps its cursor. Icons in `src/components/ui/icons.tsx`. 

The floating bar of beat tools at the bottom of the Script.

- Phone: `surface` at about 94% opacity over the photo, 1px `control` border, `radius-md`, `shadow-float`. Shown only while a beat is being edited. Three 48px-tall buttons, each an icon over a `label-small` caption: SPLIT, MERGE, HEADING (a toggle, `accent` while the beat is a heading), BOLD and ITALIC (`BoldIcon`, `ItalicIcon`; `accent` while the selection is in that style; greyed out for a heading, or when the story's font has no bold or italic; see Bold and italic). A new scene between beats is the "+" under the selected beat (`AddAfter`), where the gap is; Split first to break mid-beat. The scene's photo (swap, focal point) lives in its settings sheet, not here.
- Desktop: the same bar, 36px tall.
- Sits `space-3` from the screen edges and above the home indicator. **With the on-screen keyboard open** (phones), it rides 8px above the keyboard (`useKeyboardInset`, from the visual viewport: the keyboard slides over the page rather than shrinking it), so Split, Bold and the rest stay in reach while typing or selecting; the beat being written scrolls clear of both.
- Actions act on the active beat; scene settings live in the settings sheet, not here.

### Bold and italic

Built: `src/lib/story/inline.ts` (the one parser), `InlineText` (`src/components/story/InlineText.tsx`), `MarkedField` (`src/components/editor/MarkedField.tsx`).

- **Stored as markers in the beat's text:** `**bold**`, `*italic*`, so a beat stays a plain string (no schema). **A stretch of words is plain, bold or italic, never both.** Markdown-like: an opening marker is followed by a non-space and a closing one preceded by one, so "5 * 3" or a lone footnote "*" stay words; a marker that never closes is just asterisks; `\*` and `\\` are a literal asterisk and backslash. Read left to right, so touching stretches are clear (`**Hello***world*`: bold, then italic).
- **One reader and one writer** (`inlineRuns` / `write` in `inline.ts`): Bold, Italic, Split and imports change the words' looks and write the text back the same way (a styled stretch's edge spaces outside its markers; a writer's own asterisks left as typed unless they'd read as markers, then escaped), so the markers can't end up misread.
- **Toolbar BOLD and ITALIC** (and Cmd/Ctrl+B, Cmd/Ctrl+I in any beat field): selected words all in that style go back to plain; otherwise they take it (italic words pressed Bold become bold). A caret alone: inside a stretch in that style, all of it comes off; else the word at the caret. The same words stay selected; edge spaces stay outside the markers. The button is pressed (`accent`) while the selection is in its style; never both.
- **The Script shows the markers faintly** (`MarkedField`: the textarea over a copy of its text with the markers in `ink-faint`; same type, so the caret sits exactly; the copy carries `data-field-text`, so on iOS it gets the same 16px as the field, see Text fields on iOS), never the styling itself. Story view's edit fields too.
- **Readers and Story view show real bold (700) and italic** (`InlineText`): Slide types through it (the typer counts words, not markers: no pause on a marker), Scroll, the landing phone, the scene sample.
- **Counts and timing read the words** (`plainText`): word counts, auto-play holds, the typer, the 60-character warning, the photo sheet's quote, spoken labels.
- **Split** keeps a styled stretch styled on both sides (`splitMarked`); so does the import's cut of an over-long beat.
- **Imports keep emphasis:** `<em>`/`<i>`, `<strong>`/`<b>`, and spans styled italic or bold (inline, or by class as Google Docs' export does) become markers (bold where a source has both); the source's own asterisks stay asterisks; a story's title never carries markers. The import's previews (Text Match, Place) show the styling, not the markers.

### ColorBars

Built: `src/components/ui/ColorBars.tsx`.

The signature strip of seven TV colour bars, in equal widths, across the top edge of a screen.

- Order: `bar-white`, `bar-yellow`, `bar-cyan`, `bar-green`, `bar-magenta`, `bar-red`, `bar-blue`.
- **As progress** (`progress`, 0 to 1): while a link's photos come in ("Getting photos 3 of 12…", the longest wait: Your stories' own bars, covered at the top of the screen by a filling copy on `bg`) and while photos upload for an import, the bars light one by one, left to right, each filling across its own width (300 ms, ease-out) over a dim copy of itself (25%). On the intro, where there are no bars otherwise, they appear along the top while it imports; on Bring it all in's Text step, the header's bars show it (`ImportScreen` `progress`). Nowhere else.
- 3px tall on phone screens, 3–4px on desktop and the landing page (top and bottom).
- Full-bleed, edge to edge, above everything including the status area.
- Decorative: `aria-hidden`. It is the one place green, magenta and blue appear.
