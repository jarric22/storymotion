-- The link at the end of a writer's stories can be any site, not only a
-- Substack: the column and the clicks table are renamed (nothing is lost),
-- and what the end card shows of a Substack (its name and logo) is kept.

ALTER TABLE "profiles" RENAME COLUMN "substack_url" TO "link_url";
ALTER TABLE "profiles" ADD COLUMN "link_kind" TEXT,
ADD COLUMN "link_name" TEXT,
ADD COLUMN "link_logo" TEXT;
UPDATE "profiles" SET "link_kind" = 'substack' WHERE "link_url" IS NOT NULL;

ALTER TABLE "substack_clicks" RENAME TO "link_clicks";
ALTER TABLE "link_clicks" RENAME CONSTRAINT "substack_clicks_pkey" TO "link_clicks_pkey";
ALTER TABLE "link_clicks" RENAME CONSTRAINT "substack_clicks_story_id_fkey" TO "link_clicks_story_id_fkey";
ALTER INDEX "substack_clicks_story_id_created_at_idx" RENAME TO "link_clicks_story_id_created_at_idx";
-- Row-level security stays on through a rename; only the policy's name changes.
ALTER POLICY "substack_clicks_owner_read" ON "link_clicks" RENAME TO "link_clicks_owner_read";
