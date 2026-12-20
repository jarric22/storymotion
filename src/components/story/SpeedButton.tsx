"use client";

/** The speeds the reader can pick, in turn. */
export const SPEEDS = [1, 1.5, 2] as const;
export type Speed = (typeof SPEEDS)[number];

/**
 * Scroll auto-play's speed: a quiet chip beside the pause button (to its
 * left), the same size and look, showing the speed ("1×", "1.5×", "2×").
 * Each press steps to the next, round to 1× again. Lasts for the visit.
 */
export function SpeedButton({
  speed,
  onChange,
}: {
  speed: Speed;
  onChange: (speed: Speed) => void;
}) {
  const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
  return (
    <button
      type="button"
      onClick={() => onChange(next)}
      aria-label={`Speed ${speed}×, change to ${next}×`}
      className="absolute top-[calc(env(safe-area-inset-top)+1.5rem)] right-16 flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-sm bg-bg/50 px-2 type-label text-ink backdrop-blur-sm transition-colors hover:bg-bg/70 focus-visible:outline-2 focus-visible:outline-accent desktop:top-8 desktop:right-[76px]"
    >
      {speed}×
    </button>
  );
}
