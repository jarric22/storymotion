import { Fragment } from "react";
import { inlineRuns } from "@/lib/story/inline";

/**
 * A beat's words with their bold and italic (DESIGN-SYSTEM.md → Bold and
 * italic), markers gone. Put it inside the element that sets the type (and
 * `whitespace-pre-line`). `revealed` (in the words' own characters, not
 * the markers) shows the typer's progress: the rest stays laid out but
 * unseen, so lines don't reflow as it types. A font without an italic or a
 * bold (`italic`/`bold` false, or a heading in Gloock) shows those words
 * plain, never a faked slant.
 */
export function InlineText({
  text,
  revealed,
  italic = true,
  bold = true,
  hiddenClassName = "opacity-0",
}: {
  text: string;
  revealed?: number;
  italic?: boolean;
  bold?: boolean;
  /** How the untyped rest is hidden (still taking its room). */
  hiddenClassName?: string;
}) {
  const runs = inlineRuns(text);
  let left = revealed ?? Infinity;
  const shown: React.ReactNode[] = [];
  const hidden: React.ReactNode[] = [];
  runs.forEach((run, i) => {
    const look = `${run.italic && italic ? "italic" : ""} ${run.bold && bold ? "font-bold" : ""}`;
    const styled = look.trim() !== "";
    const piece = (words: string, key: string) =>
      styled ? (
        <span key={key} className={look}>
          {words}
        </span>
      ) : (
        <Fragment key={key}>{words}</Fragment>
      );
    const now = run.text.slice(0, Math.max(0, left));
    const later = run.text.slice(now.length);
    left -= run.text.length;
    if (now) shown.push(piece(now, `s${i}`));
    if (later) hidden.push(piece(later, `h${i}`));
  });
  return (
    <>
      {shown}
      {hidden.length > 0 && (
        <span aria-hidden className={hiddenClassName}>
          {hidden}
        </span>
      )}
    </>
  );
}
