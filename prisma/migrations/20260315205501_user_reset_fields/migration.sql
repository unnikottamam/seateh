-- AlterTable
ALTER TABLE "events" ALTER COLUMN "organization_id" SET DEFAULT '51b316f1-8392-4b09-ba95-87800330b1af';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "reset_token" TEXT,
ADD COLUMN     "reset_token_expiry" TIMESTAMP(3);
