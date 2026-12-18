"use client";

import { PhotoSize } from "@/components/ui/PhotoSize";
import Image from "next/image";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { DEVICES } from "@/components/editor/DeviceFrame";
import {
  CheckIcon,
  ChevronLeftIcon,
  CloseIcon,
  TrashIcon,
  SwapIcon,
} from "@/components/ui/icons";
import { Segmented } from "@/components/ui/Segmented";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { isSmall } from "@/lib/import/plan";
import type { ImportPhoto } from "@/lib/import/source";
import type { Screen } from "@/lib/story/types";

/** One photo the preview can show, in the order of the arrows. */
export interface PreviewPhoto {
  key: string;
  /** Its place in the story (1, 2…): where a removed photo's words go. */
  number: number;
  /** What the story will use now. */
  photo: ImportPhoto;
  /** The source's own copy, when an original was swapped in (Not a match
   * puts it back). */
  before: ImportPhoto | null;
  /** Where its words go if it's removed (a scene number), or null. */
  wordsTo: number | null;
}

/** An icon button over the photo (DESIGN-SYSTEM.md → Button → Icon
 * button): 44px, square with 4px corners, on a translucent `bg` chip. */
const iconButtonClasses =
  "flex size-11 items-center justify-center rounded-md backdrop-blur-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50 has-[:disabled]:opacity-50";

/**
 * A photo truly full screen, so the writer judges it themselves instead of
 * a pixel count (DESIGN-SYSTEM.md → New story → Photo Check). Everything
 * floats over the photo. On a computer, Phone · Desktop: Desktop fills the
 * window, Phone is a phone's screen at its real size (scaled down only when
 * the window is shorter). On a phone it's the phone screen, filled. A dot
 * by the size: green full size, yellow may look soft. Icon buttons along
 * the bottom: Keep (it's decided: on to the next), Swap (any file in its
 * place) and Remove (a second tap confirms). After a swap, Old · New, and
 * Keep keeps whichever is showing; a full-size swap first plays the reveal
 * (old wiping away to new) and leaves only Old · New and Keep. A keeper
 * (`decided`) has no Keep until a swap. Arrows, arrow keys and a swipe
 * move between the photos given: one group's, worth a check or KEEPERS. A native modal dialog:
 * Escape closes, focus stays inside.
 */
