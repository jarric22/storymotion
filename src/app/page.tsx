import Link from "next/link";
import { HeroPhone } from "@/components/landing/HeroPhone";
import { Wordmark } from "@/components/landing/Wordmark";
import { buttonClasses } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import { PlayIcon } from "@/components/ui/icons";
import { getUser } from "@/lib/auth";
import { getFeaturedStory } from "@/lib/story/featured";

const SIGN_UP = "/login?mode=signup";

/**
 * The landing page (DESIGN-SYSTEM.md → Landing), from the Claude Design
 * "Broadcast · Landing page": the wordmark, Sign in and Bring your story
 * (Your stories once signed in); the hero, "Your story, in motion.", beside
 * a phone playing the example story (FEATURED_STORY, while it's Live); a
 * closing call; the footer between the colour bars.
 */
export default async function Home() {
  const [user, featured] = await Promise.all([getUser(), getFeaturedStory()]);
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
            <p className="flex items-center gap-3 type-label text-ink">
              <span
                aria-hidden
                className="size-2.5 rounded-full bg-live shadow-ring-live"
              />
              LIVE
            </p>
            <h1 className="mt-4 type-display-cover text-ink lg:type-display-hero">
              Your story,
              <br />
              <em>in motion.</em>
            </h1>
            <p className="mt-6 max-w-[520px] type-essay text-ink-soft">
              Storymotion turns a finished piece of writing into a cinematic
              experience for your readers. Bring the words and the photos. Pick
              the song. Share one link.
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
          <HeroPhone story={featured} />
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
