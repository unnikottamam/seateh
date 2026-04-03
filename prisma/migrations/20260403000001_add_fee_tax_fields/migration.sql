-- AddColumn: fee_paid_by, tax_paid_by, tax_province_code on events
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "fee_paid_by" TEXT NOT NULL DEFAULT 'ATTENDEE';
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "tax_paid_by" TEXT NOT NULL DEFAULT 'ATTENDEE';
ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "tax_province_code" TEXT;

-- AddColumn: subtotal, platform_fee, tax_amount on orders
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "subtotal" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "platform_fee" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "tax_amount" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- CreateTable: tax_rates
CREATE TABLE IF NOT EXISTS "tax_rates" (
    "id"            TEXT NOT NULL,
    "province_code" TEXT NOT NULL,
    "province_name" TEXT NOT NULL,
    "gst_rate"      DOUBLE PRECISION NOT NULL DEFAULT 0,
    "pst_rate"      DOUBLE PRECISION NOT NULL DEFAULT 0,
    "hst_rate"      DOUBLE PRECISION NOT NULL DEFAULT 0,
    "qst_rate"      DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_rate"    DOUBLE PRECISION NOT NULL,
    "notes"         TEXT,
    "updated_at"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by"    TEXT,

    CONSTRAINT "tax_rates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "tax_rates_province_code_key" ON "tax_rates"("province_code");
