"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { inputClasses } from "@/components/editor/field";
import { NewStory } from "@/components/import/NewStory";
import { AntennaRiffWordmark } from "@/components/landing/RiffWordmark";
import { Button } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import {
  type ActionResult,
  createAccountFromRiff,
  signInFromRiff,
  switchAccountForRiff,
} from "./actions";

/** Who's here, and so the one thing to do. */
export type ReceiveState =
  | { kind: "make"; byline: string }
  | { kind: "other"; signedInAs: string }
  | { kind: "signin"; email: string }
  | { kind: "create"; email: string; username: string }
  | { kind: "expired" }
  | { kind: "not-found" }
  | { kind: "unreachable" };

interface Preview {
  title: string;
  author: string;
  photo: string | null;
}

/** What happens to the piece, for someone who's never seen Antenna. */
const LINES = [
  "Your photos become full-screen scenes that drift and dissolve.",
  "Your words arrive over them, line by line, with a song if you like.",
  "Publish, and it plays right inside your Riff piece.",
];

const PROBLEMS = {
  expired: {
    title: "This link has run out",
    body: "Links from Riff last a few minutes. Go back to your piece on Riff and choose Make an Antenna edition again.",
  },
  "not-found": {
    title: "That piece couldn't be found",
    body: "It may have been deleted on Riff. Go back to Riff and try again.",
  },
  unreachable: {
    title: "Riff couldn't be reached",
    body: "Try again in a moment.",
  },
} as const;

/**
 * The receive page's body: the writer's piece on one side (its first
 * photo, its title), on the other what Antenna will do with it and the
 * one button that fits who's here. "Make it" opens the import's steps
 * (`NewStory`, from the piece). Laid out like Sign in.
 */
