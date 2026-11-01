-- Aircraft added by the old app after add_addon_catalog ran, copied like
-- there. Only addons created here get links, so later edits stay as they are.
WITH copied AS (
  INSERT INTO "addons" ("created_at", "name", "added_by", "types", "legacy_aircraft_id")
  SELECT a."created_at", a."name", a."added_by", ARRAY['aircraft']::"addon_type"[], a."id"
  FROM "aircraft" a
  WHERE NOT EXISTS (SELECT 1 FROM "addons" x WHERE x."legacy_aircraft_id" = a."id")
  RETURNING "id", "legacy_aircraft_id"
), main_developers AS (
  INSERT INTO "addon_developers" ("addon_id", "developer_id", "role")
  SELECT c."id", a."developer_id", 'main'
  FROM copied c JOIN "aircraft" a ON a."id" = c."legacy_aircraft_id"
), sims AS (
  INSERT INTO "addons_flightsims_relations" ("addon_id", "flightsim_id", "compatibility")
  SELECT DISTINCT c."id", r."flightsim_id", 'native'::"addon_compatibility"
  FROM copied c JOIN "aircraft_flightsims_relations" r ON r."aircraft_id" = c."legacy_aircraft_id"
)
INSERT INTO "addon_aircraft_types" ("addon_id", "aircraft_type_id")
SELECT c."id", t."id"
FROM copied c
JOIN "aircraft" a ON a."id" = c."legacy_aircraft_id"
JOIN "aircraft_types" t ON t."designator" = upper(trim(a."code"))
ON CONFLICT DO NOTHING;--> statement-breakpoint
-- Pictures saved by the old app after add_addon_catalog ran
UPDATE "pictures" p SET "aircraft_addon_id" = x."id"
FROM "addons" x
WHERE x."legacy_aircraft_id" = p."aircraft_id"
  AND p."aircraft_addon_id" IS NULL;--> statement-breakpoint
ALTER TABLE "aircraft_flightsims_relations" DROP CONSTRAINT "aircraft_flightsims_relations_aircraft_id_fkey";--> statement-breakpoint
ALTER TABLE "pictures" DROP CONSTRAINT "pictures_aircraft_id_fkey";--> statement-breakpoint
DROP TABLE "aircraft_flightsims_relations";--> statement-breakpoint
DROP TABLE "aircraft";--> statement-breakpoint
ALTER TABLE "pictures" DROP COLUMN "aircraft_id";
