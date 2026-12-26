"use client";

// integration: riff

import { TuningMark } from "@/components/ui/TuningMark";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { inputClasses } from "@/components/editor/field";
import { NewStory } from "@/components/import/NewStory";
import { AuthSplit } from "@/components/landing/AuthSplit";
import { AntennaRiffWordmark } from "../RiffWordmark";
import { Button } from "@/components/ui/Button";
import { ChevronLeftIcon } from "@/components/ui/icons";
import {
  type ActionResult,
  createAccountFromRiff,
  resetFromRiff,
  signInFromRiff,
  switchAccountForRiff,
} from "../actions";

/** Who's here, and so the one thing to do. */
export type ReceiveState =
  | { kind: "make"; byline: string }
  | { kind: "other"; signedInAs: string }
  | { kind: "signin"; email: string }
  | { kind: "create"; email: string }
  | { kind: "expired" }
  | { kind: "not-found" }
  | { kind: "unreachable" };

interface Preview {
  /** The piece's id (the import reads only this piece). */
  piece: string;
  title: string;
  author: string;
  photo: string | null;
}

/** What happens to the piece, for someone who's never seen Antenna. */
const LINES = [
  "Your photos become full-screen scenes.",
  "Your words arrive over them, with a song.",
  "It plays right inside your Riff piece.",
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
  /** The import's steps are open (Make it, as the piece's author). */
  const [making, setMaking] = useState(false);
  /** Make it was pressed before signing in: once the page knows they're
   * the author, the import opens by itself (no second Make it). */
  const [wantsToMake, setWantsToMake] = useState(false);
  /** Which screen: what happens and Make it, or the account step. */
  const [step, setStep] = useState<"intro" | "account">("intro");
  const [status, setStatus] = useState<string | null>(null);
  /** Forgot password: the reset link was sent to Riff's email. */
  const [resetSent, setResetSent] = useState(false);

  const forgotPassword = () => {
    setError(null);
    startTransition(async () => {
      const result = await resetFromRiff().catch(() => null);
      if (!result) setError("Something went wrong. Try again.");
      else if (!result.ok) setError(result.error);
      else setResetSent(true);
    });
  };

  // Signed in as the author: always the first screen (with the import
  // opening over it, or opening by itself after the account step).
  const view = state.kind === "make" ? "intro" : step;
  const opening = state.kind === "make" && (making || wantsToMake);

  const makeIt = () => {
    setError(null);
    if (state.kind === "make") setMaking(true);
    else {
      setWantsToMake(true);
      setStep("account");
    }
  };

  const run = (action: () => Promise<ActionResult>, signsIn = false) => {
    setError(null);
    startTransition(async () => {
      const result = await action().catch(() => null);
      if (!result) setError("Something went wrong. Try again.");
      else if (!result.ok) {
        setError(result.error);
        // The account was made though: on to Welcome back.
        if (result.refresh) router.refresh();
      } else {
        if (signsIn) setWantsToMake(true);
        // Signed in (or out): the page works out who's here again.
        router.refresh();
      }
    });
  };

  const problem =
    state.kind === "expired" ||
    state.kind === "not-found" ||
    state.kind === "unreachable"
      ? PROBLEMS[state.kind]
      : null;

  return (
    <>
      {/* The same split screen as Sign in (AuthSplit): the piece on one
          side, what happens and one action on the other. */}
      <AuthSplit
        side={preview && <PieceSide preview={preview} />}
        logo={<AntennaRiffWordmark />}
        corner
      >
        {problem ? (
          <>
            <h1 className="type-display-page text-ink">{problem.title}</h1>
            <p className="type-ui-body text-ink-soft">{problem.body}</p>
          </>
        ) : view === "intro" ? (
          // First, for everyone: what happens, and the one thing to do.
          <>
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
            <div className="flex flex-col gap-4">
              <Button size="page" disabled={opening} onClick={makeIt}>
                Make it
              </Button>
              <p
                aria-live="polite"
                className="flex items-center gap-2 type-ui-small text-ink-muted empty:hidden"
              >
                {status && <TuningMark />}
                {status}
              </p>
            </div>
          </>
        ) : (
          // Then, only when needed: the account step. Continue carries on
          // into the import by itself.
          <>
            {/* Back to the first screen: an icon in the dark side's top left
                corner (AuthSplit's column). */}
            <button
              type="button"
              aria-label="Back"
              onClick={() => {
                setError(null);
                setStep("intro");
              }}
              className="absolute top-3 left-3 flex size-11 cursor-pointer items-center justify-center rounded-sm text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-accent md:top-6 md:left-6"
            >
              <ChevronLeftIcon />
            </button>

            {state.kind === "other" && (
              <>
                <h1 className="type-display-page text-ink">Switch account</h1>
                <p className="type-ui-body text-ink-soft">
                  You&apos;re signed in to Antenna as {state.signedInAs}. This
                  piece belongs to a different account.
                </p>
                <Button
                  size="page"
                  disabled={pending}
                  onClick={() => run(switchAccountForRiff)}
                >
                  Switch account
                </Button>
              </>
            )}

            {state.kind === "signin" && (
              <>
                <h1 className="type-display-page text-ink">Welcome back</h1>
                <form
                  className="flex flex-col gap-4"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const password = String(
                      new FormData(event.currentTarget).get("password") ?? ""
                    );
                    run(() => signInFromRiff(password), true);
                  }}
                >
                  <RiffEmail email={state.email} />
                  <Field label="Password">
                    <input
                      name="password"
                      type="password"
                      required
                      autoFocus
                      autoComplete="current-password"
                      className={inputClasses}
                    />
                  </Field>
                  {resetSent ? (
                    <p role="status" className="type-ui-small text-ink-soft">
                      A link to reset your password is on its way to{" "}
                      {state.email}. Open it on this device: back within the
                      hour, it brings you to your piece.
                    </p>
                  ) : (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={forgotPassword}
                      className="-mt-1 self-end rounded-sm type-ui-small text-ink-faint underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50"
                    >
                      Forgot password?
                    </button>
                  )}
                  <Button
                    type="submit"
                    size="page"
                    className="mt-2"
                    disabled={pending}
                  >
                    Continue
                  </Button>
                </form>
              </>
            )}

            {state.kind === "create" && (
              <>
                <h1 className="type-display-page text-ink">
                  Create your account
                </h1>
                <form
                  className="flex flex-col gap-4"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const data = new FormData(event.currentTarget);
                    run(
                      () =>
                        createAccountFromRiff({
                          username: String(data.get("username") ?? ""),
                          password: String(data.get("password") ?? ""),
                        }),
                      true
                    );
                  }}
                >
                  <RiffEmail email={state.email} />
                  <Field
                    label="Username"
                    hint="Your stories live at antenna.page/@username"
                  >
                    <input
                      name="username"
                      type="text"
                      required
                      autoFocus
                      minLength={3}
                      maxLength={30}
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
                    Continue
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
              </>
            )}
          </>
        )}

        {!problem && error && (
          <p role="alert" className="type-ui-small text-ink">
            {error}
          </p>
        )}
      </AuthSplit>

      {/* Make it: the import's steps, from the piece. */}
      {opening && preview && (
        <NewStory
          byline={state.byline}
          riff={{
            piece: preview.piece,
            onStatus: (next, failure) => {
              setStatus(next);
              if (failure) {
                setError(failure);
                setMaking(false);
                setWantsToMake(false);
              }
            },
            onLeave: () => {
              setStatus(null);
              setMaking(false);
              setWantsToMake(false);
            },
          }}
        />
      )}
    </>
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

/**
 * The picture side: the piece's first photo (resized like Antenna's own,
 * and loaded first), evenly darkened, and its title and author in the
 * middle, like a Riff cover.
 */
function PieceSide({ preview }: { preview: Preview }) {
  return (
    <>
      {preview.photo && (
        <Image
          src={preview.photo}
          alt=""
          fill
          // Riff's originals can be several MB; it's the first thing seen.
          sizes="(min-width: 48rem) 50vw, 100vw"
          quality={75}
          priority
          className="object-cover"
        />
      )}
      {/* The photo stays bright: a light veil over it all, darker only
          behind the title. */}
      <div className="absolute inset-0 bg-bg-sunken/15" />
      <div className="absolute inset-0 bg-radial from-bg-sunken/65 to-transparent to-70%" />
      {/* Centred, like a Riff cover. */}
      <div className="absolute inset-x-6 top-1/2 flex -translate-y-1/2 flex-col items-center gap-2 text-center text-shadow-beat md:inset-x-12 md:gap-3">
        <p className="line-clamp-3 type-display-page text-ink md:type-display-cover">
          {preview.title}
        </p>
        {preview.author && (
          <p className="type-ui-body text-ink-soft">by {preview.author}</p>
        )}
      </div>
    </>
  );
}