export function ReceiveRiff({
  state,
  preview,
}: {
  state: ReceiveState;
  preview?: Preview;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  /** The import's steps are open (Make it). */
  const [making, setMaking] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const run = (action: () => Promise<ActionResult>) => {
    setError(null);
    startTransition(async () => {
      const result = await action().catch(() => null);
      if (!result) setError("Something went wrong. Try again.");
      else if (!result.ok) setError(result.error);
      // Signed in (or out): the page works out who's here again.
      else router.refresh();
    });
  };

  const problem =
    state.kind === "expired" ||
    state.kind === "not-found" ||
    state.kind === "unreachable"
      ? PROBLEMS[state.kind]
      : null;

  return (
    // Desktop: exactly the window's height, never scrolling; the photo fills
    // its half and only the right side scrolls, inside, if it must.
    <div className="flex min-h-dvh flex-col md:h-dvh md:flex-row md:overflow-hidden">
      {/* The piece: a band on phones, half the screen on desktop. */}
      <div className="relative h-[34svh] min-h-52 shrink-0 overflow-hidden bg-bg-sunken md:h-auto md:w-1/2">
        {preview?.photo && (
          <Image
            src={preview.photo}
            alt=""
            fill
            // Resized like Antenna's own photos (Riff's originals can be
            // several MB), and first: it's the first thing a writer sees.
            sizes="(min-width: 48rem) 50vw, 100vw"
            quality={75}
            priority
            className="object-cover"
          />
        )}
        {/* Darker where the title sits: from the top on phones; evenly on
            desktop, where it's centred like a cover. */}
        <div className="absolute inset-0 bg-linear-to-b from-bg-sunken/85 via-bg-sunken/20 to-bg-sunken/30 md:hidden" />
        <div className="absolute inset-0 hidden bg-bg-sunken/50 md:block" />
        <ColorBars className="absolute inset-x-0 top-0" />
        {preview && (
          // Phones: top left. Desktop: centred, like a Riff cover.
          <div className="absolute inset-x-6 top-6 flex flex-col gap-2 text-shadow-beat md:inset-x-12 md:top-1/2 md:-translate-y-1/2 md:items-center md:gap-3 md:text-center">
            <p className="line-clamp-3 type-display-page text-ink md:type-display-cover">
              {preview.title}
            </p>
            {preview.author && (
              <p className="type-ui-body text-ink-soft">by {preview.author}</p>
            )}
          </div>
        )}
      </div>

      {/* Centred when it fits; scrolls inside on desktop when it doesn't
          (my-auto, so its top never gets cut off). */}
      <main className="flex flex-1 flex-col items-center px-6 py-10 md:overflow-y-auto md:py-16">
        <div className="flex w-full max-w-sm flex-col gap-8 md:my-auto md:gap-10">
          <Link
            href="/"
            // Phones and desktop alike: on the dark, never over the photo.
            className="mb-2 self-start rounded-sm text-ink focus-visible:outline-2 focus-visible:outline-accent md:mb-4"
          >
            <AntennaRiffWordmark />
          </Link>

          {problem ? (
            <>
              <h1 className="type-display-page text-ink">{problem.title}</h1>
              <p className="type-ui-body text-ink-soft">{problem.body}</p>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-4">
                <h1 className="type-display-page text-ink">
                  Turn your piece into a moving Story
                </h1>
                <ul className="flex flex-col gap-3">
                  {LINES.map((line) => (
                    <li
                      key={line}
                      className="flex gap-2 type-ui-body text-ink-soft"
                    >
                      <span aria-hidden className="text-accent">
                        ▸
                      </span>
                      {line}
                    </li>
                  ))}
                </ul>
              </div>

              {state.kind === "make" && (
                <div className="flex flex-col gap-4">
                  <Button
                    size="page"
                    disabled={making && !error}
                    onClick={() => {
                      setError(null);
                      setMaking(true);
                    }}
                  >
                    Make it
                  </Button>
                  <p
                    aria-live="polite"
                    className="type-ui-small text-ink-muted empty:hidden"
                  >
                    {status}
                  </p>
                </div>
              )}

              {state.kind === "other" && (
                <div className="flex flex-col gap-4">
                  <p className="type-ui-body text-ink-soft">
                    You&apos;re signed in to Antenna as {state.signedInAs}. This
                    piece belongs to a different account.
                  </p>
                  <Button
                    size="page"
                    variant="secondary"
                    disabled={pending}
                    onClick={() => run(switchAccountForRiff)}
                  >
                    Switch account
                  </Button>
                </div>
              )}

              {state.kind === "signin" && (
                <form
                  className="flex flex-col gap-5"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const password = String(
                      new FormData(event.currentTarget).get("password") ?? ""
                    );
                    run(() => signInFromRiff(password));
                  }}
                >
                  <p className="type-ui-body text-ink-soft">
                    You already have an Antenna account. Sign in to continue.
                  </p>
                  <RiffEmail email={state.email} />
                  <Field label="Password">
                    <input
                      name="password"
                      type="password"
                      required
                      autoComplete="current-password"
                      className={inputClasses}
                    />
                  </Field>
                  <Button
                    type="submit"
                    size="page"
                    className="mt-2"
                    disabled={pending}
                  >
                    Sign in to continue
                  </Button>
                </form>
              )}

              {state.kind === "create" && (
                <form
                  className="flex flex-col gap-5"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const data = new FormData(event.currentTarget);
                    run(() =>
                      createAccountFromRiff({
                        username: String(data.get("username") ?? ""),
                        password: String(data.get("password") ?? ""),
                      })
                    );
                  }}
                >
                  <RiffEmail email={state.email} />
                  <Field
                    label="Username"
                    hint="Your stories live at antenna.page/username"
                  >
                    <input
                      name="username"
                      type="text"
                      required
                      minLength={3}
                      maxLength={30}
                      defaultValue={state.username}
                      pattern="[a-zA-Z][a-zA-Z0-9\-]*[a-zA-Z0-9]"
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      className={inputClasses}
                    />
                  </Field>
                  <Field label="Password">
                    <input
                      name="password"
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      className={inputClasses}
                    />
                  </Field>
                  <Button
                    type="submit"
                    size="page"
                    className="mt-2"
                    disabled={pending}
                  >
                    Create my account
                  </Button>
                  <p className="type-ui-small text-ink-faint">
                    By creating an account, you agree to the{" "}
                    <Link
                      href="/terms"
                      className="rounded-sm underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      Terms & Privacy
                    </Link>
                    .
                  </p>
                </form>
              )}

              {error && (
                <p role="alert" className="type-ui-small text-ink">
                  {error}
                </p>
              )}
            </>
          )}
        </div>
      </main>

      {/* Make it: the import's steps, from the piece. */}
      {state.kind === "make" && making && (
        <NewStory
          byline={state.byline}
          riff={{
            onStatus: (next, failure) => {
              setStatus(next);
              if (failure) {
                setError(failure);
                setMaking(false);
              }
            },
            onLeave: () => {
              setStatus(null);
              setMaking(false);
            },
          }}
        />
      )}
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5 type-label text-ink-muted">
      {label}
      {children}
      {hint && (
        <span className="type-ui-small normal-case text-ink-faint">{hint}</span>
      )}
    </label>
  );
}

/**
 * The writer's email, as text: it's Riff's (from the signed ticket, held on
 * the server), so it isn't theirs to change here, and nothing here sends it.
 * A hidden field carries it for password managers, so the login is saved
 * under the right email.
 */
function RiffEmail({ email }: { email: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="type-label text-ink-muted">Email</p>
      <p className="type-ui-body break-all text-ink">{email}</p>
      <input
        type="email"
        // Not "username": the create form's own username field has that.
        name="email"
        value={email}
        readOnly
        hidden
        autoComplete="username"
      />
    </div>
  );
}
