DELETE FROM "user_roles" WHERE "role" = 'good_uploader';--> statement-breakpoint
ALTER TABLE "user_roles" ALTER COLUMN "role" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "user_role";--> statement-breakpoint
CREATE TYPE "user_role" AS ENUM('email_verified', 'screener', 'admin', 'banned', 'patreon_supporter', 'patreon_super_supporter', 'patreon_sponsor');--> statement-breakpoint
ALTER TABLE "user_roles" ALTER COLUMN "role" SET DATA TYPE "user_role" USING "role"::"user_role";