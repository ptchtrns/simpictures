ALTER TABLE "picture_screenings" ALTER COLUMN "reasons" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "picture_screenings" ALTER COLUMN "reasons" DROP NOT NULL;