CREATE TYPE "user_image_status" AS ENUM('ready', 'processing', 'failed', 'rejected');--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "pfp_status" "user_image_status" DEFAULT 'ready'::"user_image_status" NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "banner_status" "user_image_status" DEFAULT 'ready'::"user_image_status" NOT NULL;