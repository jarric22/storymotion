import type { Horizontal, TextPosition, Vertical } from "./types";

/**
 * Tailwind classes that place a story's text block from its grid cells
 * (`TextPosition`). Phone (below `md`): a full-width band at the top,
 * center or bottom, its lines aligned left, center or right. Desktop (`md`
 * and up): a column at the top, center or bottom, on the left, center or
 * right, with its lines aligned to that side. Class strings are literal so
 * Tailwind generates them.
 */

const PHONE_V: Record<Vertical, string> = {
  top: "items-start",
  center: "items-center",
  bottom: "items-end",
};

const DESKTOP_V: Record<Vertical, string> = {
  top: "md:items-start",
  center: "md:items-center",
  bottom: "md:items-end",
};

const DESKTOP_H: Record<Horizontal, string> = {
  left: "md:justify-start",
  center: "md:justify-center",
  right: "md:justify-end",
};

const DESKTOP_WIDTH: Record<Horizontal, string> = {
  left: "md:w-[min(42%,560px)]",
  center: "md:w-[min(60%,720px)]",
  right: "md:w-[min(42%,560px)]",
};

const PHONE_ALIGN: Record<Horizontal, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

const DESKTOP_ALIGN: Record<Horizontal, string> = {
  left: "md:text-left",
  center: "md:text-center",
  right: "md:text-right",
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
    // Phone margins: the title page's large title gets the widest; text
    // dead centre a little more than the edges, so it sits as a block.
    `absolute inset-0 flex justify-center ${
      wide
        ? "px-8"
        : position.phone.v === "center" && position.phone.h === "center"
          ? "px-6"
          : "px-4"
    }`,
    // Clear the progress bars and status bar above, the home indicator below.
    "pt-[calc(env(safe-area-inset-top)+4rem)] pb-[calc(env(safe-area-inset-bottom)+3rem)]",
    "md:px-16 md:py-16",
    PHONE_V[position.phone.v],
    DESKTOP_V[position.desktop.v],
    DESKTOP_H[position.desktop.h],
  ].join(" ");
}

/**
 * The text block itself: full width on a phone, a column on desktop. Lines
 * align to the phone cell's side on a phone, the column's side on desktop
 * unless `desktopAlign` says otherwise.
 */
export function textBlockClasses(
  position: TextPosition,
  { desktopAlign = position.desktop.h }: { desktopAlign?: Horizontal } = {}
): string {
  return [
    "w-full",
    DESKTOP_WIDTH[position.desktop.h],
    PHONE_ALIGN[position.phone.h],
    DESKTOP_ALIGN[desktopAlign],
  ].join(" ");
}

/**
 * Scroll: the column the text flows in. Full width with a gutter on a
 * phone; on desktop the story's left, centre or right column.
 */
export function scrollColumnClasses(position: TextPosition): string {
  return [
    "flex justify-center px-4 md:px-16",
    DESKTOP_H[position.desktop.h],
  ].join(" ");
}

/** Scroll: the essay block in its column, always left-aligned. */
export function scrollBlockClasses(position: TextPosition): string {
  return ["w-full text-left", DESKTOP_WIDTH[position.desktop.h]].join(" ");
}
