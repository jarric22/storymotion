import type { SegmentedOption } from "@/components/ui/Segmented";
import type { Horizontal, Pace, StoryMode } from "@/lib/story/types";

/** The words the editor uses for each setting's choices. */

export const MODE_OPTIONS: SegmentedOption<StoryMode>[] = [
  { value: "slide", label: "Slide" },
  { value: "scroll", label: "Scroll" },
];

export const PACE_OPTIONS: SegmentedOption<Pace>[] = [
  { value: "typer", label: "Typer" },
  { value: "fade", label: "Beat" },
];

/** Scroll's desktop column: the only text placement Scroll has. */
export const COLUMN_OPTIONS: SegmentedOption<Horizontal>[] = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
];
