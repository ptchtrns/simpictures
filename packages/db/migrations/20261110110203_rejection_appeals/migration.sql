ALTER TYPE "report_kind" ADD VALUE 'rejection_appeal';--> statement-breakpoint
ALTER TABLE "reports" DROP CONSTRAINT "reports_kind_allowed_for_target", ADD CONSTRAINT "reports_kind_allowed_for_target" CHECK (("kind" <> 'edit_request' OR "target_type" IN ('picture', 'addon', 'airline'))
        AND ("target_type" = 'picture' OR "kind" IN ('guidelines_violation', 'edit_request')));