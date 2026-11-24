-- Operators and the brands they fly for are no longer recorded.
DELETE FROM "airline_relations" WHERE "kind" = 'operates_for';--> statement-breakpoint
ALTER TABLE "airline_relations" ALTER COLUMN "kind" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "airline_relation_kind";--> statement-breakpoint
CREATE TYPE "airline_relation_kind" AS ENUM('succeeded_by', 'merged_into', 'renamed_to', 'brand_to', 'assets_to');--> statement-breakpoint
ALTER TABLE "airline_relations" ALTER COLUMN "kind" SET DATA TYPE "airline_relation_kind" USING "kind"::"airline_relation_kind";