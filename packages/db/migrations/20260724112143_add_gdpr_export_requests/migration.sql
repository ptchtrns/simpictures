CREATE TABLE "gdpr_export_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" bigint NOT NULL,
	"triggered_by" bigint NOT NULL,
	"completed_at" timestamp with time zone,
	"opened_at" timestamp with time zone,
	"downloaded_at" timestamp with time zone,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "gdpr_export_requests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "gdpr_export_requests" ADD CONSTRAINT "gdpr_export_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE RESTRICT;--> statement-breakpoint
ALTER TABLE "gdpr_export_requests" ADD CONSTRAINT "gdpr_export_requests_triggered_by_fkey" FOREIGN KEY ("triggered_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;