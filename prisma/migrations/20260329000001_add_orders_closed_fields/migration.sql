-- AlterTable
ALTER TABLE "events" ADD COLUMN "orders_closed" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "events" ADD COLUMN "orders_close_at" TIMESTAMP(3);
