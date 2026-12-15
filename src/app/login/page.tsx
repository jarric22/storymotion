import Link from "next/link";
import { redirect } from "next/navigation";
import { inputClasses } from "@/components/editor/field";
import { AuthSplit } from "@/components/landing/AuthSplit";
import { LoginTv } from "@/components/landing/LoginTv";
import { Wordmark } from "@/components/landing/Wordmark";
import { Button } from "@/components/ui/Button";
import { getUser } from "@/lib/auth";
import { cameFromResetLink, RESET_EXPIRED } from "@/lib/passwordReset";
import { getPhoneStory } from "@/lib/story/featured";
import { requestReset, setNewPassword, signIn, signUp } from "./actions";

const MODES = [
  { mode: "signin", label: "Sign in" },
  { mode: "signup", label: "Create account" },
] as const;

/**
 * Sign in and sign up (DESIGN-SYSTEM.md → Sign in): split, an old TV
 * playing the landing phone's story on one side (`LoginTv`), the form on
 * the other; on phones a band of it over the form. A Sign in · Create account switch; `?mode=signup`, `?next=`,
 * Forgot password (`?mode=reset`: an email for the link) and Set a new
 * password (`?mode=new`, where the link lands, signed in);
 * `?error=` and `?message=` as before.
 */
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const mode =
    params.mode === "signup" || params.mode === "reset" || params.mode === "new"
      ? params.mode
      : "signin";
  const error = typeof params.error === "string" ? params.error : null;
  const message = typeof params.message === "string" ? params.message : null;
  const next = typeof params.next === "string" ? params.next : "/stories";
  const isSignup = mode === "signup";
  const story = await getPhoneStory();
  const keepNext =
    next !== "/stories" ? `&next=${encodeURIComponent(next)}` : "";
  // Set a new password needs the reset link's sign-in, just now.
  const user = mode === "new" ? await getUser() : null;
  if (mode === "new" && !(user && (await cameFromResetLink(user.id)))) {
    redirect(
      `/login?mode=reset&error=${encodeURIComponent(RESET_EXPIRED)}${keepNext}`
    );
  }
  const notices = (
    <>
      {error && (
        <p role="alert" className="type-ui-small text-ink">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="type-ui-small text-ink-soft">
          {message}
        </p>
      )}
    </>
  );

  if (mode === "reset" || mode === "new") {
    const reset = mode === "reset";
    return (
      <AuthSplit side={<LoginTv story={story} />} logo={<Wordmark color />}>
        <h1 className="type-display-page text-ink">
          {reset ? "Reset your password" : "Set a new password"}
        </h1>
        <p className="type-ui-body text-ink-muted">
          {reset
            ? "Enter your account's email and we'll send you a link to set a new password."
            : "Choose a new password for your account."}
        </p>
        {notices}
        <form className="flex flex-col gap-4">
          <input type="hidden" name="next" value={next} />
          {reset ? (
            <label className="flex flex-col gap-1.5 type-label text-ink-muted">
              Email
              <input
                name="email"
                type="email"
                required
                autoFocus
                autoComplete="email"
                className={inputClasses}
              />
            </label>
          ) : (
            <label className="flex flex-col gap-1.5 type-label text-ink-muted">
              New password
              <input
                name="password"
                type="password"
                required
                autoFocus
                minLength={8}
                autoComplete="new-password"
                className={inputClasses}
              />
            </label>
          )}
          <Button
            type="submit"
            size="page"
            className="mt-2"
            formAction={reset ? requestReset : setNewPassword}
          >
            {reset ? "Send link" : "Save password"}
          </Button>
        </form>
        {reset && (
          <p className="type-ui-small text-ink-faint">
            <Link
              href={`/login${keepNext ? `?${keepNext.slice(1)}` : ""}`}
              className="rounded-sm underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
            >
              Back to sign in
            </Link>
          </p>
        )}
      </AuthSplit>
    );
  }

  return (
    <AuthSplit side={<LoginTv story={story} />} logo={<Wordmark color />}>
      <h1 className="type-display-page text-ink">
        {isSignup ? "Create your account" : "Welcome back"}
      </h1>

      <nav
        aria-label="Sign in or create an account"
        className="flex self-start rounded-sm bg-surface-alt p-[3px]"
      >
        {MODES.map((m) => (
          <Link
            key={m.mode}
            href={
              m.mode === "signup"
                ? `/login?mode=signup${keepNext}`
                : `/login${keepNext ? `?${keepNext.slice(1)}` : ""}`
            }
            aria-current={mode === m.mode ? "page" : undefined}
            className={`flex min-h-9 items-center rounded-sm px-3 type-ui-small transition-colors focus-visible:outline-2 focus-visible:outline-accent ${mode === m.mode ? "bg-control text-ink" : "text-ink-muted hover:text-ink"}`}
          >
            {m.label}
          </Link>
        ))}
      </nav>

      {notices}

      <form className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />
        {isSignup && (
          <label className="flex flex-col gap-1.5 type-label text-ink-muted">
            Username
            <input
              name="username"
              type="text"
              required
              minLength={3}
              maxLength={30}
              pattern="[a-zA-Z][a-zA-Z0-9\-]*[a-zA-Z0-9]"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              aria-describedby="username-hint"
              className={inputClasses}
            />
            <span
              id="username-hint"
              className="type-ui-small normal-case text-ink-faint"
            >
              Your stories live at antenna.page/username
            </span>
          </label>
        )}
        <label className="flex flex-col gap-1.5 type-label text-ink-muted">
          Email
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            className={inputClasses}
          />
        </label>
        <label className="flex flex-col gap-1.5 type-label text-ink-muted">
          Password
          <input
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={isSignup ? "new-password" : "current-password"}
            className={inputClasses}
          />
        </label>
        {!isSignup && (
          <Link
            href={`/login?mode=reset${keepNext}`}
            className="-mt-1 self-end rounded-sm type-ui-small text-ink-faint underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
          >
            Forgot password?
          </Link>
        )}
        <Button
          type="submit"
          size="page"
          className="mt-2"
          formAction={isSignup ? signUp : signIn}
        >
          {isSignup ? "Create account" : "Sign in"}
        </Button>
      </form>
      <p className="type-ui-small text-ink-faint">
        {isSignup ? "By creating an account, you agree to the " : ""}
        <Link
          href="/terms"
          className="rounded-sm underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          Terms & Privacy
        </Link>
        {isSignup ? "." : ""}
      </p>
    </AuthSplit>
  );
}
