import type { Metadata } from "next";
import Link from "next/link";
import { HeroPhone } from "@/components/landing/HeroPhone";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { MadeToMove } from "@/components/landing/MadeToMove";
import {
  LandingFooter,
  LandingHeader,
  ScreenBackdrop,
  SIGN_UP,
} from "@/components/landing/LandingShell";
import { SceneChain } from "@/components/landing/SceneChain";
import { TV_TO_LAST_CALL_LENGTH } from "@/components/landing/constants";
import { WriterStatement } from "@/components/landing/WriterStatement";
import { buttonClasses } from "@/components/ui/Button";
import { getSignedIn } from "@/lib/auth";
import { getPhoneStory } from "@/lib/story/featured";

export const metadata: Metadata = {
  title: "Antenna · Pages worth watching.",
  description: "Turn static words and photos into moving stories.",
};

/**
 * The landing page (DESIGN-SYSTEM.md → Landing), from the Claude Design
 * "Antenna · home page hero": the wordmark and Log in (Your stories once
 * signed in); the hero, "Music videos for essays.", beside
 * a phone playing the phone story (PHONE_STORY, else FEATURED_STORY while
 * it's Live), with the call to action below the words (below the phone on
 * phones); the footer between the colour bars.
 */
export default async function Home() {
  const [user, phone] = await Promise.all([getSignedIn(), getPhoneStory()]);
  const start = user ? "/stories" : SIGN_UP;

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip">
      <ScreenBackdrop />
      {/* The page as scenes on one pinned stage, each crossfading into the
          next in the same place, like changing channel (`SceneChain`). */}
      <SceneChain
        scenes={[
          {
            node: (
              <div className="flex flex-col">
                <LandingHeader signedIn={!!user} />

                <main className="relative flex min-h-[calc(100dvh-84px)] flex-1 items-center">
                  {/* Two columns from md: the words above the call to action, beside
            the phone. On phones: the words, the phone, then the call to
            action. */}
                  <section className="mx-auto grid w-full max-w-[1200px] grid-cols-1 items-center gap-y-12 px-6 py-12 md:grid-cols-[minmax(0,auto)_auto] md:justify-center md:gap-x-20 md:gap-y-0 md:px-8">
                    {/* Scrolling on, the words rise and fade faster than the phone
              (`scrolly-out`, `scrolly-out-slow`), as lines rise in Scroll. */}
                    <div className="scrolly-out min-w-0 max-w-[520px] md:self-end xl:max-w-[600px]">
                      <h1 className="type-display-cover text-ink lg:type-display-hero xl:type-display-hero-wide">
                        Music videos
                        <br />
                        for essays.
                      </h1>
                      <p className="mt-6 max-w-[520px] type-essay text-ink-soft">
                        Turn static words and photos into moving stories.
                      </p>
                    </div>
                    <div className="scrolly-out-slow justify-self-center md:col-start-2 md:row-span-2 md:row-start-1">
                      <HeroPhone story={phone} />
                    </div>
                    {/* From md only: on phones the header's button and the last call
              are enough. */}
                    <div className="scrolly-out hidden justify-self-center md:mt-8 md:block md:self-start md:justify-self-start">
                      <Link
                        href={start}
                        className={buttonClasses("accent", "page")}
                      >
                        {user ? "Your stories" : "Try it now"}
                      </Link>
                    </div>
                  </section>
                  {/* There's more below: a quiet cue, gone once the page scrolls. */}
                  <div
                    aria-hidden
                    className="scroll-cue pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 type-label-small text-ink-faint md:flex"
                  >
                    Scroll
                    <span className="scroll-cue-line block h-8 w-px bg-ink-faint" />
                  </div>
                </main>
              </div>
            ),
          },
          { node: <WriterStatement />, cue: "statement" },
          // Made to move is the phone story's: none, no scene (not an
          // empty screen).
          ...(phone?.scenes.length
            ? [{ node: <MadeToMove story={phone} /> }]
            : []),
          {
            node: (
              <HowItWorks
                cta={{
                  href: start,
                  label: user ? "Your stories" : "Try it now",
                }}
              />
            ),
            length: TV_TO_LAST_CALL_LENGTH,
          },
        ]}
      />

      <LandingFooter />
    </div>
  );
}
