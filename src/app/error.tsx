"use client";

import Link from "next/link";
import { Wordmark } from "@/components/landing/Wordmark";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import { NoSignal } from "@/components/ui/NoSignal";

/**
 * Something broke while showing a page (DESIGN-SYSTEM.md → Not found and
 * errors): the same frame as Not found, with Try again (re-renders the
 * page) beside the way home.
 */
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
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
          <h1 className="type-display-page">Lost the signal</h1>
          <p className="type-ui-body text-ink-muted">
            Something went wrong showing this page. Try again, or head home.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button size="page" onClick={reset}>
            Try again
          </Button>
          <Link href="/" className={buttonClasses("secondary", "page")}>
            Go home
          </Link>
        </div>
      </main>
    </div>
  );
}
