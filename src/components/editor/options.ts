import type { SegmentedOption } from "@/components/ui/Segmented";
import type {
  DesktopTextPosition,
  Pace,
  PhoneTextPosition,
  StoryMode,
  TextAlign,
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

export const PHONE_OPTIONS: SegmentedOption<PhoneTextPosition>[] = [
  { value: "bottom", label: "Bottom" },
  { value: "center", label: "Center" },
  { value: "top", label: "Top" },
];

export const DESKTOP_OPTIONS: SegmentedOption<DesktopTextPosition>[] = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
];

export const ALIGN_OPTIONS: SegmentedOption<TextAlign>[] = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
];

/** Says what applies to an override: the story's setting, or this one. */
export const overrideHint = (
  override: string | undefined,
  storyValue: string,
  only: string
) =>
  override
    ? `${only} only. Tap it again to go back to the story's (${storyValue}).`
    : `Not set: the story's setting applies (${storyValue}).`;

export const labelOf = <T extends string>(
  options: SegmentedOption<T>[],
  value: T
) => options.find((o) => o.value === value)?.label ?? value;
