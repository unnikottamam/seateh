/*
  Warnings:

  - A unique constraint covering the columns `[slug]` on the table `users` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "events" ALTER COLUMN "organization_id" SET DEFAULT '51b316f1-8392-4b09-ba95-87800330b1af';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "slug" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "users_slug_key" ON "users"("slug");
