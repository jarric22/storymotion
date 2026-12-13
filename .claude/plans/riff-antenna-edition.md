# Riff × Antenna: the Antenna edition

**Status:** planned, not started (written December 13, 2026). **TODO:** "Riff × Antenna edition" (Next). Supersedes the older "Riff link import" item and 10e's Riff note.

## The idea

A Riff piece rich in photos gets an **Antenna edition**: the same writing as a scored, cinematic story. The writer makes it from Riff in one click, shapes it in Antenna, and once it's Live it plays **inside the Riff piece**, in its own section below the title and byline and above the text. Readers watch the edition, then read and comment on the Riff piece as usual. The two stay linked.

## The flow

1. **Riff suggests it at publish.** In Riff's publish flow, when the piece fits, a quiet optional card: *"This piece would make a great Antenna edition. Watch it, then comment on the words."* Never blocks publishing; can be dismissed.
   - Starting rule (tune on real pieces): **at least 3 photos and no more than ~250 words per photo**, counted by Riff from the piece's content.
   - Once an edition exists, the card becomes "View your Antenna edition".
2. **One click: Make an Antenna edition.** Riff sends the writer to Antenna (e.g. `antenna.page/import/riff?ticket=…`) with a **short-lived signed handoff ticket**: piece id, author email, time, signature.
   - Signed in to Antenna with the same email (confirmed): straight into the import.
   - Not signed in: sign in, or sign up with the email filled in, then continue (the ticket survives the detour).
   - Signed in with a different email: a clear "this piece belongs to another account" message. Nobody can import someone else's piece.
3. **Lands on Text Match.** Antenna's server asks Riff's export route for the piece (signed), builds the `ImportSource`, and skips Begin Import (the title comes from Riff). Photo Check appears only if a photo is too small. Then Choose Mode, then the editor.
4. **Linked.** The story keeps the Riff piece's link in `sourceUrl` (already in the schema).
5. **Live → it shows in Riff.** Riff's piece page asks Antenna "is there a Live edition of this piece?" and, if so, shows the embed in the edition section. Unpublish or delete the edition and it disappears from Riff on its own.
6. **Readers watch, then comment** on the Riff piece. Comments, likes and the rest stay on Riff.

## The embed in Riff

Decided December 13, 2026: **a moving cover at rest, the live story only full screen** (page weight: readers who scroll past load one photo, not the reader).

- **At rest, in the piece:** Antenna's **cover player** (`/embed/<username>/<slug>/cover`, built from Claude Design → Antenna × Riff, option 1): the story's cover photo, breathing, under faint broadcast scanlines, a rolling band and a vignette; a round play button; its title top left; along the bottom over the colour bars, "Read with" and the Antenna mark, and a music note with the song's cover art (none: blank). No words of the story. One photo, none of the reader. Riff frames it full column width: near-square on phones (the mock-up: about 358 × 340), about 16:10 on desktop (e.g. 680 × 425; from 560px wide the cover's title, play button, "Read with" and art grow), 18px corners with the frame clipped round, `loading="lazy"` and lays its own transparent button over the frame (Riff can't see taps inside another site's frame). The full-screen story's end card says "Made with Antenna" (not linked). Tried and dropped along the way (in git history): an opening passage typing out over scene 1's photo (`openingPassage`), film and broadcast looks, TV static.
- **The tap opens the story from its very start** (title page and all): nothing is skipped; the opening is only the cover's stand-in.
- **One tap: full screen, on the Riff page.** Riff opens a full-screen layer over the piece and loads the embed into it; the story starts on the same title page, so the poster hands over with barely a seam. The address stays the Riff piece. Close returns to the same spot. On desktop and Android Riff may also request browser full screen; iPhone Safari only fills the page. The browser's back button should close the layer, not leave the piece.
- **Layout follows the layer, not the device:** a phone plays the phone layout, desktop the desktop layout (768px and up).
- **Nothing plays inline**, so Scroll needs no special case.
- **Email and Word export** can't run it: a link with the cover image instead.

## Why Antenna holds the link (no Riff schema change)

Storing "this piece's edition" in Riff would need a Riff schema change (Kyle approves those). Instead Antenna already records each story's source, and answers a small lookup:

- `GET antenna.page/api/riff/edition?piece=<id>` (signed by Riff) → the Live edition's embed URL, or nothing.
- Riff calls it when rendering a piece and caches the answer for a few minutes.
- The same lookup drives the publish card ("Make" vs "View your Antenna edition").

Riff needs **code only**; Jarric can approve it, Kyle releases it.

## What to build

