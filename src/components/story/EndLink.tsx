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
 * Where the story's readers can go next, in a new tab and counted on the
 * way: Read on Substack (the original post), Visit Substack (the writer's
 * own page), or Read at another site. The writer's publication is named
 * above it, with its logo; the button never holds a name, however long.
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
  return (
    <>
      {link.name && (
        <div className="mb-3 flex max-w-xs flex-col items-center gap-3 self-center type-ui-body text-ink">
          {/* A short screen keeps the buttons and leaves out the logo. */}
          <PublicationLogo
            logo={link.logo}
            className="size-14 [@media(max-height:660px)]:hidden"
          />
          <span className="line-clamp-2">{link.name}</span>
        </div>
      )}
      <a
        href={linkHref(storyId)}
        target="_blank"
        // The referrer stays, so the site's own stats name Antenna too.
        rel="noopener"
        tabIndex={interactive ? 0 : -1}
        className={`max-w-[80vw] gap-2 text-shadow-none ${buttonClasses("primary", "page")} ${interactive ? "pointer-events-auto" : ""}`}
      >
        {link.kind === "substack" && <SubstackMark className="shrink-0" />}
        <span className="truncate">{linkAction(link)}</span>
      </a>
    </>
  );
}
