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

/** Riff's logo, as Riff draws it small (its `RiffMark`): four brush strokes
 * (cyan, pink, yellow, yellow and cyan) over a black drop shadow, down and
 * to the left. Riff's brand colours, used only here. */
const ROWS = [
  { y: 0.25, strokes: [{ x: 1.5, width: 24.25, fill: "#01EFFC" }] },
  { y: 7.25, strokes: [{ x: 1.5, width: 28.5, fill: "#C01582" }] },
  { y: 14.25, strokes: [{ x: 1.5, width: 21.25, fill: "#EECF01" }] },
  {
    y: 21.25,
    strokes: [
      { x: 1.25, width: 10.65, fill: "#EECF01" },
      { x: 15.25, width: 11.75, fill: "#01EFFC" },
    ],
  },
];

function RiffMark() {
  return (
    <svg
      viewBox="0 0 30 28"
      aria-hidden
      className="h-[0.9em] w-[0.96em] shrink-0 overflow-visible"
    >
      {ROWS.map((row) =>
        row.strokes.map((stroke) => (
          <g key={`${row.y}-${stroke.x}`}>
            <rect
              x={stroke.x - 1}
              y={row.y + 1}
              width={stroke.width}
              height={5.25}
              fill="#000"
            />
            <rect
              x={stroke.x}
              y={row.y}
              width={stroke.width}
              height={5.25}
              fill={stroke.fill}
            />
          </g>
        ))
      )}
    </svg>
  );
}

/**
 * The collaboration lockup: Antenna's wordmark × Riff's (its brush-stroke
 * mark and "Riff" in Playfair Display Black Italic), on the receive page
 * for a writer arriving from Riff. `className` is a display type style; both
 * sides size from it.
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
      <Wordmark className="" />
      <span aria-hidden className="type-ui-body text-ink-muted">
        ×
      </span>
      <span className="inline-flex items-center gap-[0.3em]">
        <RiffMark />
        <span className={`${playfair.className} leading-none`}>Riff</span>
      </span>
    </span>
  );
}
