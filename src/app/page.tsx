import type { Metadata } from "next";
import Link from "next/link";
import { HeroPhone } from "@/components/landing/HeroPhone";
import { Wordmark } from "@/components/landing/Wordmark";
import { buttonClasses } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import { getUser } from "@/lib/auth";
import { getPhoneStory } from "@/lib/story/featured";

const SIGN_UP = "/login?mode=signup";

export const metadata: Metadata = {
  title: "Antenna · Pages worth watching.",
  description:
    "Antenna turns your image-rich blogs and docs into immersive stories on the screen.",
};

/**
 * The landing page (DESIGN-SYSTEM.md → Landing), from the Claude Design
 * "Antenna · home page hero": the wordmark and Log in (Your stories once
 * signed in); the hero, "Pages worth watching.", beside
 * a phone playing the phone story (PHONE_STORY, else FEATURED_STORY while
 * it's Live), with the call to action below the words (below the phone on
 * phones); the footer between the colour bars.
 */
export default async function Home() {
  const [user, phone] = await Promise.all([getUser(), getPhoneStory()]);
  const start = user ? "/stories" : SIGN_UP;

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <div className="h-1">
        <ColorBars className="h-1" />
      </div>

      <header className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-4 px-6 py-5 md:px-8">
        <Link
          href="/"
          className="flex-1 rounded-sm text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Wordmark className="type-display-section" />
        </Link>
        {user ? (
          <Link href="/stories" className={buttonClasses("primary", "tool")}>
            Your stories
          </Link>
        ) : (
          // Sign-up is the hero's Bring your story; up here, only Log in.
          <Link
            href="/login"
            className="rounded-sm type-ui-body text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
          >
            Log in
          </Link>
        )}
      </header>

      <main className="flex-1">
        {/* Two columns from md: the words above the call to action, beside
            the phone. On phones: the words, the phone, then the call to
            action. */}
        <section className="mx-auto grid w-full max-w-[1200px] grid-cols-1 items-center gap-y-12 px-6 pt-12 pb-24 md:grid-cols-[minmax(0,560px)_auto] md:justify-center md:gap-x-24 md:gap-y-0 md:px-8">
          <div className="min-w-0 md:self-end">
            <h1 className="type-display-cover text-ink lg:type-display-hero">
              Pages worth
              <br />
              <em>watching.</em>
            </h1>
            <p className="mt-6 max-w-[520px] type-essay text-ink-soft">
              Antenna turns your image-rich blogs and docs into immersive
              stories on the screen.
            </p>
          </div>
          <div className="justify-self-center md:col-start-2 md:row-span-2 md:row-start-1">
            <HeroPhone story={phone} />
          </div>
          <div className="justify-self-center md:mt-8 md:self-start md:justify-self-start">
            <Link href={start} className={buttonClasses("primary", "page")}>
              {user ? "Your stories" : "Bring your story"}
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-7 md:px-8">
          <Wordmark className="type-display-title text-ink" />
          <span className="flex items-center gap-4 type-label text-ink-faint">
            <Link
              href="/terms"
              className="rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
            >
              TERMS & PRIVACY
            </Link>
            <span>MADE FOR STORYTELLERS</span>
          </span>
        </div>
        <ColorBars className="h-1" />
      </footer>
    </div>
  );
}
