import { graphemes } from "./graphemes";
import { MOTION } from "./motion";

const COMMA = /[,;:]/;
const SENTENCE_END = /[.!?…]/;
/** Closing quotes and brackets that can follow a sentence end. */
const CLOSER = /["'”’)\]]/;

/**
 * When each character of a typed beat appears, in ms from the start:
 * `MOTION.typer.charsPerSecond`, with a pause after commas and a longer one
 * after the end of a sentence (and any closing quote after it), a little
 * longer after an ellipsis ("..." or "…": a trailing-off), and a little
 * more at a line break, on top of any of them.
 */
export function typerSchedule(text: string): number[] {
  const {
    charsPerSecond,
    commaPauseMs,
    sentencePauseMs,
    ellipsisExtraMs,
    lineBreakPauseMs,
  } = MOTION.typer;
  const step = 1000 / charsPerSecond;
  const times: number[] = [];
  let t = 0;
  // One step per character a reader sees: an emoji family or a flag
  // appears in one step, its hidden units at the same moment.
  for (const { at, char } of graphemes(text)) {
    for (let unit = 0; unit < char.length; unit++) times.push(t);
    t += step;
    // Its last unit, for the pauses after it.
    const i = at + char.length - 1;
    const ch = text[i];
    const next = text[i + 1];
    if (COMMA.test(ch)) {
      t += commaPauseMs;
    } else if (
      (SENTENCE_END.test(ch) || CLOSER.test(ch)) &&
      next !== undefined &&
      /\s/.test(next) &&
      SENTENCE_END.test(CLOSER.test(ch) ? (text[i - 1] ?? "") : ch)
    ) {
      t += sentencePauseMs;
      // The mark that ended it (before any closing quote).
      const end = CLOSER.test(ch) ? i - 1 : i;
      if (isEllipsis(text, end)) t += ellipsisExtraMs;
    }
    // Once per break, however many blank lines follow.
    if (next === "\n" && ch !== "\n") t += lineBreakPauseMs;
  }
  return times;
}

/** Whether the mark at `at` ends an ellipsis: "…", or the last of "...". */
export function isEllipsis(text: string, at: number): boolean {
  return (
    text[at] === "…" ||
    (text[at] === "." && text[at - 1] === "." && text[at - 2] === ".")
  );
}

/** How many characters are visible `elapsedMs` into typing. */
export function revealedAt(schedule: number[], elapsedMs: number): number {
  let n = 0;
  while (n < schedule.length && schedule[n] <= elapsedMs) n++;
  return n;
}
