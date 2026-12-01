import Link from "next/link";
import { getUser } from "@/lib/auth";

export default async function Home() {
  const user = await getUser();

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-24 text-center">
      <h1 className="text-5xl font-semibold tracking-tight">Storymotion</h1>
      <p className="max-w-md text-lg text-neutral-500">
        Essays you don&apos;t just read — you move through.
      </p>
      <Link
        href={user ? "/dashboard" : "/login"}
        className="rounded-md bg-neutral-900 px-5 py-2.5 text-white hover:bg-neutral-700"
      >
        {user ? "Go to your essays" : "Get started"}
      </Link>
    </main>
  );
}
