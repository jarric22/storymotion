"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { MARK_EM } from "./Wordmark";

/** The drawing's height (px): three tiles a side, 80 tall with 24 between
 * (their centres at `ROWS`), all meeting Antenna in the middle. */
const H = 288;
const MID = H / 2;
const ROWS = [40, 144, 248];
/** The mark's size (its type size, px), and where its TV's screen sits:
 * the mark (viewBox 128 tall, `MARK_EM`) is centred on the wires' middle, and
 * its TV body (y 42 to 120 of -3 to 125) is lower than its middle. */
export const MARK_PX = 88;
const TV_Y = MID + ((81 - 61) * (MARK_EM * MARK_PX)) / 128;
/** A dot a wire, in the colour bars' colours, in then out. */
const DOTS = [
  "var(--color-bar-yellow)",
  "var(--color-bar-cyan)",
  "var(--color-bar-green)",
];

/**
 * How it works' wires (from lg): each source curving into the TV's centre,
 * out of it to each place, a dot riding each, one after another. Drawn at
 * the column's own width (measured), so nothing is stretched and the dots
 * stay round. Reduced motion: the wires, no dots.
 */
export function Wires() {
  const box = useRef<SVGSVGElement | null>(null);
  const [w, setW] = useState(600);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(() =>
      setW(el.getBoundingClientRect().width || 600)
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const centre = w / 2;
  const inPath = (y: number) =>
    `M0 ${y} C${centre / 2} ${y} ${centre / 2} ${TV_Y} ${centre} ${TV_Y}`;
  const outPath = (y: number) =>
    `M${centre} ${TV_Y} C${centre * 1.5} ${TV_Y} ${centre * 1.5} ${y} ${w} ${y}`;

  return (
    <svg
      ref={box}
      aria-hidden
      viewBox={`0 0 ${w} ${H}`}
      className="absolute inset-0 size-full"
    >
      {ROWS.map((y) => (
        <g key={y}>
          <path
            d={inPath(y)}
            fill="none"
            className="stroke-border-strong"
            strokeWidth="2"
          />
          <path
            d={outPath(y)}
            fill="none"
            className="stroke-border-strong"
            strokeWidth="2"
          />
        </g>
      ))}
      {/* Keyed by width: a new drawing starts its dots afresh. */}
      {ROWS.map((y, i) => (
        <g key={`dots-${y}-${w}`} className="motion-reduce:hidden">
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
