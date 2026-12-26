"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { claimStory, type ClaimResult } from "@/app/p/[token]/actions";
import { AntennaMark } from "@/components/landing/Wordmark";
import { MovingCover } from "@/components/story/MovingCover";
import { ScrollReader } from "@/components/story/ScrollReader";
import { SlideReader } from "@/components/story/SlideReader";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
// integration: reel (the story's video, for Instagram)
import { INSTAGRAM_FORMATS, ReelStudio } from "@/integrations/reel/ReelMaker";
import { STORIES_FULL_NOTE } from "@/lib/limits";
import type { ReaderLink } from "@/lib/reader-link";
import { getCover } from "@/lib/story/media";
import { EndingPreview } from "./EndingPreview";
import { type Story, storySongs } from "@/lib/story/types";

/** Who's looking. */
export type PitchViewer =
  /** Nobody signed in: claiming starts with an account. */
  | { kind: "visitor" }
  /** A signed-in writer, who can claim it. */
  | { kind: "writer"; username: string }
  /** Whoever made it, seeing what the writer will. */
  | { kind: "pitcher" }
  /** The writer who claimed it. */
  | { kind: "owner" };

const CLAIM_ERRORS: Record<
  Exclude<ClaimResult, { ok: true }>["reason"],
  string
> = {
  "signed-out": "You're signed out. Sign in again, then make it yours.",
  own: "This is your own pitch: it's for the writer to claim.",
  taken: "This story has already been claimed.",
  gone: "This link isn't working right now. Ask whoever sent it to you.",
  limit: STORIES_FULL_NOTE,
  failed: "It couldn't be moved to your account. Try again.",
};

function tellViewed(token: string, read: boolean) {
  void fetch(`/api/pitches/${token}/view`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ read }),
    keepalive: true,
  }).catch(() => {});
}

/**
 * The pitch page (DESIGN-SYSTEM.md → Pitch page): a writer's piece as an
 * Antenna story to check out, its video to post on Instagram (beside its
 * ending, back to their post), and Make it yours.
 * Back from signing in (`claiming`), it's only that last step.
 */
export function PitchPage({
  story,
  token,
  viewer,
  claiming,
  ending,
}: {
  story: Story;
  token: string;
  viewer: PitchViewer;
  claiming: boolean;
  /** The end card's link once it's theirs: their original post. */
  ending?: ReaderLink;
}) {
  const [reading, setReading] = useState(false);
  /** How far down the page was when the story opened. */
  const place = useRef(0);

  // The story opens over the page as its own step, so the phone's back
  // button closes it rather than leaving.
  useEffect(() => {
    if (!reading) return;
    const close = () => setReading(false);
    window.addEventListener("popstate", close);
    return () => window.removeEventListener("popstate", close);
  }, [reading]);
  // Growth stories shows when the writer first opened the link, and the
  // story. Not for whoever made it, or once it's claimed.
  const counted = viewer.kind === "visitor" || viewer.kind === "writer";
  useEffect(() => {
    if (counted) tellViewed(token, false);
  }, [token, counted]);
  const read = () => {
    if (counted) tellViewed(token, true);
    place.current = window.scrollY;
    window.history.pushState(null, "");
    setReading(true);
  };
  // Back from the story: where they were on the page.
  useLayoutEffect(() => {
    if (!reading && place.current) window.scrollTo(0, place.current);
  }, [reading]);

  const confirming = claiming && viewer.kind === "writer";
  const exit = {
    onExit: () => window.history.back(),
    exitLabel: "Close story",
  };
  const page = (
    // Kept while the story is open, only out of sight and out of the way (it
    // takes no room, so the story has the page's scroll): a video being made,
    // or made and not shared yet, is still there after reading.
    <div
      inert={reading}
      className={`flex min-h-dvh flex-col ${reading ? "invisible fixed inset-x-0 top-0" : ""}`}
    >
      <ColorBars />
      <header className="mx-auto flex w-full max-w-4xl items-center justify-between px-4 py-5 md:px-6">
        <Link
          href="/"
          aria-label="Antenna"
          className="inline-flex rounded-sm type-display-section text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          <AntennaMark />
        </Link>
        {!confirming && viewer.kind !== "owner" && (
          <a
            href="#yours"
            className="flex min-h-11 items-center rounded-sm type-ui-small text-ink-muted underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
          >
            Make it yours
          </a>
        )}
      </header>

      {confirming ? (
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-4 pb-[10vh]">
          <h1 className="type-display-cover">Make it yours</h1>
          <Claim story={story} token={token} viewer={viewer} />
        </main>
      ) : (
        <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-12 px-4 pt-2 pb-16 md:px-6">
          <section className="flex max-w-xl flex-col gap-3">
            <p className="type-label text-ink-muted">For {story.byline}</p>
            <h1 className="type-display-cover">Your piece, on Antenna</h1>
            <p className="type-ui-body text-ink-soft">
              We turned “{story.title}” into a moving story.
            </p>
          </section>

          <section className="flex flex-col gap-4">
            <h2 className="type-display-page">Check it out</h2>
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-md border border-border md:aspect-video">
              <MovingCover
                title={story.title}
                cover={getCover(story)}
                artwork={
                  storySongs(story).find((s) => s.artworkPath)?.artworkPath
                }
                inline
              />
              <button
                type="button"
                onClick={read}
                aria-label={`Read ${story.title}`}
                className="absolute inset-0 cursor-pointer rounded-md focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
              />
            </div>
          </section>

          <section className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="type-display-page">
                Your Substack, made for Instagram
              </h2>
              <p className="type-ui-body text-ink-muted">
                Post it as a Story or a Reel. It&apos;s made on your own device,
                and you can add a song in Instagram.
              </p>
            </div>
            <ReelStudio
              // Its last page names their post, as their own videos will.
              story={ending ? { ...story, readerLink: ending } : story}
              formats={INSTAGRAM_FORMATS}
              pickContent={false}
              resting={reading}
              beside={<EndingPreview story={story} ending={ending} />}
            />
          </section>

          <section
            id="yours"
            className="flex max-w-xl scroll-mt-6 flex-col gap-4"
          >
            <h2 className="type-display-page">
              {viewer.kind === "owner" ? "It's yours" : "Make it yours"}
            </h2>
            <Claim story={story} token={token} viewer={viewer} />
          </section>
        </main>
      )}
    </div>
  );
  return (
    <>
      {page}
      {reading &&
        (story.mode === "scroll" ? (
          <ScrollReader story={story} {...exit} />
        ) : (
          <SlideReader story={story} {...exit} />
        ))}
    </>
  );
}

