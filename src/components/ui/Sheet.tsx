"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { CloseIcon } from "./icons";

/**
 * A bottom sheet over the editor (a native modal dialog, so focus stays
 * inside and Escape closes it). Tapping the dimmed backdrop closes it too.
 */
export function Sheet({
  open,
  onClose,
  title,
  eyebrow,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** A mono label under the title, e.g. `SC 02 · 3 BT`. */
  eyebrow?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[88svh] w-full max-w-md overflow-y-auto rounded-t-md border-t border-control bg-surface p-0 text-ink backdrop:bg-bg-sunken/70"
    >
      <div className="px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mb-4 flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="type-display-title">{title}</h2>
            {eyebrow && (
              <p className="mt-1 type-label text-ink-muted">{eyebrow}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-md text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
          >
            <CloseIcon />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
