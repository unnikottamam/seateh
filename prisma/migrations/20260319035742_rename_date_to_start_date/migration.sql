/*
  Warnings:

  - You are about to drop the column `date` on the `events` table. All the data in the column will be lost.
  - Added the required column `start_date` to the `events` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
-- Rename the existing column
ALTER TABLE "events" RENAME COLUMN "date" TO "start_date";

-- Add the new columns
ALTER TABLE "events" ADD COLUMN "end_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "events" ADD COLUMN "timezone" TEXT NOT NULL DEFAULT 'America/Vancouver';