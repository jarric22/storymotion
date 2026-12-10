import Link from "next/link";
import { NewStory } from "@/components/import/NewStory";
import { StatusDot } from "@/components/ui/StatusDot";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listStoriesByOwner, storyPath } from "@/lib/story/db";

const MODE_LABEL = { slide: "Slide", scroll: "Scroll" } as const;

export default async function DashboardPage() {
  const user = await requireUser();
  const [profile, stories] = await Promise.all([
    prisma.profile.findUnique({
      where: { id: user.id },
      select: { username: true, displayName: true },
    }),
    listStoriesByOwner(user.id),
  ]);

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-16">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="type-display-title">Your stories</h1>
        <div className="flex items-center gap-4">
          <form action="/auth/signout" method="post">
            <button className="type-ui-small text-ink-muted underline">
              Sign out
            </button>
          </form>
          {profile && (
            <NewStory
              byline={profile.displayName?.trim() || profile.username}
            />
          )}
        </div>
      </div>

      {!profile || stories.length === 0 ? (
        <p className="text-ink-muted">
          Signed in as {user.email}. Nothing here yet: start one with New story.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {stories.map((story) => (
            <li
              key={story.id}
              className="flex items-stretch rounded-md border border-border bg-surface transition-colors hover:border-border-strong"
            >
              <Link
                href={`/edit/${story.id}`}
                aria-label={`Edit ${story.title}`}
                className="flex min-w-0 flex-1 items-center justify-between gap-4 rounded-l-md px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="truncate type-ui-body text-ink">
                    {story.title}
                  </span>
                  <span className="type-label uppercase text-ink-muted">
                    {MODE_LABEL[story.mode]}
                  </span>
                </span>
                <StatusDot
                  status={story.status === "published" ? "live" : "draft"}
                  label={story.status === "published" ? "Live" : "Draft"}
                />
              </Link>
              <Link
                href={storyPath(profile.username, story.slug)}
                aria-label={`Read ${story.title}`}
                className="flex items-center border-l border-border px-4 type-ui-small text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Read
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
