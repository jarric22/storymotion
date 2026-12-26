-- What a view says besides that it happened: the kind of place its link was
-- (Substack, Instagram, …; null when nothing said), and whether the reader
-- reached the end. Nothing about the reader. `story_views` keeps its row-level
-- security as it is.

-- AlterTable
ALTER TABLE "story_views" ADD COLUMN     "finished" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "source" TEXT;

