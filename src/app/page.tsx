import Link from "next/link";
import { getUser } from "@/lib/auth";

export default async function Home() {
  const user = await getUser();

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-24 text-center">
      <h1 className="type-display-hero">
        Story<em>motion</em>
      </h1>
      <p className="max-w-md text-ink-muted">
        Your story, in motion. Bring finished writing and its photos, and
        readers move through it on their phone.
      </p>
      <Link
        href={user ? "/dashboard" : "/login"}
        className="flex h-13 items-center px-6 rounded-md bg-ink text-on-ink type-ui-button hover:bg-ink-soft"
      >
        {user ? "Your stories" : "Bring your story"}
      </Link>
    </main>
  );
}
