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
  /** Left out: no photo yet (a story's title page before its first
   * scene), an empty thumbnail. */
  photoSrc?: string;
  photoAlt: string;
  focal: FocalPoint;
  /** After the number, e.g. "3 BT" or "breather"; leave out for none. */
  note?: string;
  /** A short yellow warning, e.g. a beat too long for its font. */
  attention?: string;
  /** What the warning means, for screen readers (e.g. "short for desktop"). */
  attentionDescription?: string;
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
        aria-label={`${[...new Set([label, note, attention, attentionDescription])].filter(Boolean).join(", ")}. ${opens}`}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span className="relative h-10 w-14 shrink-0 overflow-hidden rounded-sm bg-bg-sunken">
          {photoSrc && (
            <Image
              src={photoSrc}
              alt={photoAlt}
              fill
              sizes="56px"
              unoptimized={isLocalPhoto(photoSrc)}
              className="object-cover"
              style={{ objectPosition: focalPosition(focal) }}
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
