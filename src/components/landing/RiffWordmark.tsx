import Image from "next/image";
import { Playfair_Display } from "next/font/google";
import { Wordmark } from "./Wordmark";

/** Riff's wordmark face (Playfair Display Black Italic), only where Riff's
 * name is shown with Antenna's. */
const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: "900",
  style: "italic",
  display: "swap",
});

/**
 * Riff's logo: its own brush-stroke mark (Riff's
 * `public/images/landing/riff_logo.svg`), made a small PNG at 3× its size
 * here (`public/brand/riff-logo.png`, about 9 KB against the SVG's 500 KB of
 * brush texture). Sized in em with the wordmark.
 */
function RiffMark() {
  return (
    <Image
      src="/brand/riff-logo.png"
      alt=""
      width={128}
      height={120}
      className="h-[0.95em] w-auto shrink-0"
    />
  );
}

/**
 * The collaboration lockup: Antenna's wordmark × Riff's (its logo and
 * "Riff" in Playfair Display Black Italic), on the receive page
 * for a writer arriving from Riff: on phones only the two marks (Antenna's
 * TV × Riff's logo), the words from md up. `className` is a display type
 * style; both sides size from it.
 */
export function AntennaRiffWordmark({
  className = "type-display-title",
}: {
  className?: string;
}) {
  return (
    <span
      role="img"
      aria-label="Antenna × Riff"
      className={`inline-flex items-center gap-[0.45em] whitespace-nowrap ${className}`}
    >
      {/* Phones: the two marks alone; the words from md up. */}
      <Wordmark className="" wordClassName="max-md:hidden" />
      <span aria-hidden className="type-ui-body text-ink-muted">
        ×
      </span>
      <span className="inline-flex items-center gap-[0.3em]">
        <RiffMark />
        <span className={`${playfair.className} leading-none max-md:hidden`}>
          Riff
        </span>
      </span>
    </span>
  );
}
