"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveReaderLink } from "@/app/stories/actions";
import { inputClasses } from "@/components/editor/field";
import { SubstackMark } from "@/components/import/LinkSources";
import { PublicationLogo } from "@/components/story/EndLink";
import { Button } from "@/components/ui/Button";
import { linkAction, type ReaderLink } from "@/lib/reader-link";

const ERRORS: Record<string, string> = {
  "signed-out": "You're signed out. Sign in again, then save it.",
  "not-a-link": "That isn't a link. Try yourname.substack.com.",
  "not-found": "There's nothing at that address. Check it and try again.",
  failed: "It couldn't be saved. Try again.",
};

/**
 * Where you write: one field (a Substack or any site; emptied,
 * it's removed) with Save, and under it what readers will see at the end of
 * a story that has no original post.
 */
export function ReaderLinkForm({ link }: { link?: ReaderLink }) {
  const router = useRouter();
  const [saved, setSaved] = useState(link);
  const [typed, setTyped] = useState(link?.label ?? "");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const changed = typed.trim() !== (saved?.label ?? "");

  const save = async () => {
    if (!changed || busy) return;
    setBusy(true);
    setNote(null);
    setError(null);
    const result = await saveReaderLink(typed).catch(() => null);
    setBusy(false);
    if (!result?.ok) {
      setError(ERRORS[result?.reason ?? "failed"]);
      return;
    }
    setSaved(result.link);
    setTyped(result.link?.label ?? "");
    setNote(result.link ? "Saved." : "Removed from your stories.");
    router.refresh();
  };

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <label htmlFor="reader-link" className="type-display-title text-ink">
        Where you write
      </label>
      <div className="flex gap-2">
        <input
          id="reader-link"
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
            setNote(null);
            setError(null);
          }}
          placeholder="yourname.substack.com"
          inputMode="url"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          disabled={busy}
          aria-invalid={!!error}
          aria-describedby="reader-link-note"
          className={`${inputClasses} min-w-0 flex-1`}
        />
        <Button type="submit" variant="secondary" disabled={!changed || busy}>
          {busy ? "Saving…" : "Save"}
        </Button>
      </div>
      <p
        id="reader-link-note"
        role={error ? "alert" : "status"}
        className={`type-ui-small ${error ? "text-ink" : "text-ink-muted"}`}
      >
        {error ??
          (saved
            ? `${note ? `${note} ` : ""}When a story has no original post, it ends with this:`
            : (note ??
              "Add your Substack, or any site. Your stories end with a link to it."))}
      </p>
      {saved && !error && (
        <div className="flex items-center gap-3 rounded-md border border-border bg-surface p-3">
          <PublicationLogo logo={saved.logo} className="size-10 shrink-0" />
          <div className="flex min-w-0 flex-col">
            {saved.name && (
              <span className="truncate type-ui-body text-ink">
                {saved.name}
              </span>
            )}
            <span className="flex min-w-0 items-center gap-2 type-ui-small text-ink-soft">
              {saved.kind === "substack" && (
                <SubstackMark className="shrink-0" />
              )}
              <span className="truncate">{linkAction(saved)}</span>
            </span>
          </div>
        </div>
      )}
    </form>
  );
}
