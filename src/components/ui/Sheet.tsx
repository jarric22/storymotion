"use client";

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
} from "react";
import { CloseIcon } from "./icons";

/** Inside the desktop editor's settings panel: sheets render in place. */
const InlineSheets = createContext(false);

/**
 * Sheets inside this render inline, as a plain panel section with the same
 * title and eyebrow (no dialog, no close button): the desktop editor's
 * settings panel (DESIGN-SYSTEM.md → Desktop editor).
 */
export function SheetPanel({ children }: { children: ReactNode }) {
  return <InlineSheets.Provider value={true}>{children}</InlineSheets.Provider>;
}

/** True inside a `SheetPanel`: the sheet is shown inline. */
export function useSheetInline(): boolean {
  return useContext(InlineSheets);
}

/**
 * A bottom sheet over the editor (a native modal dialog, so focus stays
 * inside and Escape closes it). Tapping the dimmed area closes it too, and
 * scrolling anywhere on screen scrolls the sheet.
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
  const inline = useSheetInline();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  if (inline) {
    return (
      <section aria-label={title} className="px-4 pt-4 pb-8 text-ink">
        <div className="mb-4">
          <h2 className="type-display-title">{title}</h2>
          {eyebrow && (
            <p className="mt-1 type-label text-ink-muted">{eyebrow}</p>
          )}
        </div>
        {children}
      </section>
    );
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => {
        // A tap on the dimmed area (outside the sheet itself) closes it.
        const target = event.target as HTMLElement;
        if (target === event.currentTarget || target.dataset.sheetOutside) {
          onClose();
        }
      }}
      // The dialog covers the whole screen and its inner box scrolls, so the
      // sheet scrolls wherever the pointer or finger is, even beside it.
      // `overflow-clip`, not hidden: a hidden box can still be scrolled by
      // the browser (bringing a focused control into view), which would push
      // the whole sheet off screen.
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-clip bg-transparent p-0 text-ink backdrop:bg-bg-sunken/70"
    >
      {/* A plain box does the scrolling, not the dialog itself: touch
          scrolling on a dialog element is unreliable on phones. */}
      <div
        data-sheet-outside="1"
        // `relative` keeps visually hidden inputs (radios) inside the box
        // that scrolls, so focusing one scrolls the sheet, not the dialog.
        className="relative flex h-full touch-pan-y flex-col overflow-y-auto overscroll-contain"
        // Rises to just below the page's header when it says how tall it is
        // (`--sheet-top`), else leaves a little of the page showing.
        style={{ paddingTop: "var(--sheet-top, 12svh)" }}
      >
        <div aria-hidden data-sheet-outside="1" className="flex-1" />
        <div className="mx-auto w-full max-w-md rounded-t-md border-t border-control bg-surface px-4 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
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
      </div>
    </dialog>
  );
}
