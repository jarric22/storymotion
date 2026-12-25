import { AntennaMark } from "@/components/landing/Wordmark";
import { SubstackMark } from "@/components/import/LinkSources";
import { Button, buttonClasses } from "@/components/ui/Button";
import { MOTION } from "@/lib/story/motion";
import { storySongs, type Story } from "@/lib/story/types";
import { substackHref } from "@/lib/substack";
import { SoundtrackCredit } from "./SoundtrackCard";

interface StoryEndContentProps {
  story: Story;
  /** "Read again" in Slide, "Back to top" in Scroll. */
  actionLabel: string;
  onAction: () => void;
  /** False while hidden, so the button isn't reachable by keyboard. */
  interactive?: boolean;
  /** "Made with Antenna" under the action (the embed, on other sites). */
  credit?: boolean;
}

/**
 * The closing card's content: "The end", title, author, a credit for each
 * song, the writer's Substack (when they've added one: it leads, in a new
 * tab, counted on the way) and one action. Slide shows it as an overlay; Scroll places it after the last
 * scene.
 */
export function StoryEndContent({
  story,
  actionLabel,
  onAction,
  interactive = true,
  credit = false,
}: StoryEndContentProps) {
  return (
    <div className="relative flex flex-col items-center text-center text-shadow-beat">
      <p className="type-label text-ink-soft">The end</p>
      <h2 className="mt-4 type-display-cover text-ink desktop:type-display-cover-wide">
        {story.title}
      </h2>
      <p className="mt-3 type-ui-body text-ink-soft">by {story.byline}</p>
      {storySongs(story).length > 0 && (
        <div className="mt-6 flex flex-col gap-1">
          {storySongs(story).map((song, i) => (
            <SoundtrackCredit key={i} song={song} />
          ))}
        </div>
      )}
      <div className="mt-10 flex flex-col gap-3">
        {story.substackUrl && (
          <a
            href={substackHref(story.id)}
            target="_blank"
            // The referrer stays, so Substack's own stats name Antenna too.
            rel="noopener"
            className={`gap-2 text-shadow-none ${buttonClasses("primary", "page")} ${interactive ? "pointer-events-auto" : ""}`}
            tabIndex={interactive ? 0 : -1}
          >
            <SubstackMark />
            Read more on Substack
          </a>
        )}
        <Button
          size="page"
          variant={story.substackUrl ? "secondary" : "primary"}
          className={interactive ? "pointer-events-auto" : ""}
          onClick={onAction}
          tabIndex={interactive ? 0 : -1}
        >
          {actionLabel}
        </Button>
      </div>
      {credit && (
        <p className="mt-8 flex items-center gap-2 type-label text-ink-soft">
          <AntennaMark />
          Made with Antenna
        </p>
      )}
    </div>
  );
}

interface StoryEndProps {
  story: Story;
  visible: boolean;
  onReadAgain: () => void;
  /** "Made with Antenna" under "Read again" (the embed). */
  credit?: boolean;
}

/** Slide's closing card, over the darkened last photo. */
export function StoryEnd({
  story,
  visible,
  onReadAgain,
  credit,
}: StoryEndProps) {
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center px-6"
      style={{
        opacity: visible ? 1 : 0,
        // Taps pass through to the reader's zones (left goes back to the
        // last line); only the button catches them.
        pointerEvents: "none",
        transition: `opacity ${MOTION.dissolveMs}ms ${MOTION.ease.inOut}`,
      }}
      aria-hidden={!visible}
    >
      <div aria-hidden className="absolute inset-0 bg-scrim opacity-60" />
      <StoryEndContent
        story={story}
        actionLabel="Read again"
        onAction={onReadAgain}
        interactive={visible}
        credit={credit}
      />
    </div>
  );
}
