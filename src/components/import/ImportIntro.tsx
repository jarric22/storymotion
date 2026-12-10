"use client";

import { inputClasses } from "@/components/editor/field";
import { Button } from "@/components/ui/Button";
import { CloseIcon } from "@/components/ui/icons";
import type { Story } from "@/lib/story/types";
import { StagePreview, useDefaultScreen } from "./ImportPreview";
import { ImportScreen } from "./ImportScreen";

const TITLE_PAGE = { scene: -1, beat: 0 };

/**
 * The import's intro (DESIGN-SYSTEM.md → New story → Intro): the story's
 * title page as readers will first see it (the first photo, the title, the
 * byline), the steps ahead in the header (Scenes · Match · Mode), the title
 * to correct, and what the file holds. Start goes on.
 */
export function ImportIntro({
  story,
  onTitle,
  counts,
  onCancel,
  onStart,
}: {
  story: Story;
  onTitle: (title: string) => void;
  /** What was found, e.g. "12 PHOTOS · 48 BEATS". */
  counts: React.ReactNode;
  onCancel: () => void;
  onStart: () => void;
}) {
  const screen = useDefaultScreen();
  return (
    <ImportScreen
      step={0}
      title={story.title}
      back={{ label: "Cancel import", icon: <CloseIcon />, onClick: onCancel }}
      actions={<Button onClick={onStart}>Start</Button>}
    >
      <div className="flex shrink-0 justify-center border-b border-border px-4 py-3">
        <div className="flex w-full max-w-md flex-col gap-2">
          <label className="flex flex-col gap-1.5 type-label text-ink-muted">
            Title
            <input
              className={inputClasses}
              value={story.title}
              maxLength={200}
              onChange={(event) => onTitle(event.target.value)}
            />
          </label>
          <p className="type-label text-ink-muted">{counts}</p>
        </div>
      </div>
      <StagePreview story={story} at={TITLE_PAGE} screen={screen} />
    </ImportScreen>
  );
}
