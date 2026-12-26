import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { PitchPage, type PitchViewer } from "@/components/pitch/PitchPage";
import { buttonClasses } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import { getSignedIn } from "@/lib/auth";
import { canPitch, getPitch, pitchPath } from "@/lib/pitch";
import { prisma } from "@/lib/prisma";
import { storyPath } from "@/lib/story/link";
import { hasSomethingToRead } from "@/lib/story/types";

const pitchOf = cache(getPitch);

export const viewport: Viewport = {
  // The story opens full screen from here, as on its own page.
  viewportFit: "cover",
  themeColor: "#0a0a0c",
};

export async function generateMetadata({
  params,
}: PageProps<"/p/[token]">): Promise<Metadata> {
  const pitch = await pitchOf((await params).token);
  return {
    // A claimed draft is its writer's alone: not even its title.
    title:
      pitch && !pitch.claimed ? `${pitch.story.title} · Antenna` : "Antenna",
    robots: { index: false },
    // The address is the key to the story: never passed on to other sites.
    referrer: "no-referrer",
  };
}

/**
 * The pitch page (DESIGN-SYSTEM.md → Pitch page): a story Antenna made from
 * a writer's piece, sent to them as a private link. No account needed to
 * read it or make its video; claiming it asks them to sign up or in, and
 * brings them back here (`?claim=1`).
 */
export default async function PitchLinkPage({
  params,
  searchParams,
}: PageProps<"/p/[token]">) {
  const { token } = await params;
  const [pitch, user, { claim }] = await Promise.all([
    pitchOf(token),
    getSignedIn(),
    searchParams,
  ]);
  if (!pitch) notFound();
  const { story, username, claimed } = pitch;
  const own = user?.id === story.authorId;

  if (claimed && !own) {
    // Its writer has it now: readers go to it once it's Live.
    if (story.status === "published") {
      redirect(storyPath(username, story.slug));
    }
    return (
      <div className="flex min-h-dvh flex-col">
        <ColorBars />
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-4 pb-[10vh]">
          <h1 className="type-display-cover">This story has been claimed</h1>
          <p className="type-ui-body text-ink-muted">
            Its writer has it in their own account now. If that&apos;s you, sign
            in to open it.
          </p>
          <Link
            href={`/login?next=${encodeURIComponent(pitchPath(token))}`}
            className={`${buttonClasses("primary", "page")} w-full`}
          >
            Sign in
          </Link>
        </main>
      </div>
    );
  }
  if (!hasSomethingToRead(story.coverMediaId, story.scenes)) notFound();

  let viewer: PitchViewer = { kind: "visitor" };
  if (own) viewer = { kind: claimed ? "owner" : "pitcher" };
  else if (user) {
    const profile = await prisma.profile.findUnique({
      where: { id: user.id },
      select: { username: true, createdAt: true },
    });
    if (profile) {
      viewer = canPitch(profile)
        ? { kind: "pitcher" }
        : { kind: "writer", username: profile.username };
    }
  }
  return (
    <PitchPage
      story={story}
      token={token}
      viewer={viewer}
      claiming={claim === "1"}
      ending={pitch.ending}
    />
  );
}
