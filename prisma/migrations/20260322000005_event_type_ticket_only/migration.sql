-- AddColumn event_type to events (defaults to SEAT_SELECTION for all existing events)
ALTER TABLE "events" ADD COLUMN "event_type" TEXT NOT NULL DEFAULT 'SEAT_SELECTION';

-- AddColumn ticket_types JSON to events (for TICKET_ONLY events)
ALTER TABLE "events" ADD COLUMN "ticket_types" JSONB;

-- AddColumn ticket_selections JSON to orders (for TICKET_ONLY orders)
ALTER TABLE "orders" ADD COLUMN "ticket_selections" JSONB;

-- AddColumn ticket_selections JSON to reservation_otps (for free TICKET_ONLY OTP flow)
ALTER TABLE "reservation_otps" ADD COLUMN "ticket_selections" JSONB;

-- Make lock_token nullable in reservation_otps (TICKET_ONLY free events have no seat lock)
ALTER TABLE "reservation_otps" ALTER COLUMN "lock_token" DROP NOT NULL;
