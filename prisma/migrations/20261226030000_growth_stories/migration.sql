-- Growth stories: who pitched each one, when it was sent, opened, read and
-- claimed, and the writer's name and the title as they were when claimed.

-- AlterTable
ALTER TABLE "story_pitches" ADD COLUMN     "claimed_at" TIMESTAMP(3),
ADD COLUMN     "opened_at" TIMESTAMP(3),
ADD COLUMN     "pitched_by" UUID,
ADD COLUMN     "read_at" TIMESTAMP(3),
ADD COLUMN     "sent_on" DATE,
ADD COLUMN     "title" TEXT,
ADD COLUMN     "writer" TEXT;

-- AddForeignKey
ALTER TABLE "story_pitches" ADD CONSTRAINT "story_pitches_pitched_by_fkey" FOREIGN KEY ("pitched_by") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
