import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import { Wordmark } from "./Wordmark";

/*
 * What the landing pages share (the home page and /substack): the screen
 * behind them, the header and the footer.
 */

export const SIGN_UP = "/login?mode=signup";

export function ScreenBackdrop() {
  return (
    <>
      {/* The whole page is a screen: scanlines and a slow rolling band, as
          on No signal, fixed behind everything. */}
      <div
        aria-hidden
        className="no-signal-scanlines pointer-events-none fixed inset-0 -z-10"
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="no-signal-roll absolute inset-x-0 top-0 h-1/3" />
      </div>
    </>
  );
}

/** The colour bars, then the wordmark and the way in. */
export function LandingHeader({ signedIn }: { signedIn: boolean }) {
  return (
    <>
      <div className="h-1">
        <ColorBars className="h-1" />
      </div>

      <header className="scrolly-header mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-4 px-6 py-5 md:px-8">
        <Link
          href="/"
          className="flex-1 rounded-sm text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Wordmark className="type-display-section" />
        </Link>
        {signedIn ? (
          <Link href="/stories" className={buttonClasses("primary", "tool")}>
            Your stories
          </Link>
        ) : (
          <>
            {/* Phones: room for the logo and one button, so it's sign-up
                (the sign-up page switches to sign in). From md, Log in;
                sign-up is the hero's Try it now. */}
            <Link
              href={SIGN_UP}
              className={`md:hidden ${buttonClasses("accent", "tool")}`}
            >
              Try it now
            </Link>
            <Link
              href="/login"
              className="hidden rounded-sm type-ui-body text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent md:inline"
            >
              Log in
            </Link>
          </>
        )}
      </header>
    </>
  );
}

export function LandingFooter({ note }: { note?: string }) {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-3 px-6 py-6 md:px-8">
        <span className="flex items-center gap-2 type-label text-ink-faint">
          © 2026 ANTENNA.PAGE
          <span className="rounded-sm border border-border-strong px-1 type-label-small">
            Beta
          </span>
        </span>
        <Link
          href="/terms"
          className="rounded-sm type-label text-ink-faint hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          TERMS & PRIVACY
        </Link>
      </div>
      {note && (
        <p className="mx-auto w-full max-w-[1200px] px-6 pb-6 type-ui-small text-ink-faint md:px-8">
          {note}
        </p>
      )}
    </footer>
  );
}
