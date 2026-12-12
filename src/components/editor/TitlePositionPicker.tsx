"use client";

import { PositionGrid } from "@/components/ui/PositionGrid";
import { useSheetInline } from "@/components/ui/Sheet";
import {
  type CoverPosition,
  coverDesktopAlign,
  coverDesktopCell,
  coverPhoneCell,
} from "@/lib/story/types";

/** A title page's places: three bands on phones, three columns on desktop. */
const PHONE_CELLS = (["top", "center", "bottom"] as const).map(coverPhoneCell);
const DESKTOP_CELLS = (["left", "center", "right"] as const).map(
  coverDesktopCell
);

/**
 * Where a title sits on a title page (the story's, or a section's): a
 * phone band and a desktop column, drawn as the two screens.
 */
export function TitlePositionPicker({
  value,
  onChange,
}: {
  value: CoverPosition;
  onChange: (patch: Partial<CoverPosition>) => void;
}) {
  // In the desktop editor's settings panel: smaller, side by side.
  const compact = useSheetInline();
  return (
    <div>
      <p className="mb-2 type-label text-ink-muted">Title position</p>
      <div className="flex flex-wrap items-end justify-center gap-6">
        <PositionGrid
          screen="phone"
          label="Phone"
          compact={compact}
          cells={PHONE_CELLS}
          value={coverPhoneCell(value.phone)}
          onChange={(cell) => onChange({ phone: cell.v })}
        />
        <PositionGrid
          screen="desktop"
          label="Desktop"
          compact={compact}
          cells={DESKTOP_CELLS}
          lineAlign={(cell) => coverDesktopAlign(cell.h)}
          value={coverDesktopCell(value.desktop)}
          onChange={(cell) => onChange({ desktop: cell.h })}
        />
      </div>
    </div>
  );
}
