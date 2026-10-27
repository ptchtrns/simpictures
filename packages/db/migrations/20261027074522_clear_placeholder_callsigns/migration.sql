-- Placeholders from the old single-column callsign were copied as callsigns
UPDATE "airline_designators" SET "callsign" = NULL
WHERE UPPER(TRIM("callsign")) IN ('', '-', 'N/A', 'NA', 'NONE');
