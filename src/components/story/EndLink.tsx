import { SubstackMark } from "@/components/import/LinkSources";
import { buttonClasses } from "@/components/ui/Button";
import { linkAction, linkHref, type ReaderLink } from "@/lib/reader-link";

/** A Substack publication's logo; nothing when it has none. */
export function PublicationLogo({
  logo,
  className = "",
}: {
  logo?: string;
  className?: string;
}) {
  if (!logo) return null;
  return (
    // A small data URL: nothing for the image optimizer to do.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logo} alt="" className={`rounded-md ${className}`} />
  );
}

/**
 * Where the writer sends readers when the story ends, in a new tab and
 * counted on the way. A Substack publication is introduced by its own logo
 * and name (they open it) over Subscribe on Substack; a Substack profile,
 * or any other site, is one button.
 */
export function EndLink({
  storyId,
  link,
  interactive,
}: {
  storyId: string;
  link: ReaderLink;
  /** False while hidden, so it isn't reachable by keyboard. */
  interactive: boolean;
}) {
  const shared = {
    target: "_blank",
    // The referrer stays, so the site's own stats name Antenna too.
    rel: "noopener",
    tabIndex: interactive ? 0 : -1,
  };
  const tappable = interactive ? "pointer-events-auto" : "";
  return (
    <>
      {link.name && (
        <a
          {...shared}
          href={linkHref(storyId)}
          className={`mb-3 flex max-w-xs flex-col items-center gap-3 self-center rounded-md type-ui-body text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent ${tappable}`}
        >
          <PublicationLogo logo={link.logo} className="size-14" />
          <span className="line-clamp-2">{link.name}</span>
        </a>
      )}
      <a
        {...shared}
        href={linkHref(storyId, link.subscribe ? "subscribe" : undefined)}
        className={`max-w-[80vw] gap-2 text-shadow-none ${buttonClasses("primary", "page")} ${tappable}`}
      >
        {link.kind === "substack" && <SubstackMark className="shrink-0" />}
        <span className="truncate">{linkAction(link)}</span>
      </a>
    </>
  );
}
