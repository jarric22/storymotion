import type { SVGProps } from "react";

/**
 * Line icons on a 24px grid, 1.8px stroke, round caps, `currentColor`
 * (DESIGN-SYSTEM.md → Iconography). Decorative: label the control instead.
 */
function Icon({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      {children}
    </svg>
  );
}

export const ChevronLeftIcon = () => (
  <Icon width="24" height="24">
    <path d="M15 5l-7 7 7 7" />
  </Icon>
);

export const ChevronDownIcon = () => (
  <Icon>
    <path d="M6 9l6 6 6-6" />
  </Icon>
);

export const HeadingIcon = () => (
  <Icon>
    <path d="M6 5v14M18 5v14M6 12h12" />
  </Icon>
);

/** A B: bold, in the beat tools. */
export const BoldIcon = () => (
  <Icon>
    <path d="M7 5h5.5a3.5 3.5 0 010 7H7zM7 12h6.5a3.5 3.5 0 010 7H7z" />
  </Icon>
);

/** A slanted I: italic, in the beat tools. */
export const ItalicIcon = () => (
  <Icon>
    <path d="M10 5h8M6 19h8M14 5l-4 14" />
  </Icon>
);

export const SplitIcon = () => (
  <Icon>
    <path d="M4 6h16M4 18h16M2 12h4M10 12h4M18 12h4" />
  </Icon>
);

export const MergeIcon = () => (
  <Icon>
    <path d="M4 6h16M4 18h16M12 9v6M9 12h6" />
  </Icon>
);

/** A photo; in the toolbar, NEW SCENE (a scene is a photo). */
export const PhotoIcon = () => (
  <Icon>
    <rect x="3" y="5" width="18" height="14" rx="1" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="M21 16l-5-5-8 8" />
  </Icon>
);

/** A song: a pair of notes. */
export const MusicIcon = () => (
  <Icon>
    <path d="M9 18V6l11-2v12" />
    <circle cx="6.5" cy="18" r="2.5" />
    <circle cx="17.5" cy="16" r="2.5" />
  </Icon>
);

export const HandleIcon = () => (
  <Icon width="18" height="18" fill="currentColor" stroke="none">
    <circle cx="9" cy="6" r="1.6" />
    <circle cx="15" cy="6" r="1.6" />
    <circle cx="9" cy="12" r="1.6" />
    <circle cx="15" cy="12" r="1.6" />
    <circle cx="9" cy="18" r="1.6" />
    <circle cx="15" cy="18" r="1.6" />
  </Icon>
);

/** Play: one of the few filled icons. Used to read (play) a story. */
export const PlayIcon = () => (
  <Icon fill="currentColor" stroke="none">
    <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.6-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
  </Icon>
);

export const PauseIcon = () => (
  <Icon fill="currentColor" stroke="none">
    <rect x="6.5" y="5" width="4" height="14" rx="1" />
    <rect x="13.5" y="5" width="4" height="14" rx="1" />
  </Icon>
);

export const TrashIcon = () => (
  <Icon>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </Icon>
);

/** A focal point: a ring with a cross through it. */
export const FocalIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="5" />
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4" />
  </Icon>
);

/** Darkness: a circle, half filled. */
export const ContrastIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none" />
  </Icon>
);

/** Script view: out of full screen, four lines from the corners in. */
export const ScriptViewIcon = () => (
  <Icon>
    <path d="M4 4l5 5M20 4l-5 5M4 20l5-5M20 20l-5-5" />
  </Icon>
);

/** Story view: full screen, the four corners of a frame. */
export const StoryViewIcon = () => (
  <Icon>
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </Icon>
);

/** A side panel: a window with its right-hand column. */
export const PanelIcon = () => (
  <Icon>
    <rect x="3" y="5" width="18" height="14" rx="1" />
    <path d="M15 5v14" />
  </Icon>
);

/** A phone screen. */
export const PhoneIcon = () => (
  <Icon>
    <rect x="7" y="3" width="10" height="18" rx="1.5" />
    <path d="M11 18h2" />
  </Icon>
);

/** A desktop screen on its stand. */
export const DesktopIcon = () => (
  <Icon>
    <rect x="3" y="4" width="18" height="12" rx="1" />
    <path d="M9 20h6M12 16v4" />
  </Icon>
);

/** Slide: a screen, then the next one. */
export const SlideIcon = () => (
  <Icon>
    <rect x="4" y="3" width="11" height="18" rx="1.5" />
    <path d="M19 9l3 3-3 3" />
  </Icon>
);

/** Scroll: a screen of text that runs on down. */
export const ScrollIcon = () => (
  <Icon>
    <rect x="6" y="3" width="12" height="18" rx="1.5" />
    <path d="M9 8h6M9 12h6M9 16h4" />
  </Icon>
);

export const PlusIcon = () => (
  <Icon>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

export const SettingsIcon = () => (
  <Icon>
    <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="10" cy="17" r="2" />
  </Icon>
);

/** A tick: keep, done. */
export const CheckIcon = () => (
  <Icon>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Icon>
);

/** Expand: four corners pointing outward. */
export const ExpandIcon = () => (
  <Icon>
    <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
  </Icon>
);

/** Swap: two arrows passing each other, one right, one left. */
export const SwapIcon = () => (
  <Icon>
    <path d="M4 8h15M15 4l4 4-4 4" />
    <path d="M20 16H5M9 12l-4 4 4 4" />
  </Icon>
);

export const CloseIcon = () => (
  <Icon>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);

/** More: three dots in a column, for a thing's actions. */
export const MoreIcon = () => (
  <Icon>
    <path d="M12 5.5v.01M12 12v.01M12 18.5v.01" strokeWidth={3} />
  </Icon>
);

/** Upload: an arrow rising out of a tray. */
export const UploadIcon = () => (
  <Icon>
    <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" />
    <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
  </Icon>
);

/** Pencil: writing from scratch. */
export const PencilIcon = () => (
  <Icon>
    <path d="M16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1 1-4z" />
    <path d="M14.5 6.5l3 3" />
  </Icon>
);

/** Folder: a batch of photos (and words) brought in at once. */
export const FolderIcon = () => (
  <Icon>
    <path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
  </Icon>
);

/** Menu: three lines, for a header's tucked-away actions. */
export const MenuIcon = () => (
  <Icon>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Icon>
);

/** Publish: an arrow rising out of a tray, sending it out. */
export const PublishIcon = () => (
  <Icon>
    <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" />
    <path d="M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6" />
  </Icon>
);

/** Instagram's camera glyph, in line: for what's made for Instagram. */
export const InstagramIcon = () => (
  <Icon width="16" height="16">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
  </Icon>
);
