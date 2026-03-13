-- This migration was manually created to migrate the Supabase users table into Prisma schema.
-- Note: If you already have a "users" table with this exact schema in your database (e.g. from Supabase), 
-- you should skip running this and instead mark it as applied by running:
-- npx prisma migrate resolve --applied 20260312215000_add_user_model

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "name" TEXT,
    "email" TEXT NOT NULL,
    "password" TEXT,
    "role" TEXT NOT NULL DEFAULT 'USER',
    "phone" TEXT,
    "address" TEXT,
    "verification_token" TEXT,
    "email_verified" TIMESTAMP(3),
    "two_factor_code" TEXT,
    "two_factor_expiry" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
