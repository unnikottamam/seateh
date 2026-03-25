-- Migration: add ticket_categories to locations
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "ticket_categories" JSONB NOT NULL DEFAULT '[]'::jsonb;
