ALTER TYPE "user_role" ADD VALUE 'good_uploader';--> statement-breakpoint
ALTER TYPE "user_role" ADD VALUE 'patreon_supporter';--> statement-breakpoint
ALTER TYPE "user_role" ADD VALUE 'patreon_super_supporter';--> statement-breakpoint
ALTER TYPE "user_role" ADD VALUE 'patreon_sponsor';--> statement-breakpoint
ALTER TABLE "user_roles" ADD COLUMN "badge_hidden" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "patreon_member_id" text;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "submissions_limit" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "submissions_limit" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_patreon_member_id_key" UNIQUE("patreon_member_id");