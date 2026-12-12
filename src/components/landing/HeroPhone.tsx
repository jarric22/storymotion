"use client";

import { useState } from "react";
import type { FeaturedStory } from "@/lib/story/featured";
import { StoryScreen } from "./StoryScreen";

/** The screen is laid out at a real phone's size (iPhone, in CSS px), as
 * readers see it, then scaled down to fit beside the hero. */
const SCREEN = { w: 390, h: 844 };
const SCALE = 0.62;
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
 * phone screen scaled down, in a graphite bezel, a faint glow behind it in
 * the scene's colour.
 */
export function HeroPhone({ story }: { story: FeaturedStory | null }) {
  const [at, setAt] = useState(-1);
  return (
    // A faint glow behind a graphite bezel, so the phone stands off the dark
    // page; its colour changes with each scene.
    <div className="relative shrink-0">
      <div
        aria-hidden
        className={`absolute -inset-12 rounded-full opacity-20 blur-3xl transition-colors duration-1000 ${GLOWS[Math.max(0, at) % GLOWS.length]}`}
      />
      <div
        role="img"
        aria-label={
          story
            ? `${story.title}, playing on a phone: photos dissolve into each other while lines of the story type out or scroll up over them`
            : "An Antenna story on a phone"
        }
        className="relative overflow-hidden rounded-[24px] bg-bg-sunken shadow-stage ring-6 ring-control outline-1 outline-offset-6 outline-border-strong"
        style={{ width: SCREEN.w * SCALE, height: SCREEN.h * SCALE }}
      >
        <StoryScreen
          story={story}
          screen={SCREEN}
          scale={SCALE}
          chrome
          onScene={setAt}
        />
      </div>
    </div>
  );
}
