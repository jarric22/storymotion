import { AccountButton } from "@/components/dashboard/AccountButton";
import { StoryCard } from "@/components/dashboard/StoryCard";
import { NewStory } from "@/components/import/NewStory";
import { ColorBars } from "@/components/ui/ColorBars";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listStoriesByOwner, storyPath } from "@/lib/story/db";

/**
 * The writer's home (DESIGN-SYSTEM.md → Dashboard): Your stories, a link
 * field to bring one in, and every story as its title page in miniature.
 * The first visit is just the bring-in, larger.
 */
export default async function DashboardPage() {
  const user = await requireUser();
  const [profile, stories] = await Promise.all([
    prisma.profile.findUnique({
      where: { id: user.id },
      select: { username: true, displayName: true },
    }),
    listStoriesByOwner(user.id),
  ]);
  const name = profile?.displayName?.trim() || profile?.username || "";
  const live = stories.filter((s) => s.status === "published").length;
  const drafts = stories.length - live;
  const counts = [
    live > 0 && `${live} LIVE`,
    `${drafts} ${drafts === 1 ? "DRAFT" : "DRAFTS"}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex min-h-dvh flex-col">
      <ColorBars />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 pt-8 pb-16 md:px-6">
        <header className="flex items-start gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h1 className="type-display-title">Your stories</h1>
            {stories.length > 0 && (
              <p className="type-label text-ink-muted">{counts}</p>
            )}
          </div>
          {profile && (
            <AccountButton
              name={name}
              username={profile.username}
              email={user.email ?? ""}
            />
          )}
        </header>

        {profile && stories.length === 0 ? (
          // The first visit: bringing a story in is the page.
          <section className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 pb-[10vh]">
            <div className="flex flex-col gap-2">
              <h2 className="type-display-cover">Bring your first story in</h2>
              <p className="type-ui-body text-ink-muted">
                Paste a link to a Google Doc or a Substack post. Your words and
                photos come with it.
              </p>
            </div>
            <NewStory byline={name} first />
          </section>
        ) : (
          profile && (
            <>
              <section aria-label="Bring a story in" className="max-w-2xl">
                <NewStory byline={name} />
              </section>
              <ul className="grid grid-cols-1 gap-x-6 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
                {stories.map((story) => (
                  <StoryCard
                    key={story.id}
                    story={story}
                    readHref={storyPath(profile.username, story.slug)}
                  />
                ))}
              </ul>
            </>
          )
        )}
      </main>
    </div>
  );
}
