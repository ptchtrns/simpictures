ALTER TABLE "pictures" DROP CONSTRAINT "pictures_categorization_responsible_fkey";--> statement-breakpoint
ALTER TABLE "pictures" DROP COLUMN "location_prefix";--> statement-breakpoint
ALTER TABLE "pictures" DROP COLUMN "categorization_responsible";--> statement-breakpoint
ALTER TABLE "pictures" DROP COLUMN "allow_appeals";