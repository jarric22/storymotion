import { requireUser } from "@/lib/auth";

export default async function DashboardPage() {
  const user = await requireUser();

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-16">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Your essays</h1>
        <form action="/auth/signout" method="post">
          <button className="text-sm text-neutral-500 underline">
            Sign out
          </button>
        </form>
      </div>
      <p className="text-neutral-600">
        Signed in as {user.email}. Nothing here yet — time to build.
      </p>
    </main>
  );
}
