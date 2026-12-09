import type {
  DesktopTextPosition,
  PhoneTextPosition,
  TextAlign,
  TextPosition,
} from "./types";

/**
 * Tailwind classes that place a story's text block. Phone (below `md`) puts
 * a full-width band at the bottom, center or top; desktop (`md` and up) puts
 * a column on the left, center or right. Class strings are literal so
 * Tailwind generates them.
 */

const PHONE_FRAME: Record<PhoneTextPosition, string> = {
  bottom: "items-end",
  center: "items-center",
  top: "items-start",
};

const DESKTOP_FRAME: Record<DesktopTextPosition, string> = {
  left: "md:justify-start",
  center: "md:justify-center",
  right: "md:justify-end",
};

const DESKTOP_BLOCK: Record<DesktopTextPosition, string> = {
  left: "md:w-[min(42%,560px)]",
  center: "md:w-[min(60%,720px)]",
  right: "md:w-[min(42%,560px)]",
};

const ALIGN: Record<TextAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

/**
 * Fills the stage and positions the block. Phone padding keeps text clear of
 * the edges, the status bar and the home indicator. `wide` gives the title
 * page a roomier phone margin (`space-8`) for its large title.
 */
export function textFrameClasses(
  position: TextPosition,
  { wide = false }: { wide?: boolean } = {}
): string {
  return [
    `absolute inset-0 flex justify-center ${wide ? "px-8" : "px-4"}`,
    // Clear the progress bars and status bar above, the home indicator below.
    "pt-[calc(env(safe-area-inset-top)+4rem)] pb-[calc(env(safe-area-inset-bottom)+3rem)]",
    "md:items-center md:px-16 md:py-16",
    PHONE_FRAME[position.phone],
    DESKTOP_FRAME[position.desktop],
  ].join(" ");
}

/** The text block itself: full width on a phone, a column on desktop. */
export function textBlockClasses(
  position: TextPosition,
  align: TextAlign
): string {
  return ["w-full", DESKTOP_BLOCK[position.desktop], ALIGN[align]].join(" ");
}

/**
 * Scroll: the column the text flows in. Full width with a gutter on a
 * phone; on desktop the story's left, centre or right column.
 */
export function scrollColumnClasses(position: TextPosition): string {
  return [
    "flex justify-center px-4 md:px-16",
    DESKTOP_FRAME[position.desktop],
  ].join(" ");
}
