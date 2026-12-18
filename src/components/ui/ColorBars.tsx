const BARS = [
  "bg-bar-white",
  "bg-bar-yellow",
  "bg-bar-cyan",
  "bg-bar-green",
  "bg-bar-magenta",
  "bg-bar-red",
  "bg-bar-blue",
];

/**
 * The seven TV colour bars across the top edge of a screen
 * (DESIGN-SYSTEM.md → ColorBars). Decorative.
 *
 * `progress` (0 to 1): the bars as a progress bar while something takes
 * seconds (the import's photos): each lights in turn, left to right,
 * filling across its own width, over a dim copy of itself.
 */
export function ColorBars({
  className = "",
  progress,
}: {
  className?: string;
  progress?: number;
}) {
  return (
    <div aria-hidden className={`flex h-[3px] w-full shrink-0 ${className}`}>
      {BARS.map((bar, i) =>
        progress === undefined ? (
          <span key={bar} className={`flex-1 ${bar}`} />
        ) : (
          <span key={bar} className="relative flex-1 overflow-hidden">
            <span className={`absolute inset-0 opacity-25 ${bar}`} />
            <span
              className={`absolute inset-0 origin-left transition-transform duration-300 ease-out motion-reduce:transition-none ${bar}`}
              style={{
                transform: `scaleX(${Math.min(1, Math.max(0, progress * BARS.length - i))})`,
              }}
            />
          </span>
        )
      )}
    </div>
  );
}
