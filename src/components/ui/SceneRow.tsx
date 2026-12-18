import Image from "next/image";
import type { ReactNode } from "react";
import { focalPosition } from "@/lib/story/focal";
import { isLocalPhoto } from "@/lib/story/media";
import type { FocalPoint } from "@/lib/story/types";

/**
 * A scene's header in the script view (DESIGN-SYSTEM.md → SceneRow): photo
 * thumbnail and mono label on a `surface` bar; the selected scene gets an
 * inset `accent` ring. Tapping it opens the scene's settings. `handle` is
 * the drag handle, owned by the list that sorts the rows.
 */
export function SceneRow({
  number,
  label: name,
  opens = "Scene settings",
  photoSrc,
  photoAlt,
  focal,
  note,
  attention,
  attentionDescription,
  soft = false,
  selected,
  onOpen,
  handle,
}: {
  /** The scene's number; or give `label` for another kind of page. */
  number?: number;
  /** In place of "SC 03", e.g. "TITLE PAGE", "SONG" or "SECTION". */
  label?: string;
  /** What tapping opens, for screen readers. */
  opens?: string;
  photoSrc: string;
  photoAlt: string;
  focal: FocalPoint;
  /** After the number, e.g. "3 BT" or "breather"; leave out for none. */
  note?: string;
  /** A short yellow warning, e.g. a beat too long for its font. */
  attention?: string;
  /** What the warning means, for screen readers (e.g. "short for desktop"). */
  attentionDescription?: string;
  /** The photo may look soft full screen: a small yellow dot on it (drop
   * the original on the desktop Script to swap it in). */
  soft?: boolean;
  selected?: boolean;
  onOpen: () => void;
  handle?: ReactNode;
}) {
  const label = name ?? `SC ${String(number ?? 0).padStart(2, "0")}`;
  return (
    <div
      className={`flex items-center gap-1 rounded-sm bg-surface p-[5px] ${selected ? "ring-1 ring-accent ring-inset" : ""}`}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${[...new Set([label, note, attention, attentionDescription, soft ? "photo may look soft" : undefined])].filter(Boolean).join(", ")}. ${opens}`}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span className="relative h-10 w-14 shrink-0 overflow-hidden rounded-sm bg-bg-sunken">
          <Image
            src={photoSrc}
            alt={photoAlt}
            fill
            sizes="56px"
            unoptimized={isLocalPhoto(photoSrc)}
            className="object-cover"
            style={{ objectPosition: focalPosition(focal) }}
          />
          {soft && (
            <span
              aria-hidden
              className="absolute top-1 right-1 size-2 rounded-full bg-attention ring-1 ring-surface"
            />
          )}
        </span>
        <span className="min-w-0 flex-1 truncate type-label text-ink">
          {label}{" "}
          {attention ? (
            <span className="text-attention">· {attention}</span>
          ) : (
            note && <span className="text-ink-muted">· {note}</span>
          )}
        </span>
        {attention && (
          <span
            aria-hidden
            className="size-2 shrink-0 rounded-full bg-attention"
          />
        )}
      </button>
      {handle}
    </div>
  );
}
