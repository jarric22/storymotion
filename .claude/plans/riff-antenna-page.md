# Riff × Antenna: the Antenna edition

**Status:** steps 1 and 3 built on Antenna (1 merged; 3 on `feature/riff-import`, tested locally against Riff's `feature/create-antenna`, December 13, 2026). Riff: 1.5 and 2 built on Riff's branch; `?antenna=` handling and step 4 to do. **Riff links in Antenna's link bar** (`feature/riff-link-import`): an author pastes their own piece's link; Antenna asks the same export with the signed-in writer's email (author only; no Riff change), then Begin Import like any link. **TODO:** "Riff × Antenna edition" (Next). Supersedes the older "Riff link import" item and 10e's Riff note.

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

- **At rest, in the piece:** Antenna's **cover player** (`/embed/<username>/<slug>/cover`, built from Claude Design → Antenna × Riff, option 1): the story's cover photo, breathing, under faint broadcast scanlines, a rolling band and a vignette; a round play button; its title top left; along the bottom over the colour bars, "Read with" and the Antenna mark, and the song's cover art (none: blank). No words of the story. One photo, none of the reader. Riff frames it full column width: 16:9 on phones and desktop (e.g. 358 × 201 on a phone; Riff's 680px column: 680 × 383; from 560px wide the cover's title, play button, "Read with" and art grow), 18px corners with the frame clipped round, `loading="lazy"` and lays its own transparent button over the frame (Riff can't see taps inside another site's frame). The full-screen story's end card says "Made with Antenna" (not linked). Tried and dropped along the way (in git history): an opening passage typing out over scene 1's photo (`openingPassage`), film and broadcast looks, TV static.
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

### 1.5. Riff: the embedded reader, linked by hand (next; decided December 13, 2026)
Built before the import flow (2–4): the writer makes the story in Antenna as usual, publishes it, and links it into the Riff piece by hand. No secret, no Antenna lookup, no Riff schema change (the embed lives in the piece's content, like Spotify's).

**Riff's existing pattern to copy** (YouTube and Spotify): `WritePage.tsx`'s `handlePaste` spots a link and opens `MediaEmbedModal` prefilled ("Embed this…?"); a toolbar button (`toolbarButtons.tsx`, `StickyToolbar.tsx`) opens the same modal empty; the node is `editor/extensions/Spotify.ts`, registered in `sharedExtensions.ts`; Word export in `tiptap-to-docx.ts`.

**Build in Riff:**
1. **An Antenna node** (Tiptap, like `Spotify.ts`) storing the story link (`<antenna>/@<username>/<slug>`). It renders the **cover player**: an iframe of `<antenna>/embed/<username>/<slug>/cover`, full column width at **16:9**, 18px corners clipped round, `loading="lazy"`, with Riff's own transparent **button over the frame** (Riff can't see taps inside another site's frame), labelled "Read <title> with Antenna" (or "Read with Antenna").
2. **Paste:** an Antenna story link pasted in the editor opens the modal prefilled ("Embed this Antenna story?"), as Spotify does.
3. **Toolbar button** (the Antenna mark): opens the same modal empty, with a field for the link. Validates that it's an Antenna story link (`<antenna>/@<username>/<slug>`, nothing after).
4. **The full-screen layer:** the tap opens a layer over the whole page with an iframe of `<antenna>/embed/<username>/<slug>` (`allow="autoplay; fullscreen"`; if sandboxed, `allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox`) and a close button. The browser's back button closes the layer (push a history entry when it opens) instead of leaving the piece; closing returns to the same spot. Desktop and Android may also request browser full screen; iPhone fills the page.
5. **Everywhere the piece shows:** the read page and the public page render the node; email and the magazine show the cover as a link instead (no iframes there); Word export writes a link.
6. **`<antenna>` is a setting** (e.g. `NEXT_PUBLIC_ANTENNA_URL`): `https://antenna.page` in production, Antenna's develop preview address on Riff staging, `http://localhost:3001` locally. Antenna only lets these frame it: production `letsriff.app`; previews and dev `staging.letsriff.app` and `localhost`.

**Test:** Riff on `localhost:3000` with Antenna on `localhost:3001` (a story Live in Antenna's dev database), then Riff staging with Antenna's develop preview. Then a real phone.

**The close handoff (built in Antenna, December 13):** Riff loads the full story as `<antenna>/embed/<username>/<slug>?close=1`. Without `?close=1` nothing changes: no button, no messages. With it, when the embed can reach the page around it (framed, and that page's origin, from `document.referrer` or else `location.ancestorOrigins`, is an allowed framer in `src/lib/embed.ts`, the same list as the frame rule), the reader shows its own close button top left (both modes; opposite the auto-play button; labelled "Close") and posts to that origin:
- `{ source: "antenna", type: "ready" }` once per load, after the reader has rendered. It means "Antenna handles closing", so it's only ever sent with the close button showing;
- `{ source: "antenna", type: "close" }` on the close button, or Escape pressed inside the story.
No story data. If the embed can't reach the page around it, it shows no button and sends nothing, so Riff's own X stays. Riff checks the message's origin is Antenna's and its source is the iframe, hides its own X once "ready" arrives (keeping it as a fallback if the story fails to load), and closes the layer on "close". Treat a repeated message as harmless. The embed never asks for browser full screen.

### 2. Riff: export route and handoff ticket
- **Export:** a server-only route (e.g. `/api/antenna/piece`), reachable without a Riff session (Riff's login check already skips `/api/`; the signature protects it). Checks the HMAC signature, freshness (a few minutes), the piece, and that the author's `User.email` matches with `emailVerified` set. Returns title, subtitle, the body as HTML (reuse Riff's Tiptap → HTML), photos in order (full-size URLs) and the cover. Any failure answers a plain no, without saying whether the piece exists.
- **Handoff ticket:** the "Make an Antenna edition" button signs piece id + author email + time with the secret and opens Antenna's import address.

### 3. Antenna: receive the piece ✅ (built December 13, 2026; `feature/riff-import`)
**Decided:** an Antenna **receive page** greets every writer coming from Riff (their own piece previewed, a short explainer, one button that fits who they are). New writers **set a password with no confirmation email**: Riff already confirmed the address and the signed ticket vouches for it (existing accounts always need their password). After publishing, Antenna **sends the story back** to Riff ("Add to your Riff piece") and Riff inserts the embed it already has. No automatic lookup yet; no schema change.

#### The handoff contract (both apps build to this)
- **Secret:** `RIFF_ANTENNA_SECRET`, already set in both apps (paired: production with production, everything else with everything else).
- **base64url** = URL-safe base64 without padding. **HMAC** = HMAC-SHA256 with the secret, as base64url. Compare signatures in constant time.

**1. Ticket (Riff → Antenna, in the browser).** Riff's "Make an Antenna edition" opens:
`<antenna>/import/riff?ticket=<payload>.<sig>`
- `payload` = base64url of the JSON `{ "v": 1, "piece": "<pieceId>", "email": "<the author's verified email>", "exp": <unix seconds, now + 600> }`
- `sig` = HMAC(`payload`) (the base64url text, as is)
- Only the piece's author can get a ticket, and only with a verified email.

**2. Export (Antenna → Riff, server to server).** Antenna asks:
`GET <riff>/api/antenna/piece?piece=<pieceId>&email=<email>&exp=<unix seconds, now + 60>&sig=<HMAC("<piece>|<email>|<exp>")>`
- Reachable without a Riff session (Riff's login check already skips `/api/`; the signature protects it). Riff checks the signature, that `exp` hasn't passed, and that the piece's author has that email, verified.
- Any failure: **404** with no detail (never says whether the piece exists).
- **200** JSON:
  ```json
  {
    "id": "<pieceId>",
    "url": "<the piece's public link>",
    "title": "…",
    "subtitle": "…" or null,
    "html": "<the body: Riff's Tiptap → HTML; paragraphs, headings, quotes, and photos as <img src=\"…\" alt=\"…\"> at full size>",
    "cover": "<the piece's own cover image, full size, on Riff's photo storage>" or null,
    "author": { "name": "…" or null, "username": "…" or null }
  }
  ```
- `author.username` is Riff-internal (never seen or chosen by writers): Antenna doesn't show or suggest it. Riff may drop it from the export.
- `cover` (added December 13): the piece's cover image (`coverImage`), full size, or `null` when it has none. Antenna shows it on the receive page and makes it the story's cover (its title page); the scenes keep the body's photos. An older Riff that leaves it out still works: Antenna then uses the first photo.
- Photos must be on Riff's Supabase public storage (`RIFF_PHOTOS_URL` on Antenna's side); Antenna copies them in, never hotlinks.

**3. Back to Riff (Antenna → Riff, in the browser).** After publishing, Antenna's "Add to your Riff piece" opens:
`<riff>/write/<pieceId>?antenna=<the Antenna story link, URL-encoded>&sig=<HMAC("return|<pieceId>|<username>/<slug>")>`
- `pieceId` bare (not URL-encoded); `username/slug` the story's two path parts, no host and no "@" (the link itself is `<antenna>/@<username>/<slug>` since December 26, 2026). The signature doesn't expire. Antenna signs it on the server (`riffReturnLink` → `riffReturnUrl` in `src/integrations/riff/`) when the writer presses the button. Without a good `sig`, Riff just opens the editor and adds nothing.
Riff checks it's an Antenna story link (as for a pasted one), inserts its Antenna embed node under the title and byline (once: not again if the piece already has that story), **saves the piece and redirects to `/read/<pieceId>`**, so the writer sees the edition in place (decided December 13; if saving fails, it stays on the write page with the usual error). The parameter never stays in the address.

**Addresses:** `<antenna>`: `http://localhost:3001` locally, Antenna's develop preview on Riff staging, `https://antenna.page` in production. `<riff>`: `http://localhost:3000`, `https://staging.letsriff.app`, `https://www.letsriff.app` (`letsriff.app` redirects there; Antenna takes pasted links with or without `www`).

#### Antenna's side
- `/import/riff`: verifies the ticket once, then holds the writer's place (piece + email) in a signed, httpOnly cookie for an hour, so a slow sign-up never races the 10-minute ticket.
- The receive page (on sign in's split layout, `AuthSplit`, with the Antenna × Riff lockup) fetches the piece and shows its **cover** (else its first photo) with its title and byline, three lines on what happens, and **Make it**, for everyone. Signed in as the author (same confirmed email), Make it opens the import. Otherwise it turns to an account step (a back icon in the corner), each ending in **Continue**, after which the import opens by itself: **Switch account** (signed in as someone else); **Welcome back** (an account with that email: the email shown as text, password only; an account never confirmed is confirmed here once the password is right); **Create your account** (new: the email as text, a username they choose, a password; created confirmed, no email, then signed in). Riff usernames are never shown or suggested. Errors: link expired, Riff unreachable, piece not found.
- An account created here stays even if the writer stops before finishing; coming back from Riff, they sign in and carry on.
- "Make it" runs the existing import from the piece: Begin Import is skipped (the title comes from Riff); lands on Text Match (Photo Check only when needed), then Choose Mode, then the editor. The piece's cover becomes the story's cover. The story keeps the piece's link (`<riff>/read/<id>`) in `sourceUrl`.
- The Publish sheet offers "Add to your Riff piece" for a story from a Riff piece.
- Settings: `RIFF_URL` and `RIFF_PHOTOS_URL` per environment (set locally; **still to add on Vercel** preview and production; production's photos address from Kyle).
- Still open: previews are behind Vercel's login (friends and Riff staging can't reach them; `preview.antenna.page` would fix it); whether to ask new writers for a name.

#### Riff's side (Riff's session)
The "Make an Antenna edition" button (on the author's own piece) with a one-line explainer and a small "What's Antenna?" link; minting the ticket; the export route (built, with `cover`); **to do:** handling `?antenna=` on the write page.

#### Later
Riff finding editions on its own (a signed lookup by piece), re-syncing after the piece changes, rules for private pieces.

### 4. Riff: suggestion, button and edition section
- Publish flow card (the ratio rule above), dismissible.
- The edition section on the piece page, public page and magazine: below title/byline, above the text, the embed with full screen; hidden when the lookup says none.
- The editor recognises a pasted Antenna link too (same card), for pieces linked by hand.

**Order:** 1 ✅ → 1.5 ✅ (Riff's embed, linked by hand; on Riff's branch) → **2 + 3 together (now; the contract above)** (each needs the other to test; use Riff staging/preview with the secret) → 4, where the import fills in the same Antenna node for the writer.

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
