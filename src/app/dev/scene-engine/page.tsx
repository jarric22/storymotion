import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { canRead, getStoryBySlug } from "@/lib/story/db";
import { SceneEngineSandbox } from "./SceneEngineSandbox";

export const metadata: Metadata = {
  title: "Scene engine sandbox · Storymotion",
  robots: { index: false },
};

/**
 * Dev-only page for tuning the scene engine by eye on Baseball Love Letter.
 * Not available in production builds (including Vercel previews).
 */
export default async function SceneEngineSandboxPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const user = await requireUser();
  const story = await getStoryBySlug("baseball-love-letter");
  if (!story || !canRead(story, user.id)) notFound();
  return <SceneEngineSandbox story={story} />;
}
