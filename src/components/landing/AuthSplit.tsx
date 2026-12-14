import Link from "next/link";
import type { ReactNode } from "react";
import { ColorBars } from "@/components/ui/ColorBars";

/**
 * The split screen Sign in and the Riff receive page share
 * (DESIGN-SYSTEM.md → Sign in; integration: riff, whose back icon is what
 * `corner` makes room for): a picture on one side (half the screen on desktop, a band
 * across the top on phones), with the colour bars along its top; on the
 * other, a narrow column, the logo (home) at its top. Each
 * page brings its own picture (`side`), logo and content; the layout,
 * sizes and spacing are only ever here.
 */
export function AuthSplit({
  side,
  logo,
  logoLabel,
  corner = false,
  children,
}: {
  /** What fills the picture side (positioned to fill it). */
  side: ReactNode;
  /** The logo, at the top of the column. */
  logo: ReactNode;
  /** The logo link's name, when the logo itself has none. */
  logoLabel?: string;
  /** The page may put a control in the column's top left corner (the
   * receive page's back), so phones leave room for it. */
  corner?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      {/* The picture: a band on phones, half the screen on desktop. */}
      <div className="relative h-[28svh] min-h-44 shrink-0 overflow-hidden bg-bg-sunken md:h-auto md:w-1/2">
        {side}
        <ColorBars className="absolute inset-x-0 top-0" />
      </div>

      {/* relative: a page can pin a control to the column's corner (the
          receive page's back); with `corner`, the column starts below it on
          phones (pt-20) on every step, whether the control is there or not. */}
      <main
        className={`relative flex flex-1 items-start justify-center px-6 pb-6 md:items-center md:py-12 ${corner ? "pt-20" : "pt-8"}`}
      >
        <div className="flex w-full max-w-sm flex-col gap-4 md:gap-6">
          {/* 24px to the heading on phones too (mb-2 on the 16px gap). */}
          <Link
            href="/"
            aria-label={logoLabel}
            className="mb-2 self-start rounded-sm text-ink focus-visible:outline-2 focus-visible:outline-accent md:mb-0"
          >
            {logo}
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}
