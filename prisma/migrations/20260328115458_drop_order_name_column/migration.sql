-- Migration: Drop the legacy `name` column from orders table
-- firstName and lastName are now the mandatory source of truth (set in previous migrations)
-- All code has been updated to use firstName/lastName instead of name

ALTER TABLE "orders" DROP COLUMN IF EXISTS "name";
