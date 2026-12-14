"use client";

import Image from "next/image";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { DEVICES } from "@/components/editor/DeviceFrame";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ChevronLeftIcon, CloseIcon, PlusIcon } from "@/components/ui/icons";
import { RemoveButton } from "@/components/ui/RemoveButton";
import { Segmented } from "@/components/ui/Segmented";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import type { ImportPhoto } from "@/lib/import/source";
import type { Screen } from "@/lib/story/types";

const pad = (n: number) => String(n).padStart(2, "0");

/** One photo the preview can show, in the order of the arrows. */
export interface PreviewPhoto {
  key: string;
  /** Its scene number (SC 03). */
  number: number;
  /** What the story will use now. */
  photo: ImportPhoto;
  /** The source's own copy, when an original was swapped in (Not a match
   * puts it back). */
  before: ImportPhoto | null;
  /** Where its words go if it's removed (a scene number), or null. */
  wordsTo: number | null;
}

/**
 * A photo full screen, so the writer judges it themselves instead of a
 * pixel count (DESIGN-SYSTEM.md → New story → Photo Check). Phone ·
 * Desktop: on a computer, Desktop fills the window and Phone is a phone's
 * screen at its real size (scaled down only when the window is shorter),
 * so softness shows as it really would; on a phone, Phone fills the
 * screen and Desktop shows a desktop's crop across it. Arrows (and arrow
 * keys, and a swipe) move through the photos; Keep closes; Swap in
 * original picks a file. A native modal dialog: Escape closes, focus stays
 * inside.
 */
export function PhotoPreview({
  photos,
  index,
  sourceName,
  onIndex,
  onClose,
  onReplace,
  onUnmatch,
  onRemove,
}: {
  photos: PreviewPhoto[];
  index: number;
  /** The source's name for its copy, e.g. "Riff" (FROM RIFF). */
  sourceName: string;
  onIndex: (index: number) => void;
  onClose: () => void;
  onReplace: (key: string, file: File) => void;
  onUnmatch: (key: string) => void;
  /** Left out when there's only one photo. */
  onRemove?: (key: string) => void;
}) {
  const desktopWindow = useIsDesktop();
  const [screen, setScreen] = useState<Screen>(
    desktopWindow ? "desktop" : "phone"
  );
  /** After a swap: show the source's copy to compare. */
  const [showBefore, setShowBefore] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);

  const current = photos[index];
  const go = (step: number) => {
    const next = index + step;
    if (next < 0 || next >= photos.length) return;
    setShowBefore(false);
    onIndex(next);
  };

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);

  if (!current) return null;
  const shown = showBefore && current.before ? current.before : current.photo;

  return (
    <dialog
      ref={dialog}
      aria-label={`SC ${pad(current.number)} full screen`}
      onClose={onClose}
      onKeyDown={(event) => {
        // The arrows move between photos, except in a control that uses
        // them itself (the Phone · Desktop switch).
        if ((event.target as HTMLElement).closest("input")) return;
        if (event.key === "ArrowLeft") go(-1);
        if (event.key === "ArrowRight") go(1);
      }}
      className="fixed inset-0 m-0 flex h-full max-h-none w-full max-w-none flex-col overflow-clip bg-bg-sunken p-0 text-ink backdrop:bg-bg-sunken"
    >
      {/* Top: close, which photo, its size (for pros), Phone · Desktop. */}
      <header className="flex items-center gap-2 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 sm:px-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex size-11 items-center justify-center rounded-md text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          <CloseIcon />
        </button>
        <p className="min-w-0 flex-1 type-label text-ink">
          SC {pad(current.number)}
          <span className="ml-2 type-label-small text-ink-faint">
            {shown.width} × {shown.height}
          </span>
        </p>
        <Segmented
          label="Show on"
          hideLabel
          quiet
          value={screen}
          onChange={setScreen}
          options={[
            { value: "phone", label: "Phone" },
            { value: "desktop", label: "Desktop" },
          ]}
        />
      </header>

      {/* The photo, as the reader shows it. */}
      <div
        className="relative min-h-0 flex-1"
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
          {/* The reader's base darkening over every photo. */}
          <div aria-hidden className="absolute inset-0 bg-scrim-base" />
        </Stage>

        {photos.length > 1 && (
          <>
            <Arrow side="left" disabled={index === 0} onClick={() => go(-1)} />
            <Arrow
              side="right"
              disabled={index === photos.length - 1}
              onClick={() => go(1)}
            />
          </>
        )}
      </div>

      {/* Bottom: keep it, or swap in the original. */}
      <footer className="mx-auto flex w-full max-w-md flex-col gap-3 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {current.before && (
          <Segmented
            label="Compare"
            hideLabel
            value={showBefore ? "before" : "after"}
            onChange={(value) => setShowBefore(value === "before")}
            options={[
              { value: "before", label: `From ${sourceName}` },
              { value: "after", label: "Original" },
            ]}
          />
        )}
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Keep
          </Button>
          {current.before ? (
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => {
                setShowBefore(false);
                onUnmatch(current.key);
              }}
            >
              Not a match
            </Button>
          ) : (
            <label
              className={`${buttonClasses("primary", "tool")} flex-1 cursor-pointer gap-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent`}
            >
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) onReplace(current.key, file);
                }}
              />
              <PlusIcon />
              Swap in original
            </label>
          )}
        </div>
        {onRemove && (
          <RemoveButton
            label="Remove photo"
            confirmLabel={`Remove SC ${pad(current.number)}`}
            note={
              current.wordsTo === null
                ? undefined
                : `Its words join SC ${pad(current.wordsTo)}.`
            }
            onRemove={() => onRemove(current.key)}
          />
        )}
      </footer>
    </dialog>
  );
}

/**
 * Where the photo is drawn. Desktop on a computer: the whole space. Phone
 * on a computer: a 390 × 844 screen at its real size, centred, scaled down
 * only to fit. Phone on a phone: the whole space. Desktop on a phone: a
 * 1280 × 800 screen's shape across the width (smaller than a real one,
 * said so).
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

  const fills =
    (screen === "desktop" && desktopWindow) ||
    (screen === "phone" && !desktopWindow);
  const device = DEVICES[screen];
  // Never bigger than the real screen: a preview blown up looks softer
  // than the reader ever would.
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
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
            <div
              className="relative overflow-hidden rounded-md shadow-float"
              style={{
                width: device.width * scale,
                height: device.height * scale,
              }}
            >
              {children}
            </div>
            {scale < 1 && (
              <p className="type-label-small text-ink-faint">
                {screen === "desktop"
                  ? "SMALLER THAN A REAL DESKTOP"
                  : "SMALLER THAN A REAL PHONE"}
              </p>
            )}
          </div>
        )
      )}
    </div>
  );
}

/** Previous / next, over the photo's sides (44px, `bg`/80). */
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
      className={`absolute top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-bg/80 text-ink backdrop-blur-sm transition-opacity hover:bg-bg focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-0 ${side === "left" ? "left-3" : "right-3"}`}
    >
      <span className={side === "right" ? "rotate-180" : ""}>
        <ChevronLeftIcon />
      </span>
    </button>
  );
}
