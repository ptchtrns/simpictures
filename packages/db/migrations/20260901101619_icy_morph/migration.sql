ALTER TABLE "users" ADD COLUMN "accepted_photos_count" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "rejected_photos_count" smallint DEFAULT 0 NOT NULL;