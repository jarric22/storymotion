import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSeedStory } from "@/lib/story/seed";
import { SceneEngineSandbox } from "./SceneEngineSandbox";

export const metadata: Metadata = {
  title: "Scene engine sandbox · Storymotion",
  robots: { index: false },
};

/**
 * Dev-only page for tuning the scene engine by eye on Baseball Love Letter.
 * Not available in production builds (including Vercel previews).
 */
export default function SceneEngineSandboxPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const story = getSeedStory("baseball-love-letter");
  if (!story) notFound();
  return <SceneEngineSandbox story={story} />;
}