### 0. Settings (before any code)
- **`RIFF_ANTENNA_SECRET`**: one long random string, the same value in both apps' Vercel environment variables (Production and Preview/staging). Never in code, the repo or the browser. Antenna can set its own; **Riff's needs Kyle** (the live Riff deploys from his Vercel account) or Jarric being added to that Vercel team. Share the value privately (password manager), not in chat history.
- Supabase email confirmation on in Antenna: ✅ done (dev and prod).

### 1. Antenna: embed page ✅ (December 13, 2026)
- Built: `src/app/embed/[username]/[slug]/page.tsx`, the reader as is. "embed" and "import" are reserved usernames.
- No "Open in Antenna" link in Riff's embed (decided December 13): readers stay on Riff for the comments. A version was built and reverted (commit `f199b16`); bring it back for the wider embed (10e), where sending readers to Antenna fits.
- Allowed framers: production `https://letsriff.app`, `https://www.letsriff.app`; previews and dev `https://staging.letsriff.app`, `http://localhost:*`.
- **For Riff's iframe:** `allow="autoplay; fullscreen"`; if sandboxed, `allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox` (song links open new tabs). Riff's full-screen button just resizes the iframe: the page fills whatever box it's given.
- `/embed/<username>/<slug>`: the reader without Antenna's page chrome, compact, "Open in Antenna" in a corner; Live stories only (404 otherwise).
- Framing allowed for Riff's domains only (`Content-Security-Policy: frame-ancestors` on the embed route); everywhere else keeps today's behaviour.
- Later (the wider 10e): an embed code in the Publish sheet, oEmbed for WordPress/Ghost/Notion, any site allowed.

### 2. Riff: export route and handoff ticket
- **Export:** a server-only route (e.g. `/api/antenna/piece`), reachable without a Riff session (exempt it in Riff's middleware; the signature protects it). Checks the HMAC signature, freshness (a few minutes), the piece, and that the author's `User.email` matches with `emailVerified` set. Returns title, subtitle, the body as HTML (reuse Riff's Tiptap → HTML), photos in order (full-size URLs) and the cover. Any failure answers a plain no, without saying whether the piece exists.
- **Handoff ticket:** the "Make an Antenna edition" button signs piece id + author email + time with the secret and opens Antenna's import address.

### 3. Antenna: handoff import and edition lookup
- **Import address** (e.g. `/import/riff`): verify the ticket (signature, freshness), require a signed-in user whose **confirmed** email matches; otherwise sign in/up with the email prefilled and return here. Then fetch the piece from Riff's export route (signed), turn it into an `ImportSource`, and open the import flow on Text Match (Photo Check only when needed).
- **Photo allowlist:** add Riff's Supabase storage public `images/` path only (photos are copied into Antenna's storage, never hotlinked).
- **Errors:** different account; confirm your email; couldn't reach Riff; piece not found.
- **Edition lookup:** `GET /api/riff/edition?piece=<id>` (signed request): the Live story whose `sourceUrl` is that Riff piece → its embed URL and its moving cover URL. For places that can't run anything (email, Word export), the existing share image. Consider an index on `sourceUrl` (schema change: Jarric approves).

### 4. Riff: suggestion, button and edition section
- Publish flow card (the ratio rule above), dismissible.
- The edition section on the piece page, public page and magazine: below title/byline, above the text, the embed with full screen; hidden when the lookup says none.
- The editor recognises a pasted Antenna link too (same card), for pieces linked by hand.

**Order:** 1 → 2 + 3 together (each needs the other to test; use Riff staging/preview with the secret) → 4.

## Decisions still open

1. **Privacy mismatch.** Decided for now (December 13): no restriction; the edition is reached through the Riff piece. Revisit with real pieces. A Live Antenna story is public, but a Riff piece can be a draft, private or members-only. Options: (a) offer the edition only for **public** Riff pieces (simplest; recommended to start); (b) add an **unlisted** status to Antenna, viewable only through the Riff embed and by link, not on the profile (Antenna schema change).
2. **Edits after the edition.** Nothing automatic to start; Riff may show "your piece changed since the edition". Re-syncing automatically would overwrite Antenna edits.
3. **Who sees the suggestion.** The author, at publish; maybe also on older published pieces.
4. **The ratio rule.** 3+ photos, ≤ ~250 words per photo is a guess; check it against real Riff pieces.

## Done when

- A public Riff piece with photos shows the suggestion at publish; one click lands the author on Antenna's Text Match with the piece's words and photos.
- A different Antenna account is refused clearly; a signed-out writer signs in and continues.
- Publishing the edition makes it appear in the Riff piece's edition section, playable inline and full screen, with the song after a tap; unpublishing removes it.
- Comments on the Riff piece are unaffected.
