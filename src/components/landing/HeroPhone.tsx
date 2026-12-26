"use client";

import { type ReactNode, useState } from "react";
import type { FeaturedStory } from "@/lib/story/featured";
import { StoryScreen } from "./StoryScreen";

/** The screen is laid out at a real phone's size (iPhone, in CSS px), as
 * readers see it, then scaled to the frame. */
const SCREEN = { w: 390, h: 844 };
/** The glow behind the phone, scene by scene: colour-bar hues, cycling. */
const GLOWS = [
  "bg-bar-magenta",
  "bg-bar-blue",
  "bg-bar-yellow",
  "bg-bar-green",
  "bg-bar-red",
  "bg-bar-blue",
];

/**
 * The landing page's phone (DESIGN-SYSTEM.md → Landing): the story
 * (`StoryScreen`, with its progress bars and song note) on a real 390 × 844
 * phone screen scaled to the frame (523px tall on phones; on wider windows
 * what the window's height leaves, 440 to 720px), in a graphite bezel, a faint glow behind it in
 * the scene's colour. `ending`: an end card after every scene (/substack).
 */
export function HeroPhone({
  story,
  ending,
}: {
  story: FeaturedStory | null;
  ending?: ReactNode;
}) {
  const [at, setAt] = useState(-1);
  return (
    // A faint glow behind a graphite bezel, so the phone stands off the dark
    // page; its colour changes with each scene.
    <div className="relative shrink-0">
      {/* Faded by a radial mask, not a blur: Safari draws a large blur
          whose colour is changing as a hard-edged box. */}
      <div
        aria-hidden
        className={`absolute -inset-20 opacity-20 transition-colors duration-1000 [mask-image:radial-gradient(closest-side,black_35%,transparent)] ${GLOWS[Math.max(0, at) % GLOWS.length]}`}
      />
      <div
        role="img"
        aria-label={
          story
            ? `${story.title}, playing on a phone: photos dissolve into each other while lines of the story type out or scroll up over them${ending ? ", each closing on a Read on Substack button" : ""}`
            : "An Antenna story on a phone"
        }
        // A phone's shape: 523px tall on phones; on wider windows, the
        // height left after the header, footer and padding (about 280px),
        // between 440 and 720px, so the page fits one screen. The screen
        // inside scales to fit; the corners scale with it.
        className="relative aspect-[390/844] h-[523px] overflow-hidden rounded-[9.9%/4.6%] bg-bg-sunken shadow-stage ring-6 ring-control outline-1 outline-offset-6 outline-border-strong md:h-[clamp(440px,calc(100svh-200px),800px)]"
      >
        <StoryScreen
          story={story}
          screen={SCREEN}
          chrome
          ending={ending}
          onScene={setAt}
        />
      </div>
    </div>
  );
}
