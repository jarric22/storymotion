import Image from "next/image";
import Link from "next/link";
import { inputClasses } from "@/components/editor/field";
import { Wordmark } from "@/components/landing/Wordmark";
import { Button } from "@/components/ui/Button";
import { ColorBars } from "@/components/ui/ColorBars";
import { getFeaturedStory } from "@/lib/story/featured";
import { focalPosition } from "@/lib/story/focal";
import { mediaUrl } from "@/lib/story/media";
import { signIn, signUp } from "./actions";

const MODES = [
  { mode: "signin", label: "Sign in" },
  { mode: "signup", label: "Create account" },
] as const;

/**
 * Sign in and sign up (DESIGN-SYSTEM.md → Sign in): split, the example
 * story's cover on one side (darkened, its title and byline small at the
 * bottom), the form on the other; on phones a short photo band over the
 * form. A Sign in · Create account switch; `?mode=signup`, `?next=`,
 * `?error=` and `?message=` as before.
 */
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const mode = params.mode === "signup" ? "signup" : "signin";
  const error = typeof params.error === "string" ? params.error : null;
  const message = typeof params.message === "string" ? params.message : null;
  const next = typeof params.next === "string" ? params.next : "/stories";
  const isSignup = mode === "signup";
  const featured = await getFeaturedStory();
  const keepNext =
    next !== "/stories" ? `&next=${encodeURIComponent(next)}` : "";

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      {/* The photo: a band on phones, half the screen on desktop. */}
      <div className="relative h-[30vh] shrink-0 overflow-hidden bg-bg-sunken md:h-auto md:w-1/2">
        {featured && (
          <Image
            src={mediaUrl(featured.cover.storagePath)}
            alt=""
            fill
            priority
            sizes="(min-width: 768px) 50vw, 100vw"
            quality={75}
            className="object-cover"
            style={{
              objectPosition: focalPosition({
                x: featured.cover.focalX,
                y: featured.cover.focalY,
              }),
            }}
          />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-scrim/80 via-scrim/30 to-scrim/20" />
        <ColorBars className="absolute inset-x-0 top-0" />
        <Link
          href="/"
          className="absolute top-6 left-6 rounded-sm text-ink text-shadow-beat focus-visible:outline-2 focus-visible:outline-accent md:hidden"
        >
          <Wordmark />
        </Link>
        {featured && (
          <p className="absolute right-6 bottom-6 left-6 hidden text-shadow-beat md:block">
            <span className="block type-display-header text-ink">
              {featured.title}
            </span>
            <span className="type-ui-small text-ink-soft">
              by {featured.byline}
            </span>
          </p>
        )}
      </div>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-sm flex-col gap-6">
          <Link
            href="/"
            className="hidden self-start rounded-sm text-ink focus-visible:outline-2 focus-visible:outline-accent md:block"
          >
            <Wordmark />
          </Link>
          <h1 className="type-display-title text-ink">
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
                  Your stories live at storymotion.com/username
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
        </div>
      </main>
    </div>
  );
}
