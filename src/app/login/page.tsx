import Link from "next/link";
import { signIn, signUp } from "./actions";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const mode = params.mode === "signup" ? "signup" : "signin";
  const error = typeof params.error === "string" ? params.error : null;
  const message = typeof params.message === "string" ? params.message : null;
  const next = typeof params.next === "string" ? params.next : "/dashboard";
  const isSignup = mode === "signup";

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <h1 className="mb-6 type-display-title">
          {isSignup ? "Create your account" : "Welcome back"}
        </h1>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-md border border-border-strong bg-surface p-3 text-ink"
          >
            {error}
          </p>
        )}
        {message && (
          <p className="mb-4 rounded-md bg-surface p-3 text-ink-soft">
            {message}
          </p>
        )}

        <form className="flex flex-col gap-3">
          <input type="hidden" name="next" value={next} />
          {isSignup && (
            <label className="flex flex-col gap-1 type-ui-small text-ink-muted">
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
                className="h-11 rounded-md border border-border-strong bg-surface px-3 text-ink focus:border-accent focus:outline-none"
              />
              <span id="username-hint" className="type-ui-small text-ink-muted">
                Your stories live at storymotion.com/username
              </span>
            </label>
          )}
          <label className="flex flex-col gap-1 type-ui-small text-ink-muted">
            Email
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              className="h-11 rounded-md border border-border-strong bg-surface px-3 text-ink focus:border-accent focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1 type-ui-small text-ink-muted">
            Password
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete={isSignup ? "new-password" : "current-password"}
              className="h-11 rounded-md border border-border-strong bg-surface px-3 text-ink focus:border-accent focus:outline-none"
            />
          </label>
          <button
            formAction={isSignup ? signUp : signIn}
            className="mt-2 h-11 rounded-md bg-ink text-on-ink type-ui-button hover:bg-ink-soft"
          >
            {isSignup ? "Sign up" : "Sign in"}
          </button>
        </form>

        <p className="mt-6 type-ui-small text-ink-muted">
          {isSignup ? "Already have an account? " : "New here? "}
          <Link
            className="text-accent underline"
            href={isSignup ? "/login" : "/login?mode=signup"}
          >
            {isSignup ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </div>
    </main>
  );
}
