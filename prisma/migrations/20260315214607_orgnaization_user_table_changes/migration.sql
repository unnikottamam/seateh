-- AlterTable
ALTER TABLE "events" ALTER COLUMN "organization_id" SET DEFAULT '51b316f1-8392-4b09-ba95-87800330b1af';

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
