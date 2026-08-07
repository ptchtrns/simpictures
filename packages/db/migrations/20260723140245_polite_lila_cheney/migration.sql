CREATE TYPE "highlight_status" AS ENUM('highlighted', 'submitted', 'declined');--> statement-breakpoint
ALTER TABLE "pictures" ADD COLUMN "highlight_status" "highlight_status";--> statement-breakpoint
UPDATE "pictures" SET "highlight_status" = 'highlighted'
FROM "highlighted_pictures"
WHERE "highlighted_pictures"."picture_id" = "pictures"."id";