// integration: riff
//
// Riff (letsriff.app) is a writing app. A Riff writer can turn a piece into
// an Antenna story: "Create Antenna" in Riff hands the piece to Antenna's
// receive page (/import/riff), or the writer pastes their own piece's link
// into the new story link bar. Only the piece's author gets it: Riff's
// export answers only for its author's own verified email. Once the story
// is Live, "Add to your Riff piece" sends it back, and Riff plays it inside
// the piece through Antenna's embed. The contract (tickets, the export, the
// signed links) is `.claude/plans/riff-antenna-page.md` → step 3.
//
// Everything that's only about Riff lives in this folder:
//
//   config.ts          the switch and settings (safe on both sides)
//   server.ts          the secret: tickets, Riff's export, the held place
//                      (cookie), the signed link back, a pasted link's piece
//   actions.ts         server actions: the receive page's and the link back
//   import.ts          in the browser: a piece into an import source
//   receive/           the receive page (its view, its server page, and the
//                      ticket's entry route)
//   RiffWordmark.tsx   the Antenna × Riff lockup (and public/brand/riff-logo.png)
//
// Antenna uses it in these places only, each marked `integration: riff`
// (search for that to find them all):
//
//   src/app/import/riff/page.tsx, start/route.ts  route shells (Next.js needs
//                                                 them in app/)
//   src/app/stories/actions.ts      fetchPage: a pasted Riff link; a draft
//                                   keeps its piece's link
//   src/lib/import/link.ts          readLink hands a Riff piece to import.ts;
//                                   its errors
//   src/lib/import/source.ts        an import source's `from` and `riffPiece`
//   src/lib/import/photo.ts         Riff's photo storage is a photo host
//   src/components/import/useImport.ts   the draft keeps the piece's link
//   src/components/import/NewStory.tsx   the receive page's import (`riff`)
//   src/components/import/LinkSources.tsx  the Riff mark in the link bar
//   src/components/editor/PublishSheet.tsx, StoryEditor.tsx, and
//   src/app/edit/[storyId]/page.tsx  "Add to your Riff piece"
//   src/components/landing/AuthSplit.tsx  room for the receive page's back
//   src/lib/embed.ts                Riff may frame the embed
//   next.config.ts                  Riff's photos may be resized
//
// To turn Riff off: NEXT_PUBLIC_RIFF_ENABLED=false (or no RIFF_URL), then
// redeploy. The receive page and its route answer 404; pasted Riff links
// read as ordinary pages; the link bar drops the Riff mark; "Add to your
// Riff piece" no longer shows; Riff can't frame the embed. Stories already
// made keep their link to the piece (`sourceUrl`), unused while it's off.
//
// To remove it: delete this folder, the two route shells and
// public/brand/riff-logo.png, then each `integration: riff` place above.

export { RIFF_ENABLED } from "./config";
