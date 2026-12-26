/** The mark's height, in em of its type size (its viewBox is 128 tall). */
export const MARK_EM = 1.585;

/** Its TV's body in the mark, in em: a fill behind it (`TvMark`,
 * `TvToLastCall`) covers the screen and stops under the border. */
export const MARK_SCREEN = {
  left: "0.06em",
  top: "0.56em",
  width: "1.36em",
  height: "0.97em",
  borderRadius: "0.22em",
};

/**
 * The Antenna mark, the bold drawing the app icons use: a TV page with
 * short, straight rabbit ears and three lines of text ending in a dot.
 * Sized in em so it follows the wordmark's type. One version
 * (DESIGN-SYSTEM.md → Logo): all in the current text colour, everywhere.
 */
export function AntennaMark({
  className = "",
  tuning = false,
}: {
  className?: string;
  /** The ears turn, out of step, as if tuning for a signal: the loading
   * mark (`TuningMark`). Still with reduced motion. */
  tuning?: boolean;
}) {
  return (
    <svg
      viewBox="10 -3 120 128"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`h-[1.585em] w-[1.486em] shrink-0 ${tuning ? "antenna-tuning" : ""} ${className}`}
    >
      <path
        d="M58.6 42 a11.4 11.4 0 0 1 22.8 0 Z"
        fill="currentColor"
        stroke="none"
      />
      <rect x="15" y="42" width="110" height="78" rx="17.6" strokeWidth="10" />
      {/* The screen's lines and dot: while tuning, typed out one after
          another, on a loop (`antenna-line-*`, `antenna-dot`). */}
      <line
        x1="33"
        y1="64"
        x2="107"
        y2="64"
        strokeWidth="7.3"
        className="antenna-line antenna-line-1"
      />
      <line
        x1="33"
        y1="81.4"
        x2="107"
        y2="81.4"
        strokeWidth="7.3"
        className="antenna-line antenna-line-2"
      />
      <line
        x1="33"
        y1="98.8"
        x2="73.7"
        y2="98.8"
        strokeWidth="7.3"
        className="antenna-line antenna-line-3"
      />
      <circle
        cx="91.7"
        cy="98.8"
        r="6.2"
        stroke="none"
        className="antenna-dot fill-current"
      />
      {/* The ears, each its own group so it can turn on the joint at the
          top of the TV (the loading mark's tuning). */}
      <g className="antenna-ear antenna-ear-left">
        <line x1="70" y1="40.5" x2="36.6" y2="14.5" strokeWidth="6.2" />
        <circle cx="36.6" cy="14.5" r="5.5" fill="currentColor" stroke="none" />
      </g>
      <g className="antenna-ear antenna-ear-right">
        <line x1="70" y1="40.5" x2="104.5" y2="3.5" strokeWidth="6.2" />
        <circle cx="104.5" cy="3.5" r="5.5" fill="currentColor" stroke="none" />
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
  tuning = false,
}: {
  className?: string;
  /** The ears tuning (see `AntennaMark`): the No signal pages. */
  tuning?: boolean;
}) {
  return (
    <span className={`inline-flex items-baseline gap-[0.4em] ${className}`}>
      {/* The ears reach above the word's box (negative margin: their share of
          the mark's height), so layouts centre the TV and the word, not the
          antennas. */}
      <AntennaMark
        tuning={tuning}
        className="relative top-[0.28em] -mt-[0.55em] overflow-visible"
      />
      antenna
    </span>
  );
}
