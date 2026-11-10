-- The retired mission category and subcategories hold no pictures, so their values are dropped.
ALTER TABLE "pictures" ALTER COLUMN "category" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "picture_category";--> statement-breakpoint
CREATE TYPE "picture_category" AS ENUM('formation_events', 'aircraft_detail', 'aircraft', 'airport', 'environment_scenery_atmosphere');--> statement-breakpoint
ALTER TABLE "pictures" ALTER COLUMN "category" SET DATA TYPE "picture_category" USING "category"::"picture_category";--> statement-breakpoint
ALTER TABLE "pictures" ALTER COLUMN "subcategory" SET DATA TYPE text;--> statement-breakpoint
-- Dropped aircraft detail subcategories merge into the renamed catch-all, Ground Operations becomes Ground Handling.
UPDATE "pictures" SET "subcategory" = 'other_detail' WHERE "subcategory" IN ('other_exterior', 'cargo_hold', 'engine', 'landing_gear', 'winglet', 'nose', 'wing_control_surfaces', 'weapon_bay');--> statement-breakpoint
UPDATE "pictures" SET "subcategory" = 'ground_handling' WHERE "subcategory" = 'ground_operations';--> statement-breakpoint
DROP TYPE "picture_subcategory";--> statement-breakpoint
CREATE TYPE "picture_subcategory" AS ENUM('group_flight', 'formation_flying', 'airshow', 'aerial_refueling', 'multiplayer_event', 'traffic', 'cockpit', 'passenger_cabin', 'wing_view', 'livery_detail', 'other_detail', 'ramp', 'pushback', 'taxi', 'takeOff', 'landing', 'goAround', 'approach', 'climb', 'descend', 'cruise', 'aerobatics', 'airport_overview', 'spotting_location', 'terminal', 'control_tower', 'runway', 'ground_handling', 'military_operations', 'emergency_services', 'landscape', 'cityscape', 'weather', 'sunset_sunrise', 'moonshot', 'other_environment');--> statement-breakpoint
ALTER TABLE "pictures" ALTER COLUMN "subcategory" SET DATA TYPE "picture_subcategory" USING "subcategory"::"picture_subcategory";