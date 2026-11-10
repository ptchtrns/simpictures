-- Virtual airlines have no type left to map to, they become untyped.
UPDATE "airlines" SET "type" = NULL WHERE "type" = 'virtual';--> statement-breakpoint
ALTER TABLE "airlines" ALTER COLUMN "type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "airline_type";--> statement-breakpoint
CREATE TYPE "airline_type" AS ENUM('scheduled', 'charter', 'cargo', 'regional', 'business', 'military', 'government', 'medical_rescue');--> statement-breakpoint
ALTER TABLE "airlines" ALTER COLUMN "type" SET DATA TYPE "airline_type" USING "type"::"airline_type";