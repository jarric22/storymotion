import Link from "next/link";
import { inputClasses } from "@/components/editor/field";
import { LoginTv } from "@/components/landing/LoginTv";
import { Wordmark } from "@/components/landing/Wordmark";
import { Button } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import { getPhoneStory } from "@/lib/story/featured";
import { signIn, signUp } from "./actions";

const MODES = [
  { mode: "signin", label: "Sign in" },
  { mode: "signup", label: "Create account" },
] as const;

/**
 * Sign in and sign up (DESIGN-SYSTEM.md → Sign in): split, an old TV
 * playing the landing phone's story on one side (`LoginTv`), the form on
 * the other; on phones a band of it over the form. A Sign in · Create account switch; `?mode=signup`, `?next=`,
 * `?error=` and `?message=` as before.
 */
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const mode = params.mode === "signup" ? "signup" : "signin";
  const error = typeof params.error === "string" ? params.error : null;
  const message = typeof params.message === "string" ? params.message : null;
  const next = typeof params.next === "string" ? params.next : "/stories";
  const isSignup = mode === "signup";
  const story = await getPhoneStory();
  const keepNext =
    next !== "/stories" ? `&next=${encodeURIComponent(next)}` : "";

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      {/* The TV: a band on phones, half the screen on desktop. */}
      <div className="relative h-[22svh] min-h-36 shrink-0 overflow-hidden bg-bg-sunken md:h-auto md:w-1/2">
        <LoginTv story={story} />
        <ColorBars className="absolute inset-x-0 top-0" />
        {/* Phones: the wordmark over the photo, on a soft dark top edge. */}
        <div className="absolute inset-x-0 top-0 h-28 bg-linear-to-b from-scrim/70 to-transparent md:hidden" />
        <Link
          href="/"
          className="absolute top-6 left-6 rounded-sm text-ink text-shadow-beat focus-visible:outline-2 focus-visible:outline-accent md:hidden"
        >
          <Wordmark />
        </Link>
      </div>

      <main className="flex flex-1 items-center justify-center px-6 py-6 md:py-12">
        <div className="flex w-full max-w-sm flex-col gap-4 md:gap-6">
          <Link
            href="/"
            className="hidden self-start rounded-sm text-ink focus-visible:outline-2 focus-visible:outline-accent md:block"
          >
            <Wordmark />
          </Link>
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
        </div>
      </main>
    </div>
  );
}