export function PhotoPreview({
  photos,
  index,
  onIndex,
  onClose,
  reveal,
  busy = false,
  onKeep,
  decided = false,
  onReplace,
  onRemove,
}: {
  photos: PreviewPhoto[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
  /** A full-size swap just landed on this photo: play the reveal (the old
   * copy wiping away to the new). */
  reveal: boolean;
  /** A swap is being read: every action and the arrows wait. */
  busy?: boolean;
  /** Keep what's showing: New, or Old (the source's copy back). */
  onKeep: (key: string, choice: "old" | "new") => void;
  /** KEEPERS: already decided, so no Keep (closing is done), only Swap and
   * Remove; after a swap, Keep comes back to choose Old or New. */
  decided?: boolean;
  onReplace: (key: string, file: File) => void;
  /** Left out when there's only one photo. */
  onRemove?: (key: string) => void;
}) {
  const desktopWindow = useIsDesktop();
  const [chosen, setChosen] = useState<Screen>("desktop");
  // A phone shows the phone screen only: a desktop can't be judged at a
  // phone's size.
  const screen: Screen = desktopWindow ? chosen : "phone";
  /** After a swap: show the source's copy to compare. */
  const [showBefore, setShowBefore] = useState(false);
  /** Remove was tapped once: the next tap removes. */
  const [arming, setArming] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const wipe = useRef<HTMLDivElement>(null);
  /** The photo (url) whose reveal has played, or that the writer moved
   * past with Old · New: its old copy is no longer laid over it. */
  const [revealedUrl, setRevealedUrl] = useState<string | null>(null);
  const reduced = usePrefersReducedMotion();
  const touchX = useRef<number | null>(null);

  const current = photos[index];
  const go = (step: number) => {
    if (busy) return;
    const next = index + step;
    if (next < 0 || next >= photos.length) return;
    setShowBefore(false);
    setArming(false);
    onIndex(next);
  };

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);

  // The reveal: the old copy, laid over the new, wipes away left to right.
  const revealUrl = reveal ? photos[index]?.photo.url : undefined;
  useEffect(() => {
    const el = wipe.current;
    if (!el || !revealUrl) return;
    const animation = el.animate(
      [{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 0 100%)" }],
      { duration: 600, easing: "ease-in-out", fill: "forwards", delay: 150 }
    );
    // Played: take the old copy away for good.
    animation.onfinish = () => setRevealedUrl(revealUrl);
    return () => animation.cancel();
  }, [revealUrl]);

  if (!current) return null;
  const shown = showBefore && current.before ? current.before : current.photo;
  const swapped = !!current.before;
  /** A full-size file swapped in: only Old · New and Keep are left. */
  const fullSwap = swapped && !isSmall(current.photo);
  const removeNote =
    current.wordsTo === null
      ? null
      : `Its words join the ${current.wordsTo < current.number ? "photo before it" : "photo after it"}.`;

  return (
    <dialog
      ref={dialog}
      aria-label="Photo, full screen"
      onClose={onClose}
      onKeyDown={(event) => {
        // The arrows move between photos, except in a control that uses
        // them itself (the Phone · Desktop switch).
        if ((event.target as HTMLElement).closest("input")) return;
        if (event.key === "ArrowLeft") go(-1);
        if (event.key === "ArrowRight") go(1);
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-clip bg-bg-sunken p-0 text-ink backdrop:bg-bg-sunken"
    >
      {/* The photo, as the reader shows it, under everything. */}
      <div
        className="absolute inset-0"
        onTouchStart={(event) => {
          touchX.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          const start = touchX.current;
          const end = event.changedTouches[0]?.clientX;
          touchX.current = null;
          if (start == null || end == null) return;
          if (end - start > 50) go(-1);
          if (start - end > 50) go(1);
        }}
      >
        <Stage screen={screen} desktopWindow={desktopWindow}>
          <Image
            src={shown.url}
            alt=""
            fill
            unoptimized
            className="object-cover"
          />
          {/* The reveal: the old copy over the new, wiping away. */}
          {reveal &&
            current.before &&
            !showBefore &&
            !reduced &&
            revealedUrl !== current.photo.url && (
              <div
                key={current.photo.url}
                ref={wipe}
                aria-hidden
                className="absolute inset-0"
              >
                <Image
                  src={current.before.url}
                  alt=""
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
            )}
          {/* The reader's base darkening over every photo. */}
          <div aria-hidden className="absolute inset-0 bg-scrim-base" />
        </Stage>
      </div>

      {/* Top, over the photo: close, its size (for pros), Phone · Desktop
          (computers). */}
      <header className="absolute inset-x-0 top-0 flex items-center gap-2 bg-linear-to-b from-scrim/60 to-transparent px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-6 sm:px-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex size-11 items-center justify-center rounded-md text-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          <CloseIcon />
        </button>
        <div className="min-w-0 flex-1">
          {/* Green: full size. Yellow: may look soft. */}
          <PhotoSize
            width={shown.width}
            height={shown.height}
            className="text-ink-soft text-shadow-beat"
          />
        </div>
        {desktopWindow && (
          <Segmented
            label="Show on"
            hideLabel
            quiet
            value={chosen}
            onChange={setChosen}
            options={[
              { value: "phone", label: "Phone" },
              { value: "desktop", label: "Desktop" },
            ]}
          />
        )}
      </header>

      {photos.length > 1 && (
        <>
          <Arrow
            side="left"
            disabled={busy || index === 0}
            onClick={() => go(-1)}
          />
          <Arrow
            side="right"
            disabled={busy || index === photos.length - 1}
            onClick={() => go(1)}
          />
        </>
      )}

      {/* Bottom, over the photo: the actions, as icon buttons. */}
      <footer className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 bg-linear-to-t from-scrim/70 to-transparent px-4 pt-10 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {swapped && (
          <div className="w-full max-w-48">
            <Segmented
              label="Compare"
              hideLabel
              value={showBefore ? "before" : "after"}
              onChange={(value) => {
                // Comparing by hand: the reveal is over.
                setRevealedUrl(current.photo.url);
                setShowBefore(value === "before");
              }}
              options={[
                { value: "before", label: "Old" },
                { value: "after", label: "New" },
              ]}
            />
          </div>
        )}
        {arming && (
          <p
            aria-live="polite"
            className="type-ui-small text-ink text-shadow-beat"
          >
            {removeNote
              ? `${removeNote} Tap again to remove.`
              : "Tap again to remove."}
          </p>
        )}
        <div className="flex items-start gap-6">
          {(!decided || swapped) && (
            <Action label="Keep">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const choice = swapped && showBefore ? "old" : "new";
                  setShowBefore(false);
                  onKeep(current.key, choice);
                }}
                aria-label={
                  swapped
                    ? `Keep the ${showBefore ? "old" : "new"} photo`
                    : "Keep this photo"
                }
                className={`${iconButtonClasses} bg-bg/80 text-ink hover:bg-bg`}
              >
                <CheckIcon />
              </button>
            </Action>
          )}
          {!fullSwap && (
            <Action label="Swap">
              <label
                aria-label="Swap this photo for another"
                className={`${iconButtonClasses} cursor-pointer bg-bg/80 text-ink hover:bg-bg has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent`}
              >
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  disabled={busy}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) onReplace(current.key, file);
                  }}
                />
                <SwapIcon />
              </label>
            </Action>
          )}
          {onRemove && !fullSwap && (
            <Action label="Remove">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  arming ? onRemove(current.key) : setArming(true)
                }
                onBlur={() => setArming(false)}
                aria-label={
                  arming ? "Remove this photo now" : "Remove this photo"
                }
                className={`${iconButtonClasses} ${arming ? "bg-ink text-on-ink" : "bg-bg/80 text-ink hover:bg-bg"}`}
              >
                <TrashIcon />
              </button>
            </Action>
          )}
        </div>
      </footer>
    </dialog>
  );
}