/** Make it yours: what it means, and the one button that fits who's here. */
function Claim({
  story,
  token,
  viewer,
}: {
  story: Story;
  token: string;
  viewer: PitchViewer;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const claim = async () => {
    setBusy(true);
    setError(null);
    const result = await claimStory(token).catch(() => null);
    if (result?.ok) {
      // Stays busy until the editor opens.
      router.push(`/edit/${result.storyId}`);
      return;
    }
    setBusy(false);
    setError(CLAIM_ERRORS[result?.reason ?? "failed"]);
  };

  if (viewer.kind === "owner") {
    return (
      <>
        <p className="type-ui-body text-ink-muted">
          {story.status === "published"
            ? "It's Live, in your account."
            : "It's in your account, as a draft. Publish it so people who watch the video can read the whole story."}
        </p>
        <Link
          href={`/edit/${story.id}`}
          className={`${buttonClasses("primary", "page")} w-full`}
        >
          Open it in the editor
        </Link>
      </>
    );
  }

  const back = encodeURIComponent(`/p/${token}?claim=1`);
  return (
    <>
      <p className="type-ui-body text-ink-soft">
        “{story.title}” moves into your own Antenna account. Change anything you
        like, then publish when you&apos;re ready: add it to your piece, and
        share it to Substack Notes or Instagram.
      </p>
      <p className="type-ui-small text-ink-muted">
        For now, only people with this link can read it. Once you publish it,
        people who watch the video can read the whole story.
      </p>
      {viewer.kind === "visitor" ? (
        <div className="flex flex-col gap-3">
          <Link
            href={`/login?mode=signup&next=${back}`}
            className={`${buttonClasses("primary", "page")} w-full`}
          >
            Make it yours
          </Link>
          <p className="type-ui-small text-ink-muted">
            You&apos;ll create an account first. Have one already?{" "}
            <Link
              href={`/login?next=${back}`}
              className="rounded-sm underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
            >
              Sign in
            </Link>
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <Button
            size="page"
            className="w-full"
            disabled={busy || viewer.kind === "pitcher"}
            onClick={() => void claim()}
          >
            {busy ? "Moving it to your account…" : "Make it yours"}
          </Button>
          <p className="type-ui-small text-ink-muted">
            {viewer.kind === "pitcher"
              ? "This is what the writer sees. The button works for them, not for you."
              : `You're signed in as ${viewer.username}.`}
          </p>
        </div>
      )}
      {error && (
        <p role="alert" className="type-ui-small text-ink">
          {error}
        </p>
      )}
    </>
  );
}
