import "server-only";
import { removeStoryFolder, storyFolder } from "@/lib/media/store";
import { prisma } from "@/lib/prisma";
import { refreshStoryLinks } from "@/lib/story/db";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Delete a writer's account and everything in it, for good. The sign-in
 * account goes first (Supabase Auth): the database follows it on its own
 * (`profiles` → `stories` → `scenes`, `beats`, `media`, all ON DELETE
 * CASCADE). Then each story's photo folder (`stories/<id>/`): files after
 * rows, as with deleting one story (leftover files are better than a
 * story whose photos have gone), each checked and retried once; any still
 * left are logged by story id for cleanup. False when the account couldn't
 * be deleted (then nothing was).
 */
export async function deleteAccountData(userId: string): Promise<boolean> {
  const stories = await prisma.story.findMany({
    where: { authorId: userId },
    select: { id: true, slug: true, author: { select: { username: true } } },
  });
  const { error } = await createAdminClient().auth.admin.deleteUser(userId);
  if (error) return false;
  // Their stories stop being readable now, not when a kept copy runs out.
  for (const { slug, author } of stories) {
    refreshStoryLinks(author.username, slug);
  }
  // Photos: each folder emptied, checked, and tried once more if anything
  // is left. Whatever still remains is logged (the account is already
  // gone, so this is the only record of which folders were theirs).
  const left: string[] = [];
  for (const { id } of stories) {
    if (await emptied(id)) continue;
    if (!(await emptied(id))) left.push(id);
  }
  if (left.length) {
    console.error(
      `Account ${userId} deleted, but photo folders remain: ${left.map(storyFolder).join(", ")}`
    );
  }
  return true;
}

/** Empty a story's photo folder; true when nothing is left in it. */
async function emptied(storyId: string): Promise<boolean> {
  await removeStoryFolder(storyId).catch(() => {});
  const { data, error } = await createAdminClient()
    .storage.from("media")
    .list(storyFolder(storyId), { limit: 1 });
  return !error && !(data ?? []).some((item) => item.id !== null);
}
