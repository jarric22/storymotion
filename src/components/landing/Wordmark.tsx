/**
 * The Antenna mark (Claude Design "Antenna · final logo"): a TV page with
 * bent rabbit ears and three lines of text ending in a dot. Drawn in the
 * current text colour; sized in em so it follows the wordmark's type. The
 * dot is cyan (the board's large sizes stripe it in the seven colour bars).
 */
export function AntennaMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="10 -26 120 151"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`h-[1.87em] w-[1.49em] shrink-0 ${className}`}
    >
      <path d="M58 42 a12 12 0 0 1 24 0 Z" fill="currentColor" stroke="none" />
      <rect x="14" y="42" width="112" height="80" rx="18" strokeWidth="5" />
      <line x1="32" y1="64" x2="108" y2="64" strokeWidth="5" />
      <line x1="32" y1="82" x2="108" y2="82" strokeWidth="5" />
      <line x1="32" y1="100" x2="76" y2="100" strokeWidth="5" />
      <circle cx="87" cy="96.5" r="6" stroke="none" className="fill-accent" />
      <line x1="70" y1="38" x2="50.7" y2="24.6" strokeWidth="6" />
      <line x1="50.7" y1="24.6" x2="35.5" y2="14" strokeWidth="4.5" />
      <line x1="35.5" y1="14" x2="24" y2="6" strokeWidth="3" />
      <circle cx="24" cy="6" r="4.5" fill="currentColor" stroke="none" />
      <line x1="70" y1="38" x2="84.3" y2="14.5" strokeWidth="6" />
      <line x1="84.3" y1="14.5" x2="95.5" y2="-4" strokeWidth="4.5" />
      <line x1="95.5" y1="-4" x2="104" y2="-18" strokeWidth="3" />
      <circle cx="104" cy="-18" r="4.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

/**
 * The wordmark (DESIGN-SYSTEM.md → Type): the Antenna mark beside
 * "antenna" in lowercase Gloock, as in the Claude Design home page hero.
 * `className` is a display type style. `beta` adds the quiet BETA tag
 * (on the landing page and sign in); `onPhoto` lightens it for a wordmark
 * sitting over a photo.
 */
export function Wordmark({
  className = "type-display-title",
  beta = false,
  onPhoto = false,
}: {
  className?: string;
  beta?: boolean;
  onPhoto?: boolean;
}) {
  return (
    <span className={`inline-flex items-baseline gap-[0.4em] ${className}`}>
      {/* The ears reach above the word's box (negative margin: their share of
          the mark's height), so layouts centre the TV and the word, not the
          antennas. */}
      <AntennaMark className="relative top-[0.28em] -mt-[0.84em]" />
      <span className="relative">
        antenna
        {/* The tag tucks above the end of the word, like a superscript: it
            takes no width, so the header stays one line on phones. Its
            bottom sits just over the lowercase letters (0.4em from the
            word's top). */}
        {beta && (
          <span
            className={`absolute top-[0.4em] right-0 -translate-y-full rounded-sm border px-1 type-label-small ${
              onPhoto
                ? "border-ink-soft/50 text-ink-soft"
                : "border-border-strong text-ink-faint"
            }`}
          >
            Beta
          </span>
        )}
      </span>
    </span>
  );
}
