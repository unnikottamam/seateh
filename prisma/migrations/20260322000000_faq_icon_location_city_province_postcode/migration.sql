-- AlterTable: faq_templates — add optional icon column
ALTER TABLE "faq_templates" ADD COLUMN "icon" TEXT;

-- AlterTable: locations — add mandatory city, province, post_code
-- Added as nullable first to handle any existing rows, then set NOT NULL
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "city" TEXT;
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "province" TEXT;
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "post_code" TEXT;

UPDATE "locations" SET "city" = '' WHERE "city" IS NULL;
UPDATE "locations" SET "province" = '' WHERE "province" IS NULL;
UPDATE "locations" SET "post_code" = '' WHERE "post_code" IS NULL;

ALTER TABLE "locations" ALTER COLUMN "city" SET NOT NULL;
ALTER TABLE "locations" ALTER COLUMN "province" SET NOT NULL;
ALTER TABLE "locations" ALTER COLUMN "post_code" SET NOT NULL;
