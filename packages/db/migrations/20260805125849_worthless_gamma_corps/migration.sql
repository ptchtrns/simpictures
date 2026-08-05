ALTER TABLE "sessions" ADD CONSTRAINT "sessions_uuid_key" UNIQUE("uuid");--> statement-breakpoint
CREATE INDEX "security_events_ip_created_at_idx" ON "security_events" ("ip","created_at");--> statement-breakpoint
CREATE INDEX "security_events_identifier_hash_created_at_idx" ON "security_events" ("identifier_hash","created_at");--> statement-breakpoint
CREATE INDEX "security_events_user_id_created_at_idx" ON "security_events" ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "sessions_last_active_idx" ON "sessions" ("last_active");