/*
  Warnings:

  - You are about to drop the column `is_locked` on the `seats` table. All the data in the column will be lost.
  - You are about to drop the column `locked_at` on the `seats` table. All the data in the column will be lost.
  - You are about to drop the column `locked_by` on the `seats` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "seats" DROP COLUMN "is_locked",
DROP COLUMN "locked_at",
DROP COLUMN "locked_by";
