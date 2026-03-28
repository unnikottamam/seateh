-- Migration: Add firstName and lastName to orders (nullable, with backfill from name)
-- Step 1 of 2: Add columns as nullable and populate from existing name field

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "first_name" TEXT;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "last_name" TEXT;

-- Backfill: split existing name into first_name and last_name
-- If name has 2+ words: first word → first_name, rest → last_name
-- If name has 1 word only: that word → first_name, 'N/A' → last_name
-- If name is NULL or empty: 'N/A' for both
UPDATE "orders"
SET
  "first_name" = CASE
    WHEN "name" IS NULL OR TRIM("name") = '' THEN 'N/A'
    ELSE SPLIT_PART(TRIM("name"), ' ', 1)
  END,
  "last_name" = CASE
    WHEN "name" IS NULL OR TRIM("name") = '' THEN 'N/A'
    WHEN STRPOS(TRIM("name"), ' ') = 0 THEN 'N/A'
    ELSE TRIM(SUBSTRING(TRIM("name") FROM STRPOS(TRIM("name"), ' ') + 1))
  END;
