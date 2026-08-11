ALTER TABLE "pictures" ALTER COLUMN "status" SET DATA TYPE text;--> statement-breakpoint
UPDATE "pictures" SET "status" = 'queued' WHERE "status" = 'escalated';--> statement-breakpoint
DROP TYPE "picture_status";--> statement-breakpoint
CREATE TYPE "picture_status" AS ENUM('processing', 'draft', 'queued', 'accepted', 'rejected');--> statement-breakpoint
ALTER TABLE "pictures" ALTER COLUMN "status" SET DATA TYPE "picture_status" USING "status"::"picture_status";