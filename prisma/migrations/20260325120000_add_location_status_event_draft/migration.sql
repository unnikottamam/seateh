-- Add status column to locations
ALTER TABLE "locations" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'DRAFT';

-- Update events to use DRAFT as default and migrate PENDING → DRAFT
ALTER TABLE "events" ALTER COLUMN "status" SET DEFAULT 'DRAFT';
UPDATE "events" SET "status" = 'DRAFT' WHERE "status" = 'PENDING';
