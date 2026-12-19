import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/landing/Wordmark";
import { buttonClasses } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import { NoSignal } from "@/components/ui/NoSignal";

export const metadata: Metadata = {
  title: "Not found · Antenna",
  robots: { index: false },
};

/**
 * Not found (DESIGN-SYSTEM.md → Not found and errors): a wrong link, a
 * story that isn't Live, a page that's gone. The colour bars, the
 * wordmark, a line, and the way home.
 */
export default function NotFound() {
  return (
    <div className="relative flex min-h-dvh flex-col">
      <NoSignal />
      <ColorBars />
      <main className="relative mx-auto flex w-full max-w-md flex-1 flex-col items-start justify-center gap-6 px-6 pb-[10vh]">
        <Link
          href="/"
          className="rounded-sm text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          {/* Tuning, never finding it: nothing on this channel. */}
          <Wordmark tuning />
        </Link>
        <div className="flex flex-col gap-2">
          <h1 className="type-display-page">Nothing on this channel</h1>
          <p className="type-ui-body text-ink-muted">
            This page doesn&rsquo;t exist, or the story isn&rsquo;t Live.
          </p>
        </div>
        <Link href="/" className={buttonClasses("primary", "page")}>
          Go home
        </Link>
      </main>
    </div>
  );
}
