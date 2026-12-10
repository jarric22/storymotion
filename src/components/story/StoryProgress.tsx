import { sceneKind, type Story } from "@/lib/story/types";

interface StoryProgressProps {
  story: Story;
  scene: number;
  beat: number;
  visible: boolean;
}

/**
 * One thin bar per scene across the top, Instagram-Stories style (section
 * and song pages don't get one). Past scenes are full; the current one fills
 * a step per beat. Fills animate with transform only.
 */
export function StoryProgress({
  story,
  scene,
  beat,
  visible,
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
        return (
          <div key={s.id} className="h-0.5 flex-1 overflow-hidden bg-ink/30">
            <div
              className="h-full origin-left bg-ink transition-transform duration-300 ease-out"
              style={{ transform: `scaleX(${fill})` }}
            />
          </div>
        );
      })}
    </div>
  );
}
