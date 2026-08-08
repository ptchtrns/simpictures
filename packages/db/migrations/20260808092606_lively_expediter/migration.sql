CREATE TYPE "picture_status" AS ENUM('processing', 'draft', 'queued', 'escalated', 'accepted', 'rejected');--> statement-breakpoint
ALTER TABLE "pictures" DROP COLUMN "is_published";--> statement-breakpoint
ALTER TABLE "pictures" ALTER COLUMN "status" SET DATA TYPE "picture_status" USING "status"::"picture_status";