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
 */
export function ColorBars({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`flex h-[3px] w-full shrink-0 ${className}`}>
      {BARS.map((bar) => (
        <span key={bar} className={`flex-1 ${bar}`} />
      ))}
    </div>
  );
}
