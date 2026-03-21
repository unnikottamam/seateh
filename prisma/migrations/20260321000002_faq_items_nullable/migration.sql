-- AlterTable: remove default from faq_items, keep nullable
ALTER TABLE "events" ALTER COLUMN "faq_items" DROP DEFAULT;
