-- CreateTable: payment_gateways
CREATE TABLE "payment_gateways" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "organization_id" UUID NOT NULL,
    "label" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'STRIPE',
    "publishable_key" TEXT NOT NULL,
    "secret_key_encrypted" TEXT NOT NULL,
    "webhook_secret_encrypted" TEXT,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID,
    "updated_by" UUID,
    CONSTRAINT "payment_gateways_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "payment_gateways"
    ADD CONSTRAINT "payment_gateways_organization_id_fkey"
    FOREIGN KEY ("organization_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable: reservation_otps
CREATE TABLE "reservation_otps" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "seat_ids" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "event_id" UUID NOT NULL,
    "lock_token" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "reservation_otps_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "reservation_otps_email_event_id_idx" ON "reservation_otps"("email", "event_id");

ALTER TABLE "reservation_otps"
    ADD CONSTRAINT "reservation_otps_event_id_fkey"
    FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable: events
ALTER TABLE "events"
    ADD COLUMN "is_free" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "payment_gateway_id" UUID;

ALTER TABLE "events"
    ADD CONSTRAINT "events_payment_gateway_id_fkey"
    FOREIGN KEY ("payment_gateway_id") REFERENCES "payment_gateways"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AlterTable: orders
ALTER TABLE "orders"
    ADD COLUMN "is_free" BOOLEAN NOT NULL DEFAULT false;
