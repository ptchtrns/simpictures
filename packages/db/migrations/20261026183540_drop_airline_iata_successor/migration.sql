ALTER TABLE "airlines" DROP CONSTRAINT "airlines_successor_id_fkey";--> statement-breakpoint
ALTER TABLE "airlines" DROP COLUMN "iata";--> statement-breakpoint
ALTER TABLE "airlines" DROP COLUMN "successor_id";