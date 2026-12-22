import {
  GoogleDocsMark,
  InstagramMark,
  SubstackMark,
} from "@/components/import/LinkSources";
import { PlusIcon } from "@/components/ui/icons";
import type { FeaturedStory } from "@/lib/story/featured";
import { type Cta, LastCall, StillLaptop, TvToLaptop } from "./TvToLaptop";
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
  story,
  cta,
}: {
  story: FeaturedStory | null;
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
        From where you write to where they read.
      </h2>
    </>
  );
  return (
    <section aria-labelledby="how-it-works" className="snap-start">
      {/* From lg: the three side by side, wired together, then (part 2)
          the TV becoming a laptop with the editor on it. */}
      <div className="hidden lg:block">
        <TvToLaptop story={story} cta={cta}>
          <div>
            {heading("how-it-works")}
            <div className="mt-16 grid grid-cols-[260px_minmax(0,1fr)_260px] gap-x-0">
              <Label>Receive</Label>
              <Label>Transform</Label>
              <Label>Broadcast</Label>
              <Tiles items={RECEIVE} />
              <div className="relative">
                <Wires />
                <div className="absolute inset-0 flex items-center justify-center text-ink">
                  {/* The TV's screen filled, so the wires run into the
                      set and the dots vanish inside it (sized in the
                      mark's em: its body, x 14 to 126, y 42 to 122, of
                      the viewBox). */}
                  <span
                    data-tv-mark
                    className="relative flex"
                    style={{ fontSize: MARK_PX }}
                  >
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
                </div>
              </div>
              <Tiles items={BROADCAST} />
            </div>
          </div>
        </TvToLaptop>
      </div>

      {/* Below lg: the same, standing up, logos only; then the laptop. */}
      <div className="flex min-h-svh items-center py-24 lg:hidden">
        <div className="scrolly-through mx-auto w-full max-w-[1200px] px-6 md:px-8">
          {heading()}
          <div className="mt-12 flex justify-center">
            <VerticalDiagram />
          </div>
          {story && <StillLaptop story={story} />}
          <div className="mt-24 flex flex-col items-center gap-8 text-ink">
            <AntennaMark className="text-[64px]" />
            <LastCall cta={cta} />
          </div>
        </div>
      </div>
    </section>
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

/* Below lg, the diagram standing up (px): three logos a row, 64 square
   with 36 between, the mark (64px type) between the rows, wires from the
   top row into the TV's centre and out of it to the bottom row. */
const V = { w: 264, tile: 64, gap: 56, markPx: 64 };
const V_XS = [0, 1, 2].map((i) => V.tile / 2 + i * (V.tile + 36));
const V_MID = V.w / 2;
const V_MARK_H = 1.87 * V.markPx;
const V_MARK_W = 1.49 * V.markPx;
const V_MARK_TOP = V.tile + V.gap;
/** The TV body's centre (y 82 of -26 to 125 in the mark's viewBox). */
const V_TV_Y = V_MARK_TOP + ((82 + 26) / 151) * V_MARK_H;
const V_BOTTOM = V_MARK_TOP + V_MARK_H + V.gap;
const V_H = V_BOTTOM + V.tile;

const vIn = (x: number) =>
  `M${x} ${V.tile} C${x} ${V.tile + 70} ${V_MID} ${V.tile + 70} ${V_MID} ${V_TV_Y}`;
const vOut = (x: number) =>
  `M${V_MID} ${V_TV_Y} C${V_MID} ${V_BOTTOM - 50} ${x} ${V_BOTTOM - 70} ${x} ${V_BOTTOM}`;

/** How it works on phones: the sources' logos, wired down into the TV,
 * wired on down to the places' logos; Receive above, Broadcast below,
 * Transform beside the mark. Each logo named for screen readers. */
function VerticalDiagram() {
  return (
    <div className="flex flex-col items-center">
      <Label>Receive</Label>
      <div className="relative" style={{ width: V.w, height: V_H }}>
        <svg
          aria-hidden
          width={V.w}
          height={V_H}
          viewBox={`0 0 ${V.w} ${V_H}`}
          className="absolute inset-0 overflow-visible"
        >
          {V_XS.map((x) => (
            <g key={x}>
              <path
                d={vIn(x)}
                fill="none"
                className="stroke-border-strong"
                strokeWidth="2"
              />
              <path
                d={vOut(x)}
                fill="none"
                className="stroke-border-strong"
                strokeWidth="2"
              />
            </g>
          ))}
          {V_XS.map((x, i) => (
            <g key={`dots-${x}`} className="motion-reduce:hidden">
              <Dot path={vIn(x)} color={DOTS[i]} begin={0.3 + i * 0.3} />
              <Dot
                path={vOut(x)}
                color={DOTS[(i + 1) % DOTS.length]}
                begin={1.5 + i * 0.3}
              />
            </g>
          ))}
        </svg>

        <LogoRow items={RECEIVE} top={0} />
        <span
          className="absolute flex text-ink"
          style={{
            left: V_MID - V_MARK_W / 2,
            top: V_MARK_TOP,
            fontSize: V.markPx,
          }}
        >
          <span
            aria-hidden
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
        <p
          className="absolute type-label text-ink-muted"
          style={{ left: V_MID + V_MARK_W / 2 + 12, top: V_TV_Y - 8 }}
        >
          Transform
        </p>
        <LogoRow items={BROADCAST} top={V_BOTTOM} />
      </div>
      <p className="mt-5 text-center type-label text-ink-muted">Broadcast</p>
    </div>
  );
}

/** A row of logo tiles, each named for screen readers. */
function LogoRow({
  items,
  top,
}: {
  items: { name: string; mark: React.ReactNode }[];
  top: number;
}) {
  return (
    <ul className="absolute flex" style={{ top, left: 0, gap: 36 }}>
      {items.map(({ name, mark }) => (
        <li
          key={name}
          className="flex items-center justify-center rounded-md border border-border bg-surface text-[32px] text-ink"
          style={{ width: V.tile, height: V.tile }}
        >
          {mark}
          <span className="sr-only">{name}</span>
        </li>
      ))}
    </ul>
  );
}
