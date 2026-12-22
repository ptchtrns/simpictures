ALTER TYPE "auth_challenge_kind" ADD VALUE 'identity_check';--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "verified_at" timestamp with time zone;