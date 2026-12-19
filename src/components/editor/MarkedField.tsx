import type { Ref, TextareaHTMLAttributes } from "react";
import { type Mark, markerPieces, toggleMark } from "@/lib/story/inline";

/**
 * A beat's text field with its bold and italic markers shown faintly
 * (DESIGN-SYSTEM.md → Bold and italic). A textarea over a copy of its own
 * text: the textarea's letters are clear (its caret and selection show as
 * usual) and the copy behind draws the words in the field's colour and the
 * markers in `ink-faint`. Same font, size, spacing and wrapping, so every
 * letter sits exactly under the caret; the field never shows the bold or
 * italic itself, only the markers. The textarea sizes the field.
 * Cmd/Ctrl+B and Cmd/Ctrl+I toggle the marks on the selection (only those
 * `marks` allows), keeping it selected.
 */
export function MarkedField({
  value,
  className = "",
  fieldClassName,
  textareaClassName = "",
  colorClassName,
  marks,
  onFormatted,
  onKeyDown,
  ref,
  ...props
}: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "className"> & {
  value: string;
  /** The wrapper: where the field sits and how wide. */
  className?: string;
  /** Type, padding and spacing, shared by the textarea and the copy. */
  fieldClassName: string;
  /** The textarea alone (outline, resize, placeholder). */
  textareaClassName?: string;
  /** The words' colour (and shadow), drawn by the copy. */
  colorClassName: string;
  /** Which marks the shortcuts may toggle (the font's, not a heading's). */
  marks: Record<Mark, boolean>;
  /** A shortcut changed the text: the new text and its selection. */
  onFormatted: (text: string, start: number, end: number) => void;
  ref?: Ref<HTMLTextAreaElement>;
}) {
  return (
    <div className={`relative ${className}`}>
      {/* `data-field-text`: on iOS, small text fields type at 16px (no
          zoom on focus; globals.css); the copy gets the same size, or the
          caret and the words drift apart. */}
      <div
        aria-hidden
        data-field-text
        className={`${fieldClassName} ${colorClassName} pointer-events-none absolute inset-0 overflow-hidden break-words whitespace-pre-wrap`}
      >
        {markerPieces(value).map((piece, i) =>
          piece.marker ? (
            <span key={i} className="text-ink-faint">
              {piece.text}
            </span>
          ) : (
            piece.text
          )
        )}
      </div>
      <textarea
        ref={ref}
        value={value}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
          const key = event.key.toLowerCase();
          const mark: Mark | null =
            key === "b" ? "bold" : key === "i" ? "italic" : null;
          if (!mark) return;
          event.preventDefault();
          if (!marks[mark]) return;
          const field = event.currentTarget;
          const next = toggleMark(
            value,
            field.selectionStart,
            field.selectionEnd,
            mark
          );
          if (next.text === value) return;
          onFormatted(next.text, next.start, next.end);
          // After the new text is in: the same words still selected.
          requestAnimationFrame(() =>
            field.setSelectionRange(next.start, next.end)
          );
        }}
        className={`${fieldClassName} ${textareaClassName} relative block w-full text-transparent caret-ink [text-shadow:none]`}
        {...props}
      />
    </div>
  );
}
