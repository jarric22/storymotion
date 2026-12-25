"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteAccount } from "@/app/stories/actions";
import { inputClasses } from "@/components/editor/field";
import { Button } from "@/components/ui/Button";
import { TrashIcon } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/Sheet";

/**
 * The writer's account (DESIGN-SYSTEM.md → Dashboard): a 40px round chip
 * with their initial, opening a sheet with who's signed in, Sign out, and
 * Delete account: it says what goes, and only goes ahead once the writer
 * types their username (it can't be undone).
 */
export function AccountButton({
  name,
  username,
  email,
}: {
  name: string;
  username: string;
  email: string;
}) {
  const [open, setOpen] = useState(false);
  const initial = (name.trim()[0] ?? username[0] ?? "?").toUpperCase();
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Account"
        className="flex size-10 shrink-0 items-center justify-center rounded-full border border-control bg-surface type-ui-button text-ink hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {initial}
      </button>
      {open && (
        <Sheet
          open
          onClose={() => setOpen(false)}
          title={name}
          eyebrow={`@${username.toUpperCase()}`}
        >
          <div className="flex flex-col gap-4">
            <p className="type-ui-body text-ink-muted">{email}</p>
            <form action="/auth/signout" method="post">
              <Button type="submit" variant="secondary" className="w-full">
                Sign out
              </Button>
            </form>
            <DeleteAccount username={username} />
          </div>
        </Sheet>
      )}
    </>
  );
}

/**
 * Delete account: a quiet button that opens the confirmation. It says what
 * goes (every story, Live ones too, and every photo, for good), asks for
 * the username, and deletes only when it matches. Then home, signed out.
 */
function DeleteAccount({ username }: { username: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const matches = typed.trim().toLowerCase() === username;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="self-center rounded-sm py-2 type-ui-small text-ink-faint underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
      >
        Delete account
      </button>
    );
  }

  const remove = async () => {
    if (!matches || busy) return;
    setBusy(true);
    setError(null);
    const result = await deleteAccount(typed).catch(() => null);
    if (result?.ok) {
      router.replace("/");
      router.refresh();
      return;
    }
    setBusy(false);
    setError(
      result?.reason === "signed-out"
        ? "You're signed out. Sign in again, then delete your account."
        : result?.reason === "mismatch"
          ? "That isn't your username."
          : "Your account couldn't be deleted. Try again."
    );
  };

  return (
    <form
      className="flex flex-col gap-3 border-t border-border pt-4"
      onSubmit={(event) => {
        event.preventDefault();
        void remove();
      }}
    >
      <p className="type-ui-body text-ink">
        This deletes your account and every story in it, Live ones too, with all
        their photos. It can&rsquo;t be undone.
      </p>
      <label className="flex flex-col gap-1.5 type-label text-ink-muted">
        Type {username} to confirm
        <input
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          autoFocus
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          disabled={busy}
          className={inputClasses}
        />
      </label>
      {error && (
        <p role="alert" className="type-ui-small text-ink">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button
          type="button"
          variant="secondary"
          className="flex-1"
          disabled={busy}
          onClick={() => {
            setOpen(false);
            setTyped("");
            setError(null);
          }}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          className="flex-1 gap-2"
          disabled={!matches || busy}
        >
          <TrashIcon />
          {busy ? "Deleting…" : "Delete account"}
        </Button>
      </div>
    </form>
  );
}
