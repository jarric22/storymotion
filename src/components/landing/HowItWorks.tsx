import {
  GoogleDocsMark,
  InstagramMark,
  SubstackMark,
} from "@/components/import/LinkSources";
import { PlusIcon } from "@/components/ui/icons";
import { type Cta, TvToLastCall } from "./TvToLastCall";
import { AntennaMark } from "./Wordmark";

/** Where a writer's words already are, or a new story from nothing. */
const RECEIVE = [
  { name: "Substack", mark: <SubstackMark /> },
  { name: "Google Docs", mark: <GoogleDocsMark /> },
  {
    name: "New",
    mark: (
      <span className="flex text-ink-soft [&_svg]:size-[0.8em]">
        <PlusIcon />
      </span>
    ),
  },
];

/** Where their readers already are. */
const BROADCAST = [
  { name: "Substack", mark: <SubstackMark /> },
  { name: "Instagram", mark: <InstagramMark /> },
  { name: "antenna.page", mark: <AntennaMark className="text-[0.62em]" /> },
];

/** The wires' drawing, in its own units: three tiles a side, 80 tall with
 * 24 between (their centres), all meeting Antenna in the middle. */
const W = 600;
const H = 288;
const MID = H / 2;
/** The mark's size (its type size, px), and where its TV's screen sits:
 * the mark (viewBox 151 tall, 1.87em) is centred on the wires' middle, and
 * its TV body (y 42 to 122 of -26 to 125) is lower than its middle. */
const MARK_PX = 88;
const TV_Y = MID + ((82 - 49.5) * (1.87 * MARK_PX)) / 151;
const ROWS = [40, 144, 248];
/** The wires meet in the TV's centre. */
const CENTRE = W / 2;
/** A dot a wire, in the colour bars' colours, in then out. */
const DOTS = [
  "var(--color-bar-yellow)",
  "var(--color-bar-cyan)",
  "var(--color-bar-green)",
];

const inPath = (y: number) =>
  `M0 ${y} C${CENTRE / 2} ${y} ${CENTRE / 2} ${TV_Y} ${CENTRE} ${TV_Y}`;
const outPath = (y: number) =>
  `M${CENTRE} ${TV_Y} C${CENTRE * 1.5} ${TV_Y} ${CENTRE * 1.5} ${y} ${W} ${y}`;

/**
 * How it works (DESIGN-SYSTEM.md → Landing → How it works), from the brand
 * deck's slide: Receive (where writers already write, Substack and
 * Google Docs, or New, a story started here), Transform (Antenna, in the middle, and nothing more),
 * Broadcast (where readers already are: Substack, Instagram,
 * antenna.page). From lg, wires run from each source into the mark and
 * out to each place, colour-bar dots travelling along them; below lg, the
 * three stack. Reduced motion: the wires, no dots.
 */
export function HowItWorks({
  cta,
}: {
  /** The last call's button: sign up, or Your stories once signed in. */
  cta: Cta;
}) {
  const heading = (id?: string) => (
    <>
      <p className="type-label text-ink-faint">How it works</p>
      <h2
        id={id}
        className="mt-4 type-display-cover text-balance text-ink lg:type-display-cover-wide"
      >
        From where you write, to where your readers are.
      </h2>
    </>
  );
  return (
    <section aria-labelledby="how-it-works" className="snap-start">
      {/* The diagram (side by side from lg, standing up below), then the
          TV becoming a laptop with the editor on it, then folding back
          into the TV over the last call (`TvToLastCall` finds whichever
          mark shows). */}
      <TvToLastCall cta={cta}>
        <div>
          {heading("how-it-works")}
          <div className="mt-16 hidden grid-cols-[260px_minmax(0,1fr)_260px] gap-x-0 lg:grid">
            <Label>Receive</Label>
            <Label>Transform</Label>
            <Label>Broadcast</Label>
            <Tiles items={RECEIVE} />
            <div className="relative">
              <Wires />
              <div className="absolute inset-0 flex items-center justify-center text-ink">
                <TvMark px={MARK_PX} />
              </div>
            </div>
            <Tiles items={BROADCAST} />
          </div>
          <div className="mt-10 lg:hidden">
            <Signal />
          </div>
        </div>
      </TvToLastCall>
    </section>
  );
}

/** The mark with its TV's screen filled, so the wires run into the set
 * and the dots vanish inside it (sized in the mark's em: its body, x 14 to
 * 126, y 42 to 122, of the viewBox). `TvToLastCall` moves it from here. */
function TvMark({ px }: { px: number }) {
  return (
    <span data-tv-mark className="relative flex" style={{ fontSize: px }}>
      <span
        aria-hidden
        data-tv-screen
        className="absolute bg-bg"
        style={{
          left: "0.05em",
          top: "0.84em",
          width: "1.39em",
          height: "0.99em",
          borderRadius: "0.22em",
        }}
      />
      <AntennaMark className="relative" />
    </span>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-5 text-center type-label text-ink-muted">{children}</p>
  );
}

