/**
 * Text as a reader sees its characters: an emoji family, a flag or an
 * accented letter is one, however many units it's stored as. Shared by the
 * typer (one step per character) and its drawing (one piece per
 * character), so the two always agree. Each comes with where it starts in
 * the text (UTF-16 units, as `text.length` counts).
 */
const segmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

export function graphemes(text: string): { at: number; char: string }[] {
  if (segmenter) {
    return Array.from(segmenter.segment(text), (s) => ({
      at: s.index,
      char: s.segment,
    }));
  }
  const out: { at: number; char: string }[] = [];
  let at = 0;
  for (const char of text) {
    out.push({ at, char });
    at += char.length;
  }
  return out;
}

/**
 * Scripts whose letters join or reshape with their neighbours (Arabic,
 * the Indic scripts and others). Drawn one letter per piece they'd break
 * apart, so they're revealed a word at a time instead.
 */
export const JOINED =
  /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Mongolian}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Oriya}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}\p{Script=Myanmar}\p{Script=Khmer}\p{Script=Tibetan}\p{Script=Thai}\p{Script=Lao}]/u;
