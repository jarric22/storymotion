import Link from "next/link";
import type { ReactNode } from "react";
import { ColorBars } from "@/components/ui/ColorBars";

/**
 * The split screen Sign in and the Riff receive page share (DESIGN-SYSTEM.md
 * → Sign in): a picture on one side (half the screen on desktop, a band
 * across the top on phones), with the colour bars along its top; on the
 * other, a narrow column. The logo (home) sits over the picture on phones,
 * on a soft dark top edge, and at the top of the column on desktop. Each
 * page brings its own picture (`side`), logo and content; the layout,
 * sizes and spacing are only ever here.
 */
export function AuthSplit({
  side,
  logo,
  logoLabel,
  children,
}: {
  /** What fills the picture side (positioned to fill it). */
  side: ReactNode;
  /** The logo, shown in both places. */
  logo: ReactNode;
  /** The logo link's name, when the logo itself has none. */
  logoLabel?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      {/* The picture: a band on phones, half the screen on desktop. */}
      <div className="relative h-[28svh] min-h-44 shrink-0 overflow-hidden bg-bg-sunken md:h-auto md:w-1/2">
        {side}
        <ColorBars className="absolute inset-x-0 top-0" />
        {/* Phones: the logo over the picture, on a soft dark top edge. */}
        <div className="absolute inset-x-0 top-0 h-28 bg-linear-to-b from-scrim/70 to-transparent md:hidden" />
        <Link
          href="/"
          aria-label={logoLabel}
          className="absolute top-6 left-6 rounded-sm text-ink text-shadow-beat focus-visible:outline-2 focus-visible:outline-accent md:hidden"
        >
          {logo}
        </Link>
      </div>

      {/* relative: a page can pin a control to the column's corner (the
          receive page's back). */}
      <main className="relative flex flex-1 items-center justify-center px-6 py-6 md:py-12">
        <div className="flex w-full max-w-sm flex-col gap-4 md:gap-6">
          <Link
            href="/"
            aria-label={logoLabel}
            className="hidden self-start rounded-sm text-ink focus-visible:outline-2 focus-visible:outline-accent md:block"
          >
            {logo}
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}
