import { MOTION } from "./motion";

const COMMA = /[,;:]/;
const SENTENCE_END = /[.!?]/;
/** Closing quotes and brackets that can follow a sentence end. */
const CLOSER = /["'”’)\]]/;

/**
 * When each character of a typed beat appears, in ms from the start:
 * `MOTION.typer.charsPerSecond`, with a pause after commas and a longer one
 * after the end of a sentence (and any closing quote after it), and a little
 * more at a line break, on top of either.
 */
export function typerSchedule(text: string): number[] {
  const { charsPerSecond, commaPauseMs, sentencePauseMs, lineBreakPauseMs } =
    MOTION.typer;
  const step = 1000 / charsPerSecond;
  const times: number[] = [];
  let t = 0;
  for (let i = 0; i < text.length; i++) {
    times.push(t);
    t += step;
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
    }
    // Once per break, however many blank lines follow.
    if (next === "\n" && ch !== "\n") t += lineBreakPauseMs;
  }
  return times;
}

/** How many characters are visible `elapsedMs` into typing. */
export function revealedAt(schedule: number[], elapsedMs: number): number {
  let n = 0;
  while (n < schedule.length && schedule[n] <= elapsedMs) n++;
  return n;
}
