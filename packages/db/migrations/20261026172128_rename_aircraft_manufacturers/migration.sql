-- Replaces the hand-entered aircraft_manufacturers with the FAA manufacturers.
-- The FAA tables are renamed rather than recreated so imported rows and ids
-- are kept. Old manufacturer rows are discarded and sim aircraft lose their
-- manufacturer reference.
UPDATE "aircraft" SET "aircraft_manufacturer_id" = NULL;--> statement-breakpoint
DROP TABLE "aircraft_manufacturers";--> statement-breakpoint
ALTER TABLE "aircraft_type_manufacturers" RENAME TO "aircraft_manufacturers";--> statement-breakpoint
ALTER SEQUENCE "aircraft_type_manufacturers_id_seq" RENAME TO "aircraft_manufacturer_id_seq";--> statement-breakpoint
ALTER TABLE "aircraft_manufacturers" RENAME CONSTRAINT "aircraft_type_manufacturers_pkey" TO "aircraft_manufacturers_pkey";--> statement-breakpoint
ALTER TABLE "aircraft_manufacturers" RENAME CONSTRAINT "uq_aircraft_type_manufacturer_name" TO "uq_aircraft_manufacturer_name";--> statement-breakpoint
ALTER TABLE "aircraft_type_manufacturer_names" RENAME TO "aircraft_manufacturer_names";--> statement-breakpoint
ALTER SEQUENCE "aircraft_type_manufacturer_names_id_seq" RENAME TO "aircraft_manufacturer_names_id_seq";--> statement-breakpoint
ALTER TABLE "aircraft_manufacturer_names" RENAME COLUMN "aircraft_type_manufacturer_id" TO "aircraft_manufacturer_id";--> statement-breakpoint
ALTER TABLE "aircraft_manufacturer_names" RENAME CONSTRAINT "aircraft_type_manufacturer_names_pkey" TO "aircraft_manufacturer_names_pkey";--> statement-breakpoint
ALTER TABLE "aircraft_manufacturer_names" RENAME CONSTRAINT "aircraft_type_manufacturer_names_manufacturer_id_fkey" TO "aircraft_manufacturer_names_aircraft_manufacturer_id_fkey";--> statement-breakpoint
ALTER TABLE "aircraft_manufacturer_names" RENAME CONSTRAINT "uq_aircraft_type_manufacturer_full_name" TO "uq_aircraft_manufacturer_full_name";--> statement-breakpoint
ALTER TABLE "aircraft_type_models" RENAME COLUMN "aircraft_type_manufacturer_id" TO "aircraft_manufacturer_id";--> statement-breakpoint
ALTER TABLE "aircraft_type_models" RENAME CONSTRAINT "aircraft_type_models_aircraft_type_manufacturer_id_fkey" TO "aircraft_type_models_aircraft_manufacturer_id_fkey";--> statement-breakpoint
ALTER INDEX "aircraft_type_models_aircraft_type_manufacturer_id_idx" RENAME TO "aircraft_type_models_aircraft_manufacturer_id_idx";--> statement-breakpoint
-- Postgres 18 names NOT NULL constraints and renamed tables keep the old
-- names. Renamed to the defaults a fresh table gets, no-op on older versions.
DO $$
DECLARE c record;
BEGIN
  FOR c IN
    SELECT con.conrelid::regclass AS tbl, con.conname,
      rel.relname || '_' || att.attname || '_not_null' AS target
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_attribute att
      ON att.attrelid = con.conrelid AND att.attnum = con.conkey[1]
    WHERE con.contype = 'n'
      AND rel.relname IN ('aircraft_manufacturers', 'aircraft_manufacturer_names', 'aircraft_type_models')
      AND con.conname <> rel.relname || '_' || att.attname || '_not_null'
  LOOP
    EXECUTE format('ALTER TABLE %s RENAME CONSTRAINT %I TO %I', c.tbl, c.conname, c.target);
  END LOOP;
END $$;
