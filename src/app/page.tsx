import type { Metadata } from "next";
import Link from "next/link";
import { HeroPhone } from "@/components/landing/HeroPhone";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { MadeToMove } from "@/components/landing/MadeToMove";
import { Wordmark } from "@/components/landing/Wordmark";
import { SceneChain } from "@/components/landing/SceneChain";
import { TV_TO_LAST_CALL_LENGTH } from "@/components/landing/constants";
import { WriterStatement } from "@/components/landing/WriterStatement";
import { buttonClasses } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import { getSignedIn } from "@/lib/auth";
import { getPhoneStory } from "@/lib/story/featured";

const SIGN_UP = "/login?mode=signup";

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
      {/* The whole page is a screen: scanlines and a slow rolling band, as
          on No signal, fixed behind everything. */}
      <div
        aria-hidden
        className="no-signal-scanlines pointer-events-none fixed inset-0 -z-10"
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="no-signal-roll absolute inset-x-0 top-0 h-1/3" />
      </div>
      {/* The page as scenes on one pinned stage, each crossfading into the
          next in the same place, like changing channel (`SceneChain`). */}
      <SceneChain
        scenes={[
          {
            node: (
              <div className="flex flex-col">
                <div className="h-1">
                  <ColorBars className="h-1" />
                </div>

                <header className="scrolly-header mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-4 px-6 py-5 md:px-8">
                  <Link
                    href="/"
                    className="flex-1 rounded-sm text-ink focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <Wordmark className="type-display-section" />
                  </Link>
                  {user ? (
                    <Link
                      href="/stories"
                      className={buttonClasses("primary", "tool")}
                    >
                      Your stories
                    </Link>
                  ) : (
                    <>
                      {/* Phones: room for the logo and one button, so it's sign-up
                (the sign-up page switches to sign in). From md, Log in;
                sign-up is the hero's Try it now. */}
                      <Link
                        href={SIGN_UP}
                        className={`md:hidden ${buttonClasses("accent", "tool")}`}
                      >
                        Try it now
                      </Link>
                      <Link
                        href="/login"
                        className="hidden rounded-sm type-ui-body text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent md:inline"
                      >
                        Log in
                      </Link>
                    </>
                  )}
                </header>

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

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-3 px-6 py-6 md:px-8">
          <span className="flex items-center gap-2 type-label text-ink-faint">
            © 2026 ANTENNA.PAGE
            <span className="rounded-sm border border-border-strong px-1 type-label-small">
              Beta
            </span>
          </span>
          <Link
            href="/terms"
            className="rounded-sm type-label text-ink-faint hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
          >
            TERMS & PRIVACY
          </Link>
        </div>
      </footer>
    </div>
  );
}
