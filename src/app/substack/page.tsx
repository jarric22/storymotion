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
  PastePicture,
  ReadersPicture,
  SharePicture,
  EndPhone,
} from "@/components/landing/SubstackScenes";
import { buttonClasses } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import { getSignedIn } from "@/lib/auth";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import { getPhoneStory } from "@/lib/story/featured";

const title = "Antenna for Substack";
const description =
  "Music videos for essays. Turn your posts into moving stories that lead readers back to your Substack.";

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
  const [user, phone] = await Promise.all([getSignedIn(), getPhoneStory()]);
  const cta = user
    ? { href: "/stories", label: "Your stories" }
    : { href: SIGN_UP, label: "Try it now" };
  const scenes = phone?.scenes ?? [];

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip">
      <ScreenBackdrop />
      <LandingHeader signedIn={!!user} />

      <main>
        <section
          className={`${COLUMN} grid grid-cols-1 items-center gap-y-12 py-12 md:min-h-[calc(100dvh-84px)] md:grid-cols-[minmax(0,auto)_auto] md:justify-center md:gap-x-20`}
        >
          <div className="min-w-0 max-w-[520px] xl:max-w-[600px]">
            <p className="flex items-center gap-2 type-label text-ink-muted">
              <SubstackMark className="text-[16px]" />
              Antenna for Substack
            </p>
            <h1 className="mt-5 type-display-cover text-ink lg:type-display-hero xl:type-display-hero-wide">
              Music videos
              <br />
              for essays.
            </h1>
            <p className="mt-6 type-essay text-ink-soft">
              Turn posts you&rsquo;ve already written into moving stories that
              lead readers back to your Substack.
            </p>
            <Link
              href={cta.href}
              className={`mt-8 ${buttonClasses("accent", "page")}`}
            >
              {cta.label}
            </Link>
          </div>
          <div className="justify-self-center">
            <HeroPhone story={phone} />
          </div>
        </section>

        <Split
          label="The ending"
          title="Every ending leads back to you."
          picture={<EndPhone scene={scenes.at(-1)} />}
        >
          Import a post and its story ends with a button to read the original on
          Substack. Add your Substack, and your logo and name close the story
          too.
        </Split>

        <section aria-labelledby="how" className={`${COLUMN} py-20 md:py-28`}>
          <p className="type-label text-ink-faint">How it works</p>
          <h2
            id="how"
            className="mt-4 max-w-[16ch] type-display-cover text-balance text-ink lg:type-display-cover-wide"
          >
            You already wrote it.
          </h2>
          <ol className="mt-14 grid grid-cols-1 gap-12 md:grid-cols-3 md:gap-8">
            <Step
              number="01"
              title="Paste your post."
              line="Your words and photos come in together."
            >
              <PastePicture />
            </Step>
            <Step
              number="02"
              title="Set it moving."
              line="Pick the pace, the type and a song."
            >
              {scenes[0] ? (
                <SceneCard
                  scene={scenes[0]}
                  font={BEAT_FONTS[phone?.beatFont ?? "newsreader"]}
                />
              ) : (
                <ColorBars className="h-full! overflow-hidden rounded-md" />
              )}
            </Step>
            <Step
              number="03"
              title="Send it out."
              line="Back to Substack, and past it."
            >
              <SharePicture />
            </Step>
          </ol>
        </section>

        <Split
          label="Readers"
          title="See what comes back."
          picture={<ReadersPicture />}
          flip
        >
          How many people opened each story, and how many went on to your
          Substack. We count visits, never who they are.
        </Split>

        <section
          className={`${COLUMN} flex flex-col items-center py-24 text-center md:py-36`}
        >
          <h2 className="type-display-cover text-balance text-ink lg:type-display-cover-wide">
            Your best essay deserves an encore.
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
        <p className="mt-6 type-essay text-ink-soft">{children}</p>
      </div>
      <div className="flex min-w-0 justify-center">{picture}</div>
    </section>
  );
}

/** One step: its number and title over its picture, a line under it. */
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
      <p className="type-label text-ink-faint">{number}</p>
      <h3 className="mt-2 type-display-page text-ink">{title}</h3>
      <div className="relative mt-4 aspect-[4/3] w-full">
        <div className="absolute inset-0">{children}</div>
      </div>
      <p className="mt-4 type-ui-body text-ink-muted">{line}</p>
    </li>
  );
}
