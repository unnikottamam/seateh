/*
  Warnings:

  - Added the required column `address` to the `locations` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "events" ADD COLUMN "youtube_video_url" TEXT;

-- 1. Add the address column as nullable first
ALTER TABLE "locations" ADD COLUMN "address" TEXT;

-- 2. Update existing records with '123'
UPDATE "locations" SET "address" = '123' WHERE "address" IS NULL;

-- 3. Now make the column NOT NULL
ALTER TABLE "locations" ALTER COLUMN "address" SET NOT NULL;
