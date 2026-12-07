import { requireUser } from "@/lib/auth";

export default async function DashboardPage() {
  const user = await requireUser();

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-16">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="type-display-title">Your stories</h1>
        <form action="/auth/signout" method="post">
          <button className="type-ui-small text-ink-muted underline">
            Sign out
          </button>
        </form>
      </div>
      <p className="text-ink-muted">
        Signed in as {user.email}. Nothing here yet.
      </p>
    </main>
  );
}
