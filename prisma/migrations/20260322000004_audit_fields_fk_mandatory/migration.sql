-- Make created_by mandatory and add FK constraints for audit fields
-- Applies to: events, locations, faq_templates, payment_gateways
-- updated_by stays nullable but gets FK (ON DELETE SET NULL)
-- created_by is NOT NULL with FK (ON DELETE RESTRICT)

-- ─────────────────────────────────────────────
-- 1. Backfill any NULL created_by values using
--    the first SUPER_ADMIN, then first ADMIN,
--    then any user — so the NOT NULL can be set.
-- ─────────────────────────────────────────────
DO $$
DECLARE
  fallback_id TEXT;
BEGIN
  SELECT id INTO fallback_id
  FROM users
  WHERE role IN ('SUPER_ADMIN', 'ADMIN')
  ORDER BY
    CASE role WHEN 'SUPER_ADMIN' THEN 0 ELSE 1 END,
    created_at
  LIMIT 1;

  IF fallback_id IS NULL THEN
    SELECT id INTO fallback_id FROM users ORDER BY created_at LIMIT 1;
  END IF;

  IF fallback_id IS NOT NULL THEN
    UPDATE events         SET created_by = fallback_id WHERE created_by IS NULL;
    UPDATE locations      SET created_by = fallback_id WHERE created_by IS NULL;
    UPDATE faq_templates  SET created_by = fallback_id WHERE created_by IS NULL;
    UPDATE payment_gateways SET created_by = fallback_id WHERE created_by IS NULL;
  END IF;
END $$;

-- ─────────────────────────────────────────────
-- 2. Set NOT NULL on created_by
-- ─────────────────────────────────────────────
ALTER TABLE "events"           ALTER COLUMN "created_by" SET NOT NULL;
ALTER TABLE "locations"        ALTER COLUMN "created_by" SET NOT NULL;
ALTER TABLE "faq_templates"    ALTER COLUMN "created_by" SET NOT NULL;
ALTER TABLE "payment_gateways" ALTER COLUMN "created_by" SET NOT NULL;

-- ─────────────────────────────────────────────
-- 3. Add FK constraints for created_by (RESTRICT)
-- ─────────────────────────────────────────────
ALTER TABLE "events"
  ADD CONSTRAINT "events_created_by_fkey"
  FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "locations"
  ADD CONSTRAINT "locations_created_by_fkey"
  FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "faq_templates"
  ADD CONSTRAINT "faq_templates_created_by_fkey"
  FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "payment_gateways"
  ADD CONSTRAINT "payment_gateways_created_by_fkey"
  FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ─────────────────────────────────────────────
-- 4. Add FK constraints for updated_by (SET NULL)
-- ─────────────────────────────────────────────
ALTER TABLE "events"
  ADD CONSTRAINT "events_updated_by_fkey"
  FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "locations"
  ADD CONSTRAINT "locations_updated_by_fkey"
  FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "faq_templates"
  ADD CONSTRAINT "faq_templates_updated_by_fkey"
  FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "payment_gateways"
  ADD CONSTRAINT "payment_gateways_updated_by_fkey"
  FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