/** An action's icon button and its name under it (`label-small`). */
function Action({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      {children}
      <span
        aria-hidden
        className="type-label-small text-ink-soft text-shadow-beat"
      >
        {label.toUpperCase()}
      </span>
    </div>
  );
}

/**
 * Where the photo is drawn: the whole window, or (Phone on a computer) a
 * 390 × 844 screen at its real size, centred, scaled down only to fit.
 * Never bigger than the real screen: a preview blown up looks softer than
 * the reader ever would.
 */
function Stage({
  screen,
  desktopWindow,
  children,
}: {
  screen: Screen;
  desktopWindow: boolean;
  children: ReactNode;
}) {
  const space = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<{ width: number; height: number } | null>(
    null
  );
  useLayoutEffect(() => {
    const el = space.current;
    if (!el) return;
    const measure = () =>
      setRoom({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const fills = screen === "desktop" || !desktopWindow;
  const device = DEVICES[screen];
  const scale = room
    ? Math.min(1, room.width / device.width, room.height / device.height)
    : 0;

  return (
    <div ref={space} className="absolute inset-0">
      {fills ? (
        <div className="absolute inset-0 overflow-hidden">{children}</div>
      ) : (
        room &&
        scale > 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="relative overflow-hidden rounded-md shadow-float"
              style={{
                width: device.width * scale,
                height: device.height * scale,
              }}
            >
              {children}
            </div>
          </div>
        )
      )}
    </div>
  );
}

/** Previous / next, over the photo's sides (44px icon buttons, `bg`/80). */
function Arrow({
  side,
  disabled,
  onClick,
}: {
  side: "left" | "right";
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={side === "left" ? "Previous photo" : "Next photo"}
      className={`absolute top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-md bg-bg/80 text-ink backdrop-blur-sm transition-opacity hover:bg-bg focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-0 ${side === "left" ? "left-3" : "right-3"}`}
    >
      <span className={side === "right" ? "rotate-180" : ""}>
        <ChevronLeftIcon />
      </span>
    </button>
  );
}
