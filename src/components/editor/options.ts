import type { SegmentedOption } from "@/components/ui/Segmented";
import type {
  BreatherLength,
  Horizontal,
  Pace,
  StoryMode,
} from "@/lib/story/types";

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

/** Slide + Typer: whether beats advance on their own. */
export const AUTO_PLAY_OPTIONS: SegmentedOption<"on" | "off">[] = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
];

/** How long a breather holds when the story auto-plays. */
export const BREATHER_OPTIONS: SegmentedOption<BreatherLength>[] = [
  { value: "short", label: "Short" },
  { value: "medium", label: "Medium" },
  { value: "long", label: "Long" },
];

/** Story scoring: silent, or the reader's own song. */
export const SCORING_OPTIONS: SegmentedOption<"silent" | "song">[] = [
  { value: "silent", label: "Silent" },
  { value: "song", label: "Song" },
];
