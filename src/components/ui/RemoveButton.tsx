"use client";

import { useState } from "react";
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
    <div className="flex flex-col gap-3">
      {note && (
        <p aria-live="polite" className="type-ui-small text-ink-muted">
          {note}
        </p>
      )}
      <Button
        className="w-full gap-2"
        autoFocus
        onClick={onRemove}
        // A tap anywhere else takes the focus: that cancels.
        onBlur={() => setArmed(false)}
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
