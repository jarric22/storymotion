/** The seven colour bars, in the order the colour mark's TV runs them:
 * clockwise from the bottom centre (DESIGN-SYSTEM.md → Colour bars). */
const BARS = [
  "stroke-bar-white",
  "stroke-bar-yellow",
  "stroke-bar-cyan",
  "stroke-bar-green",
  "stroke-bar-magenta",
  "stroke-bar-red",
  "stroke-bar-blue",
];

/** The TV's outline from the bottom centre, clockwise: the colour mark
 * splits it into seven equal lengths. */
const TV_PATH =
  "M70 122 H32 A18 18 0 0 1 14 104 V60 A18 18 0 0 1 32 42 H108 A18 18 0 0 1 126 60 V104 A18 18 0 0 1 108 122 Z";

/**
 * The Antenna mark (Claude Design "Antenna · thicker TV border"): a TV
 * page with bent rabbit ears and three lines of text ending in a dot.
 * Sized in em so it follows the wordmark's type.
 *
 * Two versions (DESIGN-SYSTEM.md → Logo):
 * - white (the default): all in the current text colour. Next to colour
 *   bars, over a photo, in a menu or anywhere small.
 * - `color`: the TV's border is the seven colour bars, the dot cyan; ears
 *   and word lines in the current text colour. Only where no colour bar is
 *   beside it (Sign in, the Riff page), and the app icons.
 */
export function AntennaMark({
  className = "",
  color = false,
  tuning = false,
}: {
  className?: string;
  color?: boolean;
  /** The ears turn, out of step, as if tuning for a signal: the loading
   * mark (`TuningMark`). Still with reduced motion. */
  tuning?: boolean;
}) {
  return (
    <svg
      viewBox="10 -26 120 151"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`h-[1.87em] w-[1.49em] shrink-0 ${tuning ? "antenna-tuning" : ""} ${className}`}
    >
      <path d="M58 42 a12 12 0 0 1 24 0 Z" fill="currentColor" stroke="none" />
      {color ? (
        BARS.map((bar, i) => (
          <path
            key={bar}
            d={TV_PATH}
            pathLength={7}
            className={bar}
            strokeWidth="9"
            strokeLinecap="butt"
            strokeDasharray="1.015 5.985"
            strokeDashoffset={0.0075 - i}
          />
        ))
      ) : (
        <rect x="14" y="42" width="112" height="80" rx="18" strokeWidth="9" />
      )}
      {/* The screen's lines and dot: while tuning, typed out one after
          another, on a loop (`antenna-line-*`, `antenna-dot`). */}
      <line
        x1="32"
        y1="64"
        x2="108"
        y2="64"
        strokeWidth="5"
        className="antenna-line antenna-line-1"
      />
      <line
        x1="32"
        y1="82"
        x2="108"
        y2="82"
        strokeWidth="5"
        className="antenna-line antenna-line-2"
      />
      <line
        x1="32"
        y1="100"
        x2="76"
        y2="100"
        strokeWidth="5"
        className="antenna-line antenna-line-3"
      />
      <circle
        cx="87"
        cy="96.5"
        r="6"
        stroke="none"
        className={`antenna-dot ${color ? "fill-accent" : "fill-current"}`}
      />
      {/* The ears, each its own group so it can turn on the joint at the
          top of the TV (the loading mark's tuning). */}
      <g className="antenna-ear antenna-ear-left">
        <line x1="70" y1="38" x2="50.7" y2="24.6" strokeWidth="6" />
        <line x1="50.7" y1="24.6" x2="35.5" y2="14" strokeWidth="4.5" />
        <line x1="35.5" y1="14" x2="24" y2="6" strokeWidth="3" />
        <circle cx="24" cy="6" r="4.5" fill="currentColor" stroke="none" />
      </g>
      <g className="antenna-ear antenna-ear-right">
        <line x1="70" y1="38" x2="84.3" y2="14.5" strokeWidth="6" />
        <line x1="84.3" y1="14.5" x2="95.5" y2="-4" strokeWidth="4.5" />
        <line x1="95.5" y1="-4" x2="104" y2="-18" strokeWidth="3" />
        <circle cx="104" cy="-18" r="4.5" fill="currentColor" stroke="none" />
      </g>
    </svg>
  );
}

/**
 * The wordmark (DESIGN-SYSTEM.md → Type): the Antenna mark beside
 * "antenna" in lowercase Gloock, as in the Claude Design home page hero.
 * `className` is a display type style.
 */
export function Wordmark({
  className = "type-display-title",
  color = false,
  tuning = false,
}: {
  className?: string;
  /** The colour mark (see `AntennaMark`): only with no colour bar beside it. */
  color?: boolean;
  /** The ears tuning (see `AntennaMark`): the No signal pages. */
  tuning?: boolean;
}) {
  return (
    <span className={`inline-flex items-baseline gap-[0.4em] ${className}`}>
      {/* The ears reach above the word's box (negative margin: their share of
          the mark's height), so layouts centre the TV and the word, not the
          antennas. */}
      <AntennaMark
        color={color}
        tuning={tuning}
        className="relative top-[0.28em] -mt-[0.84em] overflow-visible"
      />
      antenna
    </span>
  );
}
