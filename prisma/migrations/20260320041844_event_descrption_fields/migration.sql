-- AlterTable
ALTER TABLE "events" ADD COLUMN     "description" TEXT,
ADD COLUMN     "refundable" BOOLEAN NOT NULL DEFAULT false;
