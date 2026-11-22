CREATE INDEX "pictures_feed_idx" ON "pictures" (COALESCE("accepted_at", "created_at"),"id") WHERE "status" = 'accepted';--> statement-breakpoint
CREATE INDEX "pictures_user_feed_idx" ON "pictures" ("user_id",COALESCE("accepted_at", "created_at"),"id");--> statement-breakpoint
CREATE INDEX "pictures_airline_feed_idx" ON "pictures" ("airline_id",COALESCE("accepted_at", "created_at"),"id") WHERE "status" = 'accepted';--> statement-breakpoint
CREATE INDEX "pictures_flightsim_feed_idx" ON "pictures" ("flightsim_id",COALESCE("accepted_at", "created_at"),"id") WHERE "status" = 'accepted';