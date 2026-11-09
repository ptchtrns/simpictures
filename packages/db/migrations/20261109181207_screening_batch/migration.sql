ALTER TYPE "airline_type" ADD VALUE 'medical_rescue';--> statement-breakpoint
ALTER TYPE "addon_compatibility" ADD VALUE 'older_versions';--> statement-breakpoint
ALTER TABLE "pictures" ADD COLUMN "accepted_at" timestamp with time zone;--> statement-breakpoint
-- Accepted before the column existed: the final accept screening, or for
-- pictures older than screenings the closest earlier timestamp.
UPDATE "pictures" p SET "accepted_at" = COALESCE(
  (
    SELECT max(s."created_at") FROM "picture_screenings" s
    WHERE s."picture_id" = p."id" AND s."action" = 'accept' AND s."final"
  ),
  p."queued_at",
  p."created_at"
)
WHERE p."status" = 'accepted';
