"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "./Button";
import { TrashIcon } from "./icons";

/**
 * Remove something, confirmed the way the photo picker's delete is
 * (DESIGN-SYSTEM.md → RemoveButton): the first tap arms it (an `ink` button
 * with the trash can, focused), a tap on the trash can removes, and a tap
 * anywhere else or Escape cancels.
 */
export function RemoveButton({
  label,
  confirmLabel = label,
  note,
  disabled,
  onRemove,
}: {
  /** The resting button, e.g. "Remove scene". */
  label: string;
  /** The armed button, e.g. "Remove scene 3". */
  confirmLabel?: string;
  /** Shown above while armed: what removing does, e.g. where text goes. */
  note?: string;
  disabled?: boolean;
  onRemove: () => void;
}) {
  const [armed, setArmed] = useState(false);
  const confirm = useRef<HTMLDivElement>(null);
  // While armed, a press anywhere but the trash can cancels (as the photo
  // picker's delete does).
  useEffect(() => {
    if (!armed) return;
    const cancel = (event: PointerEvent) => {
      if (!confirm.current?.contains(event.target as Node)) setArmed(false);
    };
    document.addEventListener("pointerdown", cancel, true);
    return () => document.removeEventListener("pointerdown", cancel, true);
  }, [armed]);
  if (!armed) {
    return (
      <Button
        variant="secondary"
        className="w-full"
        disabled={disabled}
        onClick={() => setArmed(true)}
      >
        {label}
      </Button>
    );
  }
  return (
    <div ref={confirm} className="flex flex-col gap-3">
      {note && (
        <p aria-live="polite" className="type-ui-small text-ink-muted">
          {note}
        </p>
      )}
      <Button
        className="w-full gap-2 aria-disabled:cursor-default aria-disabled:opacity-50"
        autoFocus
        // Not `disabled`: a disabled button drops its focus, and Escape and
        // tabbing away need it. A press while disabled (e.g. "Deleting…")
        // does nothing, so the action never runs twice.
        aria-disabled={disabled || undefined}
        onClick={(event) => {
          if (disabled) return;
          // Safari doesn't focus a pressed button; keep focus here, so
          // Escape still cancels if the action fails and stays armed.
          event.currentTarget.focus();
          onRemove();
        }}
        // Tabbing away cancels. A press elsewhere cancels through the
        // pointerdown listener. Safari doesn't focus a pressed button: the
        // press on this one moves focus to nothing, or to the sheet around
        // it (a dialog), so focus leaving for an ancestor isn't a cancel.
        onBlur={(event) => {
          const next = event.relatedTarget;
          if (next && !next.contains(event.currentTarget)) setArmed(false);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          // Cancel this, not the sheet around it.
          event.preventDefault();
          event.stopPropagation();
          setArmed(false);
        }}
      >
        <TrashIcon />
        {confirmLabel}
      </Button>
    </div>
  );
}
