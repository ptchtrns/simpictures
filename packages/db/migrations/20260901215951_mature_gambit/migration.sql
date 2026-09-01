ALTER TABLE "picture_screenings" ADD COLUMN "reasons_ignored" boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE "picture_screenings" SET "reasons_ignored" = true
WHERE "action" = 'reject' AND "final" = false
AND "picture_id" IN (SELECT "id" FROM "pictures" WHERE "ignore_reject_reasons" = true);--> statement-breakpoint
ALTER TABLE "pictures" DROP COLUMN "ignore_reject_reasons";
