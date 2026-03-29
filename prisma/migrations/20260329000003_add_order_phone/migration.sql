-- Add phone column to orders table with a default value of '8888888888'
ALTER TABLE "orders" ADD COLUMN "phone" TEXT NOT NULL DEFAULT '8888888888';
