import { AntennaMark } from "@/components/landing/Wordmark";

/**
 * The loading mark (DESIGN-SYSTEM.md → TuningMark): the white Antenna mark
 * with its ears tuning, for waits that take seconds (reading a story in,
 * importing, uploading photos, opening the editor). Decorative: the words
 * beside it say what's happening.
 * - `inline` (default): beside a status line, sized from its text. The TV
 *   is centred on the line, about the height of a capital letter, and the
 *   ears stick up above it.
 * - `md` (36px wide): above words, as on the import's intro.
 * - `lg` (56px wide): alone, as the page-change loading screen.
 */
export function TuningMark({
  size = "inline",
  className = "",
}: {
  size?: "inline" | "md" | "lg";
  className?: string;
}) {
  if (size !== "inline") {
    return (
      <AntennaMark
        tuning
        className={`overflow-visible ${size === "md" ? "!h-[45px] !w-9" : "!h-[70px] !w-14"} ${className}`}
      />
    );
  }
  // The TV is 80 of the mark's 151 units tall, its middle 32.5 units below
  // the mark's: a 0.75em TV (a capital's height) makes the mark 1.42em,
  // raised 0.3em so the TV, not the whole mark, sits on the line.
  return (
    <span
      aria-hidden
      className={`inline-flex h-[1em] shrink-0 items-center ${className}`}
    >
      <AntennaMark
        tuning
        className="!h-[1.42em] !w-[1.13em] -translate-y-[0.3em] overflow-visible"
      />
    </span>
  );
}
