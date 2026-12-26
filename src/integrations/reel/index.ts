/**
 * Share as video: a Live story as a vertical video (Original, as the
 * reader plays it; or laid out for Instagram Stories or Reels, clear of
 * their controls: `FORMATS`), made on the writer's own phone and never
 * stored anywhere
 * (DESIGN-SYSTEM.md → Share as video).
 *
 * The story plays as its readers see it with auto-play on (Slide line by
 * line, Scroll gliding up): its title page if the writer wants it, any
 * page to any page, without its song pages (the writer adds music in
 * Instagram), and a closing page (where the writing lives, Made with Antenna) if they
 * want it. A canvas draws each frame: the text is laid out by the
 * browser first (`ReelLayout`), exactly as the readers lay it out, and
 * the photos, darkening and motion follow the readers' own numbers
 * (`MOTION`, `sceneScrim`). Mediabunny encodes the frames as an MP4
 * (WebCodecs, H.264), which the phone's share sheet hands to Instagram or
 * saves to Photos.
 *
 * Self-contained: removing it is this folder, its page
 * (`src/app/edit/[storyId]/video/`), the `mediabunny` package, and the
 * "Share as video" links marked `integration: reel` (the Publish sheet and
 * a Live story's ⋯).
 */
export { reelHref } from "./href";
