import type { FeaturedStory } from "@/lib/story/featured";
import { StoryScreen } from "./StoryScreen";

/** The story is laid out at this size (a 4:3 TV's), in the reader's
 * desktop layout, then scaled to the screen. */
const SCREEN = { w: 1024, h: 768 };

/**
 * The sign-in page's picture (DESIGN-SYSTEM.md → Sign in), in the landing
 * page's TV language: on the page's dark with a screen's scanlines, a 4:3
 * TV screen (soft corners, a quiet edge, the tube's dark vignette) as big
 * as its positioned parent allows, centred, playing the landing phone's
 * story (`StoryScreen`: its scenes, and a channel change between them).
 */
export function LoginTv({ story }: { story: FeaturedStory | null }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-bg [container-type:size]">
      <div aria-hidden className="no-signal-scanlines absolute inset-0" />
      <div
        role="img"
        aria-label={
          story ? `${story.title}, playing on a TV` : "A TV, tuning in"
        }
        // As big as fits: 86% of the width, or the height less room for the
        // colour bars and a margin, whichever is smaller; 4:3.
        className="relative aspect-[4/3] w-[min(86cqw,calc((100cqh-48px)*4/3))] overflow-hidden rounded-[clamp(14px,3.5cqw,40px)] border border-border-strong bg-bg-sunken"
      >
        <StoryScreen story={story} screen={SCREEN} layout="desktop" />
        {/* The tube: scanlines over the picture, its edges dark. */}
        <div
          aria-hidden
          className="no-signal-scanlines pointer-events-none absolute inset-0"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_clamp(24px,6cqw,72px)_var(--color-scrim)]"
        />
      </div>
    </div>
  );
}
