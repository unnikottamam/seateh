-- AlterTable: users — add columns required by Better Auth that were missing from migrations
ALTER TABLE "users"
    ADD COLUMN IF NOT EXISTS "image" TEXT,
    ADD COLUMN IF NOT EXISTS "two_factor_enabled" BOOLEAN NOT NULL DEFAULT false;

-- Change email_verified from TIMESTAMP to BOOLEAN (Better Auth expects boolean)
-- Drop old column and add new one
ALTER TABLE "users" DROP COLUMN IF EXISTS "email_verified";
ALTER TABLE "users" ADD COLUMN "email_verified" BOOLEAN NOT NULL DEFAULT false;

-- Drop legacy columns no longer in schema
ALTER TABLE "users"
    DROP COLUMN IF EXISTS "password",
    DROP COLUMN IF EXISTS "verification_token",
    DROP COLUMN IF EXISTS "two_factor_code",
    DROP COLUMN IF EXISTS "two_factor_expiry";
