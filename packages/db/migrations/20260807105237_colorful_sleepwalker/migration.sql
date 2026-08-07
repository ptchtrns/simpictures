ALTER TABLE "sessions" ALTER COLUMN "uuid" SET DATA TYPE varchar(64) USING "uuid"::varchar(64);--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_email_key" UNIQUE("email");
