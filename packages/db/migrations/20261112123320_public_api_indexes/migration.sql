CREATE INDEX "airports_gps_code_idx" ON "airports" ("gps_code");--> statement-breakpoint
CREATE INDEX "pictures_aircraft_registration_normalized_idx" ON "pictures" (regexp_replace(upper("aircraft_registration"), '[^A-Z0-9]', '', 'g'));--> statement-breakpoint
CREATE INDEX "pictures_location_airport_id_idx" ON "pictures" ("location_airport_id");