ALTER TABLE "pictures" ALTER COLUMN "category" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "picture_category";--> statement-breakpoint
CREATE TYPE "picture_category" AS ENUM('formation_events', 'cockpit_systems_avionics', 'interior_wing_view', 'aircraft_detail', 'aircraft', 'ground_operations', 'airport', 'environment_scenery_atmosphere');--> statement-breakpoint
ALTER TABLE "pictures" ALTER COLUMN "category" SET DATA TYPE "picture_category" USING "category"::"picture_category";