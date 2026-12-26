import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/landing/Wordmark";
import { ColorBars } from "@/components/ui/ColorBars";

export const metadata: Metadata = {
  title: "Terms & Privacy · Antenna",
  description: "Terms of use and privacy policy for Antenna.",
};

const CONTACT = "jarric22@gmail.com";

function Section({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="flex scroll-mt-8 flex-col gap-4">
      <h2 className="type-display-title text-ink">{title}</h2>
      {children}
    </section>
  );
}

const P = ({ children }: { children: ReactNode }) => (
  <p className="type-essay text-ink-soft">{children}</p>
);

/**
 * Terms & Privacy (DESIGN-SYSTEM.md → Terms & Privacy): one plain-language
 * page, adapted from Riff's. Privacy first (`#privacy`; /privacy points
 * here), then the terms (`#terms`). Linked from sign up and the landing
 * footer. Keep it true to what the app does: update it (and the date) when
 * that changes.
 */
export default function TermsPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <ColorBars />
      <header className="mx-auto w-full max-w-2xl px-6 pt-6">
        <Link
          href="/"
          className="inline-flex rounded-sm text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Wordmark />
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-col gap-12 px-6 pt-10 pb-24">
        <div className="flex flex-col gap-2">
          <h1 className="type-display-page text-ink">Terms & Privacy</h1>
          <p className="type-label text-ink-faint">
            LAST UPDATED DECEMBER 26, 2026
          </p>
        </div>

        <P>
          Antenna is a small project, built by a writer for writers. We
          don&rsquo;t run ads and we don&rsquo;t sell your data. These terms are
          written in plain language because we think that&rsquo;s how they
          should be.
        </P>

        <div id="privacy" className="flex scroll-mt-8 flex-col gap-12">
          <Section title="What we collect">
            <P>
              When you sign up, we collect your <strong>email address</strong>{" "}
              (to sign you in), a <strong>username</strong> (your stories live
              at antenna.page/@username), and the <strong>name</strong> shown as
              your byline. Everything you bring to a story (its words, photos,
              title and song) is stored so the app works.
            </P>
          </Section>

          <Section title="Bringing a story in">
            <P>
              When you paste a link (a Google Doc or a Substack post),
              Antenna&rsquo;s server fetches that page and its photos to start
              your story: only the page you pasted. A Word file is read in your
              browser, and only the words and photos you import are saved.
              Photos are saved again without their camera details, including
              where they were taken.
            </P>
          </Section>

          <Section title="What&rsquo;s public">
            <P>
              Your drafts are private: only you can open them. When you publish
              a story, it&rsquo;s <strong>Live</strong>, and anyone with its
              link can read it. Its title, cover photo and your name also show
              in link previews when it&rsquo;s shared. You can take a story back
              to Draft at any time, and its link stops working. During our
              pilot, stories aren&rsquo;t listed in search engines.
            </P>
          </Section>

          <Section title="Music">
            <P>
              Antenna never plays music: it links readers to the song on Spotify
              or Apple Music. When you add a song, we look up its title, artist
              and cover art from those services, and keep a copy of the cover
              art with your story.
            </P>
          </Section>

          <Section title="Where it&rsquo;s stored">
            <P>
              Your account and stories live on <strong>Supabase</strong>{" "}
              (database, photo storage and sign-in, which also sends your
              sign-in emails) and the site runs on <strong>Vercel</strong>.
              That&rsquo;s it: no ad networks, no tracking pixels.
            </P>
          </Section>

          <Section title="Cookies and analytics">
            <P>
              We use a single cookie to keep you signed in. We count page visits
              with <strong>Vercel Web Analytics</strong>, which is anonymous: no
              cookies, no following you across other sites. Your browser also
              remembers a few small preferences, like which music app you use.
            </P>
            <P>
              When you read a story, we keep which story and when, the kind of
              place you came from (like Substack or Instagram), whether a shared
              link brought you, and whether you reached the end. We also count
              when a story is shared, and when the link at its end is followed.
              None of it says who you are. We keep this to help writers see how
              their stories are read and shared.
            </P>
          </Section>

          <Section title="Emails">
            <P>
              We only email you what your account needs, like confirming your
              address when you sign up. If we ever want to send anything else,
              we&rsquo;ll ask first. We&rsquo;ll never share your email with
              anyone.
            </P>
          </Section>

          <Section title="Deleting your data">
            <P>
              You can delete any story from <strong>Your stories</strong> (⋯ →
              Delete story): its words and photos are removed for good. To
              delete your whole account, open your account (your initial, top
              right of Your stories) and choose <strong>Delete account</strong>.
              Your profile, every story (Live ones too) and every photo are
              removed for good, and any shared links stop working. It
              can&rsquo;t be undone.
            </P>
          </Section>
        </div>

        <div id="terms" className="flex scroll-mt-8 flex-col gap-12 pt-4">
          <Section title="Your stories are yours">
            <P>
              You own everything you write and bring to Antenna. We don&rsquo;t
              claim any rights to your words or photos. You give us permission
              only to store them and show them the way you choose: to you while
              they&rsquo;re drafts, and to anyone with the link once
              they&rsquo;re Live. Please only bring words and photos you have
              the right to share. Songs are links, never copies.
            </P>
          </Section>

          <Section title="Be cool">
            <P>
              Don&rsquo;t use Antenna to publish anything harmful, illegal or
              harassing. We can take down stories or accounts that do. This is a
              place for people&rsquo;s stories: just be cool.
            </P>
          </Section>

          <Section title="The fine print">
            <P>
              Antenna is provided as-is, and it&rsquo;s in an early pilot.
              We&rsquo;ll keep it running for as long as we can, but we
              can&rsquo;t guarantee uptime or that the service will go on
              forever. Keep your original writing and photos somewhere safe.
            </P>
            <P>Happy writing. We hope your pages are worth watching.</P>
          </Section>
        </div>

        <p className="type-ui-body text-ink-faint">
          Questions? Reach out to{" "}
          <a
            href={`mailto:${CONTACT}`}
            className="underline underline-offset-4 hover:text-ink"
          >
            {CONTACT}
          </a>
          .
        </p>
      </main>
    </div>
  );
}
