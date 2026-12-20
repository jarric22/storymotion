import {
  desktopLineAlign,
  type Horizontal,
  type TextPosition,
  type Vertical,
} from "./types";

/**
 * Tailwind classes that place a story's text block from its grid cells
 * (`TextPosition`). Phone (below `md`): a full-width band at the top,
 * center or bottom, its lines aligned left, center or right. Desktop (`md`
 * and up): a column at the top, center or bottom, on the left, center or
 * right, its lines left-aligned (centred in the centre column:
 * `desktopLineAlign`). Class strings are literal so
 * Tailwind generates them.
 */

const PHONE_V: Record<Vertical, string> = {
  top: "items-start",
  center: "items-center",
  bottom: "items-end",
};

const DESKTOP_V: Record<Vertical, string> = {
  top: "desktop:items-start",
  center: "desktop:items-center",
  bottom: "desktop:items-end",
};

const DESKTOP_H: Record<Horizontal, string> = {
  left: "desktop:justify-start",
  center: "desktop:justify-center",
  right: "desktop:justify-end",
};

const DESKTOP_WIDTH: Record<Horizontal, string> = {
  left: "desktop:w-[min(36%,480px)]",
  center: "desktop:w-[min(50%,600px)]",
  right: "desktop:w-[min(36%,480px)]",
};

const PHONE_ALIGN: Record<Horizontal, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

const DESKTOP_ALIGN: Record<Horizontal, string> = {
  left: "desktop:text-left",
  center: "desktop:text-center",
  right: "desktop:text-right",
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
    // Phone margins: the title page's large title gets the widest.
    `absolute inset-0 flex justify-center ${wide ? "px-8" : "px-6"}`,
    // Clear the status bar, progress bars and auto-play button above (12px
    // under the button); keep bottom text up off the very edge of the screen.
    "pt-[calc(env(safe-area-inset-top)+5rem)] pb-[calc(env(safe-area-inset-bottom)+4rem)]",
    "desktop:px-16 desktop:py-16",
    PHONE_V[position.phone.v],
    DESKTOP_V[position.desktop.v],
    DESKTOP_H[position.desktop.h],
  ].join(" ");
}

/**
 * The text block itself: full width on a phone, a column on desktop. Lines
 * align to the phone cell's side on a phone; on desktop left, or centred
 * in the centre column (`desktopLineAlign`), unless `desktopAlign` says
 * otherwise.
 */
export function textBlockClasses(
  position: TextPosition,
  {
    desktopAlign = desktopLineAlign(position.desktop.h),
  }: { desktopAlign?: Horizontal } = {}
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
    "flex justify-center px-4 desktop:px-16",
    DESKTOP_H[position.desktop.h],
  ].join(" ");
}

/** Scroll: the essay block in its column, always left-aligned. */
export function scrollBlockClasses(position: TextPosition): string {
  return ["w-full text-left", DESKTOP_WIDTH[position.desktop.h]].join(" ");
}
