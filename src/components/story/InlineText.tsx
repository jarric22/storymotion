"use client";

import { Fragment, useLayoutEffect, useMemo, useRef } from "react";
import { inlineRuns } from "@/lib/story/inline";

/** A run's characters as a reader sees them: an emoji family, a flag or an
 * accented letter stays one piece, never split. */
const segmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

function characters(text: string): string[] {
  return segmenter
    ? Array.from(segmenter.segment(text), (s) => s.segment)
    : Array.from(text);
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
 * piece, all there from the start, and typing only makes the next ones
 * visible. The line is laid out once and nothing about it changes as it
 * types, so no browser re-measures it (two pieces, typed and untyped, made
 * Safari measure the half-typed word differently, and words hopped lines).
 * The pieces are built once per text; each typed letter only switches the
 * visibility of the ones it reached, so a long beat types without
 * rebuilding. A typed line keeps this form for as long as it's on screen,
 * so its spacing never changes.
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
  const holder = useRef<HTMLSpanElement | null>(null);

  // Built once per text: the runs, and in typed form each character a
  // piece of its own, numbered by where it starts (as the typer counts).
  const pieces = useMemo(() => {
    let at = 0;
    return inlineRuns(text).map((run, i) => {
      const look =
        `${run.italic && italic ? "italic" : ""} ${run.bold && bold ? "font-bold" : ""}`.trim();
      const words: React.ReactNode = typed
        ? characters(run.text).map((char) => {
            const start = at;
            at += char.length;
            return (
              <span key={start} data-at={start} className="invisible">
                {char}
              </span>
            );
          })
        : run.text;
      return look ? (
        <span key={i} className={look}>
          {words}
        </span>
      ) : (
        <Fragment key={i}>{words}</Fragment>
      );
    });
  }, [text, italic, bold, typed]);

  // Typing: show the characters the typer has reached (a character shows
  // once its first unit is typed), only touching the ones that change.
  const shown = useRef<{ pieces: unknown; upTo: number }>({
    pieces: null,
    upTo: 0,
  });
  useLayoutEffect(() => {
    const root = holder.current;
    if (!root || revealed === undefined) return;
    const fresh = shown.current.pieces !== pieces;
    const from = fresh ? 0 : Math.min(shown.current.upTo, revealed);
    const to = fresh ? Infinity : Math.max(shown.current.upTo, revealed);
    root.querySelectorAll<HTMLElement>("[data-at]").forEach((el) => {
      const start = Number(el.dataset.at);
      if (start < from || start >= to) return;
      el.classList.toggle("invisible", start >= revealed);
    });
    shown.current = { pieces, upTo: revealed };
  }, [pieces, revealed]);

  if (!typed) return <>{pieces}</>;
  // A plain inline wrapper: no box of its own, so the layout is the same.
  return <span ref={holder}>{pieces}</span>;
}
