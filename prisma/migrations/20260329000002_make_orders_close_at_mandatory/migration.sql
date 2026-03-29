-- 1. Backfill existing null values with 24 hours before start_date
UPDATE "events" 
SET "orders_close_at" = "start_date" - INTERVAL '1 day' 
WHERE "orders_close_at" IS NULL;

-- 2. Alter column to NOT NULL
ALTER TABLE "events" ALTER COLUMN "orders_close_at" SET NOT NULL;
