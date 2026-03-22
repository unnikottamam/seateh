-- Change users.id and all related columns from UUID to TEXT
-- so Better Auth can use its own string ID format

-- Drop all FK constraints that reference users.id
ALTER TABLE "sessions" DROP CONSTRAINT IF EXISTS "sessions_user_id_fkey";
ALTER TABLE "accounts" DROP CONSTRAINT IF EXISTS "accounts_user_id_fkey";
ALTER TABLE "two_factors" DROP CONSTRAINT IF EXISTS "two_factors_user_id_fkey";
ALTER TABLE "payment_gateways" DROP CONSTRAINT IF EXISTS "payment_gateways_organization_id_fkey";
ALTER TABLE "events" DROP CONSTRAINT IF EXISTS "events_organization_id_fkey";

-- Change users.id from UUID to TEXT
ALTER TABLE "users" ALTER COLUMN "id" TYPE TEXT;

-- Change all FK columns that reference users.id
ALTER TABLE "sessions" ALTER COLUMN "user_id" TYPE TEXT;
ALTER TABLE "accounts" ALTER COLUMN "user_id" TYPE TEXT;
ALTER TABLE "two_factors" ALTER COLUMN "user_id" TYPE TEXT;
ALTER TABLE "payment_gateways" ALTER COLUMN "organization_id" TYPE TEXT;
ALTER TABLE "events" ALTER COLUMN "organization_id" TYPE TEXT;

-- Change audit columns (created_by / updated_by) that store user IDs
ALTER TABLE "users" ALTER COLUMN "created_by" TYPE TEXT;
ALTER TABLE "users" ALTER COLUMN "updated_by" TYPE TEXT;
ALTER TABLE "faq_templates" ALTER COLUMN "created_by" TYPE TEXT;
ALTER TABLE "faq_templates" ALTER COLUMN "updated_by" TYPE TEXT;
ALTER TABLE "payment_gateways" ALTER COLUMN "created_by" TYPE TEXT;
ALTER TABLE "payment_gateways" ALTER COLUMN "updated_by" TYPE TEXT;
ALTER TABLE "locations" ALTER COLUMN "created_by" TYPE TEXT;
ALTER TABLE "locations" ALTER COLUMN "updated_by" TYPE TEXT;
ALTER TABLE "events" ALTER COLUMN "created_by" TYPE TEXT;
ALTER TABLE "events" ALTER COLUMN "updated_by" TYPE TEXT;
ALTER TABLE "seats" ALTER COLUMN "created_by" TYPE TEXT;
ALTER TABLE "seats" ALTER COLUMN "updated_by" TYPE TEXT;
ALTER TABLE "orders" ALTER COLUMN "created_by" TYPE TEXT;
ALTER TABLE "orders" ALTER COLUMN "updated_by" TYPE TEXT;

-- Re-add FK constraints
ALTER TABLE "sessions"
    ADD CONSTRAINT "sessions_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "accounts"
    ADD CONSTRAINT "accounts_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "two_factors"
    ADD CONSTRAINT "two_factors_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "payment_gateways"
    ADD CONSTRAINT "payment_gateways_organization_id_fkey"
    FOREIGN KEY ("organization_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "events"
    ADD CONSTRAINT "events_organization_id_fkey"
    FOREIGN KEY ("organization_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
