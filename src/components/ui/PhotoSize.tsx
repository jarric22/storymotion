import { isSmall } from "@/lib/import/plan";

/**
 * A photo's size and whether it holds up full screen (DESIGN-SYSTEM.md →
 * PhotoSize): a dot (green: full size; yellow: may look soft, `isSmall`)
 * and its pixels, e.g. "768 × 1024". The size is the context for the dot.
 * Photo Check's preview, scene settings and the title page's cover.
 */
export function PhotoSize({
  width,
  height,
  className = "text-ink-muted",
}: {
  width: number;
  height: number;
  /** Colour and any shadow (over a photo: `text-ink-soft text-shadow-beat`). */
  className?: string;
}) {
  const soft = isSmall({ width, height });
  return (
    <p className={`flex items-center gap-2 type-label-small ${className}`}>
      <span
        aria-hidden
        className={`size-2 shrink-0 rounded-full ${soft ? "bg-attention" : "bg-bar-green"}`}
      />
      {width} × {height}
      <span className="sr-only">
        {soft ? ", may look soft" : ", full size"}
      </span>
    </p>
  );
}
