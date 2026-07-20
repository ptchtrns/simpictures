ALTER TABLE "pictures" RENAME COLUMN "moderation_status" TO "screening_status";--> statement-breakpoint
ALTER TABLE "pictures" RENAME COLUMN "moderation_message" TO "screening_message";--> statement-breakpoint
ALTER TABLE "pictures" RENAME COLUMN "moderation_responsible" TO "screening_responsible";--> statement-breakpoint
ALTER TABLE "pictures" RENAME CONSTRAINT "pictures_moderation_responsible_fkey" TO "pictures_screening_responsible_fkey";