import { Fragment } from "react";
import { inlineRuns } from "@/lib/story/inline";

/**
 * A beat's words with their bold and italic (DESIGN-SYSTEM.md → Bold and
 * italic), markers gone. Put it inside the element that sets the type (and
 * `whitespace-pre-line`). A font without an italic or a bold
 * (`italic`/`bold` false, or a heading in Gloock) shows those words plain,
 * never a faked slant.
 *
 * Typed (`revealed` given, in the words' own characters, as the typer
 * counts): every letter is its own piece, all there from the start, and
 * typing only makes the next one visible. The line is laid out once and
 * nothing about it changes as it types, so no browser re-measures it (two
 * pieces, typed and untyped, made Safari measure the half-typed word
 * differently, and words hopped lines). A typed line keeps this form for
 * as long as it's on screen, so its spacing never changes at the end.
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
  let at = 0;
  return (
    <>
      {inlineRuns(text).map((run, i) => {
        const look =
          `${run.italic && italic ? "italic" : ""} ${run.bold && bold ? "font-bold" : ""}`.trim();
        let words: React.ReactNode = run.text;
        if (revealed !== undefined) {
          words = Array.from(run.text, (letter) => {
            const k = at++;
            return (
              <span key={k} className={k < revealed ? undefined : "invisible"}>
                {letter}
              </span>
            );
          });
        }
        return look ? (
          <span key={i} className={look}>
            {words}
          </span>
        ) : (
          <Fragment key={i}>{words}</Fragment>
        );
      })}
    </>
  );
}
