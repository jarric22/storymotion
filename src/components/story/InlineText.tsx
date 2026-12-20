"use client";

import { Fragment, useLayoutEffect, useMemo, useRef } from "react";
import { graphemes, JOINED } from "@/lib/story/graphemes";
import { inlineRuns, plainText } from "@/lib/story/inline";

/**
 * A run's pieces for typing, each with where it starts (UTF-16 units, as
 * the typer counts): one per character a reader sees, or a whole word in a
 * script whose letters join (Arabic, the Indic scripts: one letter per
 * piece would break them apart).
 */
function piecesOf(text: string, from: number): { at: number; text: string }[] {
  const out: { at: number; text: string }[] = [];
  for (const m of text.matchAll(/\s+|\S+/g)) {
    const at = from + (m.index ?? 0);
    if (JOINED.test(m[0])) out.push({ at, text: m[0] });
    else {
      for (const g of graphemes(m[0]))
        out.push({ at: at + g.at, text: g.char });
    }
  }
  return out;
}

/**
 * A beat's words with their bold and italic (DESIGN-SYSTEM.md → Bold and
 * italic), markers gone. Put it inside the element that sets the type (and
 * `whitespace-pre-line`). A font without an italic or a bold
 * (`italic`/`bold` false, or a heading in Gloock) shows those words plain,
 * never a faked slant.
 *
 * Typed (`revealed` given, in the words' own characters as the typer
 * counts them, UTF-16 units): every character a reader sees is its own
 * piece (a word, in a joined script), all there from the start, and typing
 * only makes the next ones visible. The line is laid out once and nothing
 * about it changes as it types, so no browser re-measures it (two pieces,
 * typed and untyped, made Safari measure the half-typed word differently,
 * and words hopped lines). The pieces are built once per text (shown from
 * the start when the line is already whole, so it's right before the
 * page's code runs); each typed letter only switches the pieces it
 * reaches. A typed line keeps this form for as long as it's on screen, so
 * its spacing never changes.
 */
export function InlineText({
  text,
  revealed,
  italic = true,
  bold = true,
}: {
  text: string;
  revealed?: number;
  italic?: boolean;
  bold?: boolean;
}) {
  const typed = revealed !== undefined;
  const whole = typed && revealed >= plainText(text).length;
  const holder = useRef<HTMLSpanElement | null>(null);

  // Built once per text: the runs, and in typed form each piece numbered
  // by where it starts.
  const pieces = useMemo(() => {
    const built: React.ReactNode[] = [];
    let at = 0;
    for (const [i, run] of inlineRuns(text).entries()) {
      const look =
        `${run.italic && italic ? "italic" : ""} ${run.bold && bold ? "font-bold" : ""}`.trim();
      const words: React.ReactNode = typed
        ? piecesOf(run.text, at).map((piece) => (
            <span
              key={piece.at}
              data-at={piece.at}
              className={whole ? undefined : "invisible"}
            >
              {piece.text}
            </span>
          ))
        : run.text;
      at += run.text.length;
      built.push(
        look ? (
          <span key={i} className={look}>
            {words}
          </span>
        ) : (
          <Fragment key={i}>{words}</Fragment>
        )
      );
    }
    return built;
  }, [text, italic, bold, typed, whole]);

  // The pieces in order, found once per build, and how far they're shown.
  const shown = useRef<{
    pieces: unknown;
    nodes: HTMLElement[];
    starts: number[];
    upTo: number;
  }>({ pieces: null, nodes: [], starts: [], upTo: 0 });

  // Typing: show the pieces the typer has reached (a piece shows once its
  // first unit is typed), touching only the ones that change.
  useLayoutEffect(() => {
    const root = holder.current;
    if (!root || revealed === undefined) return;
    const state = shown.current;
    let fresh = false;
    if (state.pieces !== pieces) {
      const nodes = Array.from(root.querySelectorAll<HTMLElement>("[data-at]"));
      state.pieces = pieces;
      state.nodes = nodes;
      state.starts = nodes.map((el) => Number(el.dataset.at));
      state.upTo = whole ? Infinity : 0;
      fresh = true;
    }
    // New text: React keeps pieces at the same offsets (their class never
    // changed for it), shown by hand for the old text: set every one.
    const from = fresh ? 0 : Math.min(state.upTo, revealed);
    const to = fresh ? Infinity : Math.max(state.upTo, revealed);
    // The first piece at or after `from` (the starts are in order).
    let lo = 0;
    let hi = state.starts.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (state.starts[mid] < from) lo = mid + 1;
      else hi = mid;
    }
    for (let k = lo; k < state.starts.length && state.starts[k] < to; k++) {
      state.nodes[k].classList.toggle("invisible", state.starts[k] >= revealed);
    }
    state.upTo = revealed;
  }, [pieces, revealed, whole]);

  if (!typed) return <>{pieces}</>;
  // A plain inline wrapper: no box of its own, so the layout is the same.
  return <span ref={holder}>{pieces}</span>;
}
