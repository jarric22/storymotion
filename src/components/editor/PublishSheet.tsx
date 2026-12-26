"use client";

import { useEffect, useRef, useState } from "react";
import {
  getPublishState,
  isSlugFree,
  type PublishState,
  publishStory,
  saveOriginalPost,
  unpublishStory,
} from "@/app/edit/[storyId]/actions";
// integration: riff (Add to your Riff piece)
import { riffReturnLink } from "@/integrations/riff/actions";
// integration: reel (Share as video)
import { reelHref } from "@/integrations/reel";
import Link from "next/link";
import { Button, buttonClasses } from "@/components/ui/Button";
import { RemoveButton } from "@/components/ui/RemoveButton";
import { Sheet } from "@/components/ui/Sheet";
import { StatusDot } from "@/components/ui/StatusDot";
import {
  isValidSlug,
  MAX_SLUG,
  numberedSlug,
  slugFrom,
} from "@/lib/story/slug";
import { storyPath } from "@/lib/story/link";
import type { ReaderLink } from "@/lib/reader-link";
import { inputClasses } from "./field";

/** The link as shown, without the scheme: "antenna.page/@jarric/". */
const shown = (url: string) => url.replace(/^https?:\/\//, "");

const PUBLISH_ERRORS: Record<string, string> = {
  "signed-out": "You're signed out. Sign in again, then publish.",
  "not-found": "This story couldn't be found.",
  "bad-link": "Use lowercase letters, numbers and hyphens.",
  "link-taken": "That link is taken by another of your stories.",
  "no-scenes": "Add a photo first.",
  failed: "It couldn't be published. Try again.",
};

const POST_ERRORS: Record<string, string> = {
  "signed-out": "You're signed out. Sign in again, then save it.",
  "not-a-post":
    "Paste the post's own link, like yourname.substack.com/p/your-post.",
  "not-found": "There's nothing at that address. Check it and try again.",
  failed: "The original post couldn't be saved. Try again.",
};

/**
 * Publishing a story (DESIGN-SYSTEM.md → Publish). For a draft: its link
 * (`antenna.page/@<username>/` and an editable name, following the title
 * until now, checked as it's typed), its original post (optional; saved with
 * Publish, or on its own), "Once it's live, this link won't
 * change.", and Publish (once the story is saved). Once live: the link,
 * Copy link and Unpublish; a story from a Riff piece leads with Add to
 * your Riff piece (primary), Copy link then secondary. A story published
 * before keeps its link: only Publish again.
 */
export function PublishSheet({
  siteUrl,
  fromRiff = false,
  storyId,
  username,
  title,
  live,
  lockedSlug,
  ready,
  saved,
  post,
  hasReaderLink,
  onClose,
  onChange,
  onPost,
}: {
  /** The site's address (from the server, so both render the same). */
  siteUrl: string;
  // integration: riff
  /** From a Riff piece: Add to your Riff piece (a signed link, made on
   * the server: `riffReturnLink`). */
  fromRiff?: boolean;
  storyId: string;
  username: string;
  title: string;
  live: boolean;
  /** The link, once it's locked (published before); null until then. */
  lockedSlug: string | null;
  /** It has a photo and a scene to show. */
  ready: boolean;
  /** Every change is saved (Publish waits for that). */
  saved: boolean;
  /** The story's original post, "" without one; null for a story from a
   * Riff piece, which goes back to Riff instead. */
  post: string | null;
  /** The writer has said where they write (Readers). */
  hasReaderLink: boolean;
  onClose: () => void;
  /** It went live or back to draft (its link locked once published), or
   * the server says it already had (another window, Your stories). */
  onChange: (next: PublishState) => void;
  /** The original post was saved ("": removed). */
  onPost: (url: string, link: ReaderLink | undefined) => void;
}) {
  const base = `${siteUrl}${storyPath(username, "")}`;
  const [slug, setSlug] = useState(lockedSlug ?? slugFrom(title));
  const [check, setCheck] = useState<
    "checking" | "free" | "taken" | "bad" | "error"
  >("checking");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [justPublished, setJustPublished] = useState(false);
  const [typedPost, setTypedPost] = useState(shown(post ?? ""));
  const postChanged = post !== null && typedPost.trim() !== shown(post);

  /** Save the original post, if it changed. False when it couldn't be. */
  const savePost = async (): Promise<boolean> => {
    if (!postChanged) return true;
    setBusy(true);
    setError(null);
    setNote(null);
    const result = await saveOriginalPost(storyId, typedPost).catch(() => null);
    setBusy(false);
    if (!result?.ok) {
      setError(POST_ERRORS[result?.reason ?? "failed"]);
      return false;
    }
    setTypedPost(shown(result.url ?? ""));
    onPost(result.url ?? "", result.link);
    setNote(result.url ? "Original post saved." : "Original post removed.");
    return true;
  };

  // A new link is checked as it's typed (and the title's own one when the
  // sheet opens: if it's taken, the next free -2, -3… is offered).
  // As it opens (and after a change here): the state as it is now; it may
  // have been published or unpublished elsewhere since this editor loaded.
  const report = useRef(onChange);
  useEffect(() => {
    report.current = onChange;
  });
  useEffect(() => {
    let stop = false;
    void getPublishState(storyId)
      .then((now) => {
        if (stop || !now) return;
        if (now.live !== live || now.lockedSlug !== lockedSlug) {
          report.current(now);
        }
      })
      .catch(() => {});
    return () => {
      stop = true;
    };
  }, [storyId, live, lockedSlug]);

  const [suggested, setSuggested] = useState(!!lockedSlug);
  useEffect(() => {
    if (lockedSlug) return;
    let stop = false;
    /** Is it free? Null when the check itself failed. */
    const freeOrNull = (candidate: string) =>
      isSlugFree(storyId, candidate).catch(() => null);
    const timer = setTimeout(
      async () => {
        if (!isValidSlug(slug)) {
          setCheck("bad");
          return;
        }
        setCheck("checking");
        if (!suggested) {
          // The title's link, or the first free -2, -3… (each checked).
          const base = slug;
          let candidate = base;
          let free = await freeOrNull(candidate);
          for (let n = 2; free === false && n < 20; n++) {
            candidate = numberedSlug(base, n);
            free = await freeOrNull(candidate);
          }
          if (stop) return;
          setSuggested(true);
          setSlug(candidate);
          setCheck(free === null ? "error" : free ? "free" : "taken");
          return;
        }
        const free = await freeOrNull(slug);
        if (!stop) setCheck(free === null ? "error" : free ? "free" : "taken");
      },
      suggested ? 400 : 0
    );
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [slug, suggested, lockedSlug, storyId]);

  const url = `${base}${lockedSlug ?? slug}`;

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setNote(done);
      setTimeout(() => setNote(null), 1500);
    } catch {
      setError("That couldn't be copied.");
    }
  };

  const publish = async () => {
    // Typed and not saved yet: it goes out with the story.
    if (!(await savePost())) return;
    setBusy(true);
    setError(null);
    const result = await publishStory(storyId, slug).catch(() => null);
    setBusy(false);
    if (!result?.ok) {
      setError(PUBLISH_ERRORS[result?.reason ?? "failed"]);
      if (result?.reason === "link-taken") setCheck("taken");
      return;
    }
    setNote("It's live.");
    setJustPublished(true);
    onChange({ live: true, lockedSlug: result.slug });
  };

  /** Riff's link for the story, signed on the server; then off to Riff
   * (which adds it to the piece and opens the piece). */
  const addToRiff = async () => {
    setBusy(true);
    setError(null);
    const result = await riffReturnLink(storyId).catch(() => null);
    if (!result?.ok) {
      setBusy(false);
      setError("Riff's link couldn't be made. Try again.");
      return;
    }
    window.location.assign(result.url);
  };

  const unpublish = async () => {
    setBusy(true);
    setError(null);
    const result = await unpublishStory(storyId).catch(() => null);
    setBusy(false);
    if (!result?.ok) {
      setError("It couldn't be unpublished. Try again.");
      return;
    }
    setNote(null);
    setJustPublished(false);
    onChange({ live: false, lockedSlug: lockedSlug ?? slug });
  };

  const linkProblem =
    check === "bad"
      ? PUBLISH_ERRORS["bad-link"]
      : check === "taken"
        ? PUBLISH_ERRORS["link-taken"]
        : check === "error"
          ? "The link couldn't be checked. Check your connection."
          : null;

  const postField = post !== null && (
    <form
      className="flex flex-col gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        void savePost();
      }}
    >
      <label htmlFor="original-post" className="type-label text-ink-muted">
        Link to original post
      </label>
      <div className="flex gap-2">
        <input
          id="original-post"
          className={`${inputClasses} min-w-0 flex-1`}
          value={typedPost}
          placeholder="yourname.substack.com/p/your-post"
          inputMode="url"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          disabled={busy}
          aria-describedby="original-post-note"
          onChange={(event) => {
            setTypedPost(event.target.value);
            setError(null);
          }}
        />
        {postChanged && (
          <Button type="submit" variant="secondary" disabled={busy}>
            Save
          </Button>
        )}
      </div>
      <p id="original-post-note" className="type-ui-small text-ink-muted">
        The story ends with a button to it. Optional.
      </p>
    </form>
  );

  return (
    <Sheet
      open
      onClose={() => !busy && onClose()}
      title={live ? "Live" : "Publish"}
      eyebrow={title.toUpperCase()}
    >
      <div className="flex flex-col gap-4">
        {live ? (
          <>
            <StatusDot status="live" label="Live" />
            <p className="type-ui-body break-all text-ink">{shown(url)}</p>
            {fromRiff && (
              // integration: riff. Back to the piece it came from (Riff adds
              // the story there):
              // the main thing to do with a story from Riff, so it leads.
              <Button disabled={busy} onClick={() => void addToRiff()}>
                Add to your Riff piece
              </Button>
            )}
            <Button
              variant={fromRiff ? "secondary" : "primary"}
              onClick={() => void copy(url, "Link copied")}
            >
              Copy link
            </Button>
            {/* integration: reel. The story as a video for Instagram. */}
            <Link
              href={reelHref(storyId)}
              className={`${buttonClasses("secondary", "tool")} w-full`}
            >
              Share as video
            </Link>
            {postField}
            {/* Said once, as it goes live: the moment it matters. */}
            {justPublished && !hasReaderLink && !post && (
              <p className="type-ui-small text-ink-muted">
                <Link
                  href="/stories/readers"
                  className="rounded-sm text-ink underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
                >
                  Add your Substack or site
                </Link>{" "}
                and your stories end with a link to it.
              </p>
            )}
            <RemoveButton
              label="Unpublish"
              confirmLabel={busy ? "Unpublishing…" : "Unpublish this story"}
              note="The link stops working until you publish again."
              disabled={busy}
              onRemove={() => void unpublish()}
            />
          </>
        ) : (
          <>
            {lockedSlug ? (
              <p className="type-ui-body break-all text-ink">{shown(url)}</p>
            ) : (
              <label className="flex flex-col gap-1.5 type-label text-ink-muted">
                Link
                <span className="flex min-w-0 items-center gap-1">
                  <span className="shrink-0 type-ui-small normal-case text-ink-faint">
                    {shown(base)}
                  </span>
                  <input
                    className={`${inputClasses} min-w-0`}
                    value={slug}
                    maxLength={MAX_SLUG}
                    spellCheck={false}
                    autoCapitalize="none"
                    disabled={busy}
                    aria-invalid={!!linkProblem}
                    onChange={(event) => {
                      setSuggested(true);
                      setSlug(event.target.value.toLowerCase());
                    }}
                  />
                </span>
              </label>
            )}
            <p className="type-ui-small text-ink-muted">
              {linkProblem ??
                (lockedSlug
                  ? "It was published before, so it keeps this link."
                  : "Once it's live, this link won't change.")}
            </p>
            {postField}
            {ready ? (
              <Button
                onClick={() => void publish()}
                disabled={busy || !saved || (!lockedSlug && check !== "free")}
              >
                {busy
                  ? "Publishing…"
                  : !saved
                    ? "Saving your changes…"
                    : lockedSlug
                      ? "Publish again"
                      : "Publish"}
              </Button>
            ) : (
              <p className="type-ui-body text-ink">
                {PUBLISH_ERRORS["no-scenes"]}
              </p>
            )}
          </>
        )}
        {(error || note) && (
          <p
            role={error ? "alert" : "status"}
            className="type-ui-small text-ink"
          >
            {error ?? note}
          </p>
        )}
      </div>
    </Sheet>
  );
}
