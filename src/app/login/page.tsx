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
        <h1 className="mb-6 text-2xl font-semibold">
          {isSignup ? "Create your account" : "Welcome back"}
        </h1>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        {message && (
          <p className="mb-4 rounded-md bg-green-50 p-3 text-sm text-green-700">
            {message}
          </p>
        )}

        <form className="flex flex-col gap-3">
          <input type="hidden" name="next" value={next} />
          <label className="flex flex-col gap-1 text-sm">
            Email
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              className="rounded-md border border-neutral-300 px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Password
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete={isSignup ? "new-password" : "current-password"}
              className="rounded-md border border-neutral-300 px-3 py-2"
            />
          </label>
          <button
            formAction={isSignup ? signUp : signIn}
            className="mt-2 rounded-md bg-neutral-900 px-4 py-2 text-white hover:bg-neutral-700"
          >
            {isSignup ? "Sign up" : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-sm text-neutral-500">
          {isSignup ? "Already have an account? " : "New here? "}
          <Link
            className="underline"
            href={isSignup ? "/login" : "/login?mode=signup"}
          >
            {isSignup ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </div>
    </main>
  );
}
