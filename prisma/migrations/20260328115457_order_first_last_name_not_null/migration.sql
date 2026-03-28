-- Migration: Apply NOT NULL constraints to first_name and last_name on orders
-- Step 2 of 2: Now that all rows are backfilled, enforce mandatory constraints

-- Ensure no NULLs remain before applying constraint (safety net)
UPDATE "orders"
SET "first_name" = 'N/A'
WHERE "first_name" IS NULL;

UPDATE "orders"
SET "last_name" = 'N/A'
WHERE "last_name" IS NULL;

-- Apply NOT NULL constraints
ALTER TABLE "orders" ALTER COLUMN "first_name" SET NOT NULL;
ALTER TABLE "orders" ALTER COLUMN "last_name" SET NOT NULL;
