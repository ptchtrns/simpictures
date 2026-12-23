ALTER TYPE "report_target_type" ADD VALUE 'developer';--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "developer_id" bigint;--> statement-breakpoint
DROP INDEX "uq_reports_open_per_target";--> statement-breakpoint
CREATE UNIQUE INDEX "uq_reports_open_per_target" ON "reports" ("reporter_id","kind","target_type",coalesce("picture_id", "comment_id", "user_id", "addon_id", "airline_id", "developer_id")) WHERE "status" = 'open';--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_developer_id_fkey" FOREIGN KEY ("developer_id") REFERENCES "developers"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "reports" DROP CONSTRAINT "reports_target_matches_type", ADD CONSTRAINT "reports_target_matches_type" CHECK (("picture_id" IS NULL OR "target_type" = 'picture')
        AND ("comment_id" IS NULL OR "target_type" = 'comment')
        AND ("user_id" IS NULL OR "target_type" = 'user')
        AND ("addon_id" IS NULL OR "target_type" = 'addon')
        AND ("airline_id" IS NULL OR "target_type" = 'airline')
        AND ("developer_id" IS NULL OR "target_type" NOT IN ('picture', 'comment', 'user', 'addon', 'airline')));--> statement-breakpoint
ALTER TABLE "reports" DROP CONSTRAINT "reports_kind_allowed_for_target", ADD CONSTRAINT "reports_kind_allowed_for_target" CHECK (("kind" <> 'edit_request' OR "target_type" NOT IN ('comment', 'user'))
        AND ("target_type" = 'picture' OR "kind" IN ('guidelines_violation', 'edit_request')));