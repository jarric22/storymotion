import { AntennaMark } from "@/components/landing/Wordmark";

/**
 * The loading mark (DESIGN-SYSTEM.md → TuningMark): the white Antenna mark
 * with its ears tuning, for waits that take seconds (reading a story in,
 * importing, uploading photos). Decorative: the words
 * beside it say what's happening.
 * - `inline` (default): beside a status line, sized from its text. The TV
 *   is centred on the line, about the height of a capital letter, and the
 *   ears stick up above it.
 * - `md` (36px wide): above words, as on the import's intro.
 * Opening a page whose layout is known (the editor) shows its skeleton
 * instead (`src/app/edit/[storyId]/(script)/loading.tsx`).
 */
export function TuningMark({
  size = "inline",
  className = "",
}: {
  size?: "inline" | "md";
  className?: string;
}) {
  if (size !== "inline") {
    return (
      <AntennaMark
        tuning
        className={`overflow-visible !h-[38.4px] !w-9 ${className}`}
      />
    );
  }
  // The TV is about 80 of the mark's 128 units tall, its middle 20 units
  // below the mark's: a 0.75em TV (a capital's height) makes the mark 1.2em,
  // raised 0.19em so the TV, not the whole mark, sits on the line.
  return (
    <span
      aria-hidden
      className={`inline-flex h-[1em] shrink-0 items-center ${className}`}
    >
      <AntennaMark
        tuning
        className="!h-[1.2em] !w-[1.125em] -translate-y-[0.19em] overflow-visible"
      />
    </span>
  );
}
