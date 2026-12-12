"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";

/**
 * The writer's account (DESIGN-SYSTEM.md → Dashboard): a 40px round chip
 * with their initial, opening a sheet with who's signed in and Sign out.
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
          </div>
        </Sheet>
      )}
    </>
  );
}
