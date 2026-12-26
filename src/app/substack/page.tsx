import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SubstackMark } from "@/components/import/LinkSources";
import { HeroPhone } from "@/components/landing/HeroPhone";
import {
  LandingFooter,
  LandingHeader,
  ScreenBackdrop,
  SIGN_UP,
} from "@/components/landing/LandingShell";
import { SceneCard } from "@/components/landing/MadeToMove";
import {
  ReadersPicture,
  SharePicture,
  PhoneEnding,
  PostPicture,
  EditBar,
} from "@/components/landing/SubstackScenes";
import { buttonClasses } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import { getPhoneStory } from "@/lib/story/featured";

const title = "Antenna for Substack";
const description =
  "Music videos for essays. Turn your Substacks into moving stories.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/substack" },
  // Setting these replaces the site's own, so its share image is named again.
  openGraph: {
    type: "website",
    siteName: "Antenna",
    title,
    description,
    url: "/substack",
    images: "/opengraph-image.png",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: "/opengraph-image.png",
  },
};

const COLUMN = "mx-auto w-full max-w-[1200px] px-6 md:px-8";

/**
 * The landing page for Substack writers (DESIGN-SYSTEM.md → For Substack
 * writers): the home page's screen, header and phone, with what Antenna
 * does for a Substack: a post becomes a story, the story ends with
 * a way back to it, and Readers shows what comes back.
 */
export default async function SubstackPage() {
  const phone = await getPhoneStory();
  // Always the way in for a new writer, signed in or not: the page is for
  // writers finding Antenna (Your stories is a tap away from the home page).
  const cta = { href: SIGN_UP, label: "Try it now" };
  const font = BEAT_FONTS[phone?.beatFont ?? "newsreader"];
  // How it works follows one scene: the phone's first Scroll one, whose
  // lines are whole paragraphs, so it reads as a post too.
  const essay =
    phone?.scenes.find((s) => s.play === "scroll") ?? phone?.scenes[0];

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip">
      <ScreenBackdrop />
      <LandingHeader signedIn={false} />

      <main>
        <section
          className={`${COLUMN} grid grid-cols-1 items-center gap-y-12 py-12 md:min-h-[calc(100dvh-84px)] md:grid-cols-[minmax(0,auto)_auto] md:justify-center md:gap-x-20`}
        >
          <div className="min-w-0 max-w-[520px] lg:max-w-[580px] xl:max-w-[720px]">
            <p className="flex items-center gap-2 type-label text-ink-muted">
              Antenna for Substack
              <SubstackMark className="text-[16px]" />
            </p>
            <h1 className="mt-5 type-display-cover text-ink lg:type-display-hero xl:type-display-hero-wide">
              Your Substack,
              <br />
              Worth Watching
            </h1>
            <p className="mt-6 max-w-[44ch] type-essay text-balance text-ink-soft">
              Antenna turns any post into a moving story, with your photos, your
              words and a song, that brings readers back to the whole piece.
            </p>
            {/* From md only, as on the home page: on phones the header's
                button and the last call are enough. */}
            <div className="mt-8 hidden md:block">
              <Link href={cta.href} className={buttonClasses("accent", "page")}>
                {cta.label}
              </Link>
            </div>
          </div>
          <div className="justify-self-center">
            <HeroPhone story={phone} ending={<PhoneEnding />} />
          </div>
        </section>

        <section aria-labelledby="how" className={`${COLUMN} py-20 md:py-28`}>
          <p className="type-label text-ink-faint">How it works</p>
          <h2
            id="how"
            className="mt-4 max-w-[16ch] type-display-cover text-balance text-ink lg:type-display-cover-wide"
          >
            Cinematic, no camera or video editing required.
          </h2>
          <ol className="mt-12 grid grid-cols-1 gap-14 md:mt-16 md:grid-cols-3 md:gap-6 lg:gap-8">
            <Step
              number="01"
              title="Paste your link."
              line="Your words and photos come over from Substack, in order."
            >
              {essay && <PostPicture scene={essay} />}
            </Step>
            <Step
              number="02"
              title="Make it move."
              line="Shape it scene by scene, then set the pace and the song."
            >
              {essay && (
                <SceneCard
                  scene={essay}
                  font={font}
                  footer={<EditBar scene={essay} song={phone?.song ?? null} />}
                />
              )}
            </Step>
            <Step
              number="03"
              title="Share it."
              line="Link it in your essay, bring in more readers with a Note, or post it on Instagram."
            >
              {essay && <SharePicture scene={essay} />}
            </Step>
          </ol>
        </section>

        <Split
          label="Readers"
          title="Bring new readers to your Substack."
          picture={<ReadersPicture scene={essay} />}
          flip
        >
          Share your story’s link in a Note, an Instagram Story or a text. It
          ends with a button to your essay, and you can see how many people
          share it and click.
        </Split>

        <section
          className={`${COLUMN} flex flex-col items-center py-24 text-center md:py-36`}
        >
          <h2 className="type-display-cover text-balance text-ink lg:type-display-cover-wide">
            Set your Substack in motion.
          </h2>
          <p className="mt-5 max-w-[40ch] type-essay text-ink-soft">
            Everything you bring to Antenna stays yours.
          </p>
          <Link
            href={cta.href}
            className={`mt-8 ${buttonClasses("accent", "page")}`}
          >
            {cta.label}
          </Link>
        </section>
      </main>

      <LandingFooter note="Antenna is independent, and isn’t affiliated with or endorsed by Substack." />
    </div>
  );
}

/** Words beside a picture (`flip`: the picture first, from md). */
function Split({
  label,
  title,
  picture,
  flip = false,
  children,
}: {
  label: string;
  title: string;
  picture: ReactNode;
  flip?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={`${COLUMN} grid grid-cols-1 items-center gap-12 py-20 md:grid-cols-2 md:gap-16 md:py-28`}
    >
      <div className={`max-w-[520px] ${flip ? "md:order-2" : ""}`}>
        <p className="type-label text-ink-faint">{label}</p>
        <h2 className="mt-4 type-display-cover text-balance text-ink lg:type-display-cover-wide">
          {title}
        </h2>
        <p className="mt-6 type-essay text-pretty text-ink-soft">{children}</p>
      </div>
      <div className="flex min-w-0 justify-center">{picture}</div>
    </section>
  );
}

/** One step: its picture (the colour bars with no story to show), then its
 * number, title and a line. */
function Step({
  number,
  title,
  line,
  children,
}: {
  number: string;
  title: string;
  line: string;
  children: ReactNode;
}) {
  return (
    <li className="flex flex-col">
      <div className="relative aspect-[4/5] w-full shadow-stage">
        <div className="absolute inset-0">
          {children ?? (
            <ColorBars className="h-full! overflow-hidden rounded-md" />
          )}
        </div>
      </div>
      <p className="mt-6 type-label text-ink-faint">{number}</p>
      <h3 className="mt-2 type-display-page text-ink">{title}</h3>
      <p className="mt-2 max-w-[36ch] type-ui-body text-ink-soft">{line}</p>
    </li>
  );
}
