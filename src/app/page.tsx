import type { Metadata } from "next";
import Link from "next/link";
import { HeroPhone } from "@/components/landing/HeroPhone";
import { Wordmark } from "@/components/landing/Wordmark";
import { buttonClasses } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import { PlayIcon } from "@/components/ui/icons";
import { getUser } from "@/lib/auth";
import { getFeaturedStory, getPhoneStory } from "@/lib/story/featured";

const SIGN_UP = "/login?mode=signup";

export const metadata: Metadata = {
  title: "Antenna · Pages worth watching.",
  description:
    "Antenna turns your writing into something people watch. Your words play over your photos, scored to the song you choose.",
};

/**
 * The landing page (DESIGN-SYSTEM.md → Landing), from the Claude Design
 * "Antenna · home page hero": the wordmark, Sign in and Bring your story
 * (Your stories once signed in); the hero, "Pages worth watching.", beside
 * a phone playing the example story (FEATURED_STORY, while it's Live); a
 * closing call; the footer between the colour bars.
 */
export default async function Home() {
  const [user, featured] = await Promise.all([getUser(), getFeaturedStory()]);
  const phone = await getPhoneStory(featured);
  const start = user ? "/stories" : SIGN_UP;

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="h-1">
        <ColorBars className="h-1" />
      </div>

      <header className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-4 px-6 py-5 md:px-8">
        <Link
          href="/"
          className="flex-1 rounded-sm text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Wordmark />
        </Link>
        {user ? (
          <Link href="/stories" className={buttonClasses("primary", "tool")}>
            Your stories
          </Link>
        ) : (
          <>
            <Link
              href="/login"
              className="rounded-sm type-ui-body text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
            >
              Sign in
            </Link>
            <Link href={SIGN_UP} className={buttonClasses("primary", "tool")}>
              Bring your story
            </Link>
          </>
        )}
      </header>

      <main className="flex-1">
        <section className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-center gap-x-24 gap-y-14 px-6 pt-12 pb-24 md:px-8">
          <div className="min-w-0 max-w-[560px] flex-1 basis-[420px]">
            <h1 className="type-display-cover text-ink lg:type-display-hero">
              Pages worth
              <br />
              <em>watching.</em>
            </h1>
            <p className="mt-6 max-w-[520px] type-essay text-ink-soft">
              Antenna turns your writing into something people watch. Your words
              play over your photos, scored to the song you choose.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={start} className={buttonClasses("primary", "page")}>
                {user ? "Your stories" : "Bring your story"}
              </Link>
              {featured && (
                <Link
                  href={featured.href}
                  className={`${buttonClasses("secondary", "page")} gap-2.5`}
                >
                  <PlayIcon />
                  Watch an example
                </Link>
              )}
            </div>
          </div>
          <HeroPhone story={phone} />
        </section>

        <section className="border-t border-border">
          <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-8 px-6 py-20 md:px-8">
            <h2 className="max-w-[640px] type-display-cover text-ink">
              You already wrote it. Now let them feel it.
            </h2>
            <Link href={start} className={buttonClasses("primary", "page")}>
              {user ? "Your stories" : "Bring your story"}
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-7 md:px-8">
          <Wordmark className="type-display-header text-ink" />
          <span className="type-label text-ink-faint">
            MADE FOR STORYTELLERS
          </span>
        </div>
        <ColorBars className="h-1" />
      </footer>
    </div>
  );
}
