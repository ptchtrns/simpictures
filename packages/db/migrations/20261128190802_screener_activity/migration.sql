ALTER TABLE "picture_screenings" ADD COLUMN "claimed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "pictures" ADD COLUMN "claimed_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "picture_screenings_picture_id_idx" ON "picture_screenings" ("picture_id");--> statement-breakpoint
CREATE INDEX "picture_screenings_created_at_idx" ON "picture_screenings" ("created_at");