/** A column of service tiles (`grid`: two by two, below lg). */
function Tiles({
  items,
}: {
  items: { name: string; mark: React.ReactNode }[];
}) {
  return (
    <ul className="flex flex-col gap-6">
      {items.map(({ name, mark }) => (
        <li
          key={name}
          className="flex h-20 items-center gap-4 rounded-md border border-border bg-surface px-4"
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-sm bg-control text-[28px] text-ink">
            {mark}
          </span>
          <span className="truncate type-ui-heading text-ink">{name}</span>
        </li>
      ))}
    </ul>
  );
}

/** The wires: each source curving into the mark, the mark curving out to
 * each place, a dot riding each, one after another. */
function Wires() {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className="absolute inset-0 size-full"
    >
      {ROWS.map((y) => (
        <g key={y}>
          <path
            d={inPath(y)}
            fill="none"
            className="stroke-border-strong"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={outPath(y)}
            fill="none"
            className="stroke-border-strong"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </g>
      ))}
      {ROWS.map((y, i) => (
        <g key={`dots-${y}`} className="motion-reduce:hidden">
          <Dot path={inPath(y)} color={DOTS[i]} begin={0.3 + i * 0.3} />
          <Dot
            path={outPath(y)}
            color={DOTS[(i + 1) % DOTS.length]}
            begin={1.5 + i * 0.3}
          />
        </g>
      ))}
    </svg>
  );
}

/** A dot riding a wire, again and again; unseen until its first ride. */
function Dot({
  path,
  color,
  begin,
}: {
  path: string;
  color: string;
  begin: number;
}) {
  return (
    <circle r="5" fill={color} opacity="0">
      <set attributeName="opacity" to="1" begin={`${begin}s`} />
      <animateMotion
        dur="2.4s"
        begin={`${begin}s`}
        repeatCount="indefinite"
        path={path}
      />
    </circle>
  );
}

/** Below lg: the signal, standing up. The sources glide by in a ticker
 * (logo and name), a signal pours into the TV (no label on phones), another spreads
 * down to the places, gliding by the other way. Reduced motion: still. */
function Signal() {
  return (
    <div className="flex flex-col items-center">
      <Label>Receive</Label>
      <Ticker items={RECEIVE} />
      <Waves into />
      <TvMark px={64} />
      <Waves />
      <Ticker items={BROADCAST} reverse />
      <p className="mt-5 text-center type-label text-ink-muted">Broadcast</p>
    </div>
  );
}

/** A row of services gliding sideways forever (four copies, so it never
 * runs out), faded at both edges, full bleed. */
function Ticker({
  items,
  reverse = false,
}: {
  items: { name: string; mark: React.ReactNode }[];
  reverse?: boolean;
}) {
  const loop = [...items, ...items, ...items, ...items];
  return (
    <div className="signal-ticker -mx-6 w-[calc(100%+3rem)] self-stretch overflow-hidden md:-mx-8 md:w-[calc(100%+4rem)]">
      <ul
        className={`signal-ticker-track flex w-max gap-3 ${reverse ? "signal-ticker-reverse" : ""}`}
      >
        {loop.map(({ name, mark }, i) => (
          <li
            key={`${name}-${i}`}
            // The repeats are for the eye only.
            aria-hidden={i >= items.length || undefined}
            className="flex h-14 shrink-0 items-center gap-3 rounded-md border border-border bg-surface pr-5 pl-3"
          >
            <span className="flex size-9 items-center justify-center rounded-sm bg-control text-[22px] text-ink">
              {mark}
            </span>
            <span className="type-ui-body whitespace-nowrap text-ink">
              {name}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The signal between a ticker and the TV: three arcs, like radio waves,
 * lighting one after another, top to bottom. Into the TV (`in`) they
 * narrow, as if gathering into it; out of it they widen, spreading out.
 * Reduced motion: still, half lit. */
function Waves({ into = false }: { into?: boolean }) {
  // Half-widths, top to bottom.
  const widths = into ? [22, 15, 8] : [8, 15, 22];
  return (
    <svg
      aria-hidden
      width="56"
      height="44"
      viewBox="0 0 56 44"
      fill="none"
      className="my-2 text-ink"
    >
      {widths.map((w, i) => {
        const y = 8 + i * 13;
        return (
          <path
            key={i}
            d={`M${28 - w} ${y} Q28 ${y + 9} ${28 + w} ${y}`}
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            className="signal-wave"
            style={{ animationDelay: `${i * 0.22 + (into ? 0 : 0.66)}s` }}
          />
        );
      })}
    </svg>
  );
}
