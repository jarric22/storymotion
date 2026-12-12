/**
 * Fill in a song from a Spotify or Apple Music link.
 *
 *   npm run song:resolve -- <link>
 *
 * Prints the title, artist, cover art and the matching link on the other
 * service, as the editor's song picker will (build step 8).
 */
import { resolveSong } from "../src/lib/music/resolve.ts";

const link = process.argv[2];
if (!link) {
  console.error("Usage: npm run song:resolve -- <spotify or apple music link>");
  process.exit(1);
}

const song = await resolveSong(link);
if (!song) {
  console.error("That isn't a Spotify or Apple Music song link.");
  process.exit(1);
}
console.log(JSON.stringify(song, null, 2));
if (song.missing.length) {
  console.log(
    `\nCouldn't find ${song.missing.join(", ")}. Fill these in by hand.`
  );
}
