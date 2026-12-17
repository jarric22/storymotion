import { sceneKind, type Story } from "@/lib/story/types";

/** The current scene's bar while a story auto-plays: where it is, and,
 * while a beat holds, where it runs to and how long it takes. */
export interface AutoPlayFill {
  fill: number;
  /** `shown`: where the bar rested before this run (full, after a pause),
   * to glide down from rather than snap. */
  run?: { to: number; ms: number; key: string; shown?: number };
}

interface StoryProgressProps {
  story: Story;
  scene: number;
  beat: number;
  visible: boolean;
  /** Auto-play: the current bar runs with time, not a step per beat. */
  autoPlay?: AutoPlayFill;
}

/**
 * One thin bar per scene across the top, Instagram-Stories style (section
 * and song pages don't get one). Past scenes are full; the current one fills
 * a step per beat, or, while the story auto-plays, runs with time (typing,
 * then the beat's hold), so the reader sees when the next line comes. Fills
 * animate with transform only.
 */
export function StoryProgress({
  story,
  scene,
  beat,
  visible,
  autoPlay,
}: StoryProgressProps) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 flex gap-1 px-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] transition-opacity duration-500 desktop:px-6"
      style={{ opacity: visible ? 1 : 0 }}
    >
      {story.scenes.map((s, i) => {
        if (sceneKind(s) !== "scene") return null;
        const fill =
          i < scene
            ? 1
            : i > scene
              ? 0
              : // A breather (no beats) is full as soon as it shows.
                s.beats.length
                ? (beat + 1) / s.beats.length
                : 1;
        const timed = i === scene ? autoPlay : undefined;
        return (
          <div key={s.id} className="h-0.5 flex-1 overflow-hidden bg-ink/30">
            {timed?.run ? (
              // Runs from where it is to the beat's end over its hold; a new
              // key (the next beat, a restarted hold) starts it again.
              <div
                key={timed.run.key}
                className="h-full origin-left bg-ink"
                style={{
                  transform: `scaleX(${timed.run.to})`,
                  animation: `progress-run ${timed.run.ms}ms linear both`,
                  ["--run-shown" as string]: timed.run.shown ?? timed.fill,
                  ["--run-from" as string]: timed.fill,
                  ["--run-to" as string]: timed.run.to,
                }}
              />
            ) : (
              <div
                className="h-full origin-left bg-ink transition-transform duration-300 ease-out"
                style={{ transform: `scaleX(${timed ? timed.fill : fill})` }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
