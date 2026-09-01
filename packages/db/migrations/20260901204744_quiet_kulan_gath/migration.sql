ALTER TABLE "user_connections" ADD COLUMN "provider_member_id" text;--> statement-breakpoint
UPDATE "user_connections" uc SET "provider_member_id" = u."patreon_member_id" FROM "users" u WHERE uc."user_id" = u."id" AND uc."provider" = 'patreon' AND u."patreon_member_id" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "users_patreon_member_id_key";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "patreon_member_id";--> statement-breakpoint
ALTER TABLE "user_connections" ADD CONSTRAINT "uq_provider_member" UNIQUE("provider_member_id","provider");
