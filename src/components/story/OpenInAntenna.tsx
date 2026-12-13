import { buttonClasses } from "@/components/ui/Button";

/**
 * The embed's way out to the story on Antenna, on the title page: a quiet
 * chip in the top-right corner (where the auto-play button sits once
 * reading begins), on the same translucent ground. Opens a new tab, so the
 * page around the embed stays put.
 */
export function OpenInAntennaChip({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className="absolute top-[calc(env(safe-area-inset-top)+1.5rem)] right-3 z-10 flex h-11 items-center gap-1.5 rounded-sm bg-bg/50 px-4 type-label text-ink backdrop-blur-sm transition-colors hover:bg-bg/70 focus-visible:outline-2 focus-visible:outline-accent desktop:top-8 desktop:right-6"
    >
      Open in Antenna
      <span aria-hidden>↗</span>
    </a>
  );
}

/** The end card's second action in an embed: an outlined link button. */
export function OpenInAntennaButton({
  href,
  interactive = true,
}: {
  href: string;
  /** False while hidden, so the link isn't reachable by keyboard. */
  interactive?: boolean;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      tabIndex={interactive ? 0 : -1}
      className={`${buttonClasses("secondary", "page")} mt-3 ${interactive ? "pointer-events-auto" : ""}`}
    >
      Open in Antenna
    </a>
  );
}
