import "server-only";
import { removeStoryFolder } from "@/lib/media/store";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Delete a writer's account and everything in it, for good. The sign-in
 * account goes first (Supabase Auth): the database follows it on its own
 * (`profiles` → `stories` → `scenes`, `beats`, `media`, all ON DELETE
 * CASCADE). Then each story's photo folder (`stories/<id>/`): files after
 * rows, as with deleting one story (leftover files are better than a
 * story whose photos have gone). False when the account couldn't be
 * deleted (then nothing was).
 */
export async function deleteAccountData(userId: string): Promise<boolean> {
  const stories = await prisma.story.findMany({
    where: { authorId: userId },
    select: { id: true },
  });
  const { error } = await createAdminClient().auth.admin.deleteUser(userId);
  if (error) return false;
  for (const { id } of stories) {
    await removeStoryFolder(id).catch(() => {});
  }
  return true;
}
