ALTER TABLE "pictures" ADD COLUMN "queued_at" timestamp with time zone;--> statement-breakpoint
UPDATE "pictures" SET "queued_at" = "created_at" WHERE "status" IN ('queued', 'accepted', 'rejected');
