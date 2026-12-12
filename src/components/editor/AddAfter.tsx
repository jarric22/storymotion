"use client";

import { useEffect, useRef } from "react";
import { PlusIcon } from "@/components/ui/icons";
import type { SceneKind } from "@/lib/story/types";

const CHOICES: { kind: SceneKind; label: string }[] = [
  { kind: "scene", label: "Scene" },
  { kind: "section", label: "Section" },
  { kind: "song", label: "Song" },
];

/**
 * The "+" under an item in the script. Tapped, it opens in place into the
 * three things that can follow: Scene · Section · Song. A tap anywhere
 * else (or Escape) closes it.
 */
export function AddAfter({
  label,
  open,
  onOpen,
  onClose,
  onPick,
  noSong = false,
}: {
  /** For screen readers, e.g. "Add after scene 3". */
  label: string;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onPick: (kind: SceneKind) => void;
  /** Leave Song out: a song is already next to this spot. */
  noSong?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    box.current?.querySelector("button")?.focus();
    const away = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) onClose();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", escape);
    };
  }, [open, onClose]);

  return (
    <div ref={box} className="flex justify-center py-1">
      {open ? (
        <div role="group" aria-label={label} className="flex gap-1.5">
          {CHOICES.filter((c) => !(noSong && c.kind === "song")).map(
            ({ kind, label: name }) => (
              <button
                key={kind}
                type="button"
                onClick={() => onPick(kind)}
                className="h-8 cursor-pointer rounded-full border border-border-strong px-3.5 type-label text-ink transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-accent"
              >
                {name}
              </button>
            )
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={onOpen}
          aria-label={label}
          className="flex size-7 cursor-pointer items-center justify-center rounded-full border border-control text-ink-faint transition-colors hover:border-border-strong hover:text-ink focus-visible:outline-2 focus-visible:outline-accent [&_svg]:size-4"
        >
          <PlusIcon />
        </button>
      )}
    </div>
  );
}
