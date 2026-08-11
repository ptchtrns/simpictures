# Changelog

## Unreleased

- Improved: Custom-fields queue now allows rejecting a picture outright, without first resolving the uploader-typed aircraft/airline — accept/escalate/skip still require resolving via Save
- Fixed: `screeningResponsible` now cleared on accept, matching reject/skip/escalate
- Fixed: "Custom: X" no longer stuck/displayed after accepting an uploader-typed aircraft or airline
- Fixed: Paste (Ctrl+V) now works on the upload form
- Fixed: Picture titles no longer clipped on mobile — now wrap instead of truncating
- Fixed: Screeners no longer get the same submission handed back right after skipping it, causing duplicate skip entries
- New: Screen form shows a notice when you've previously skipped the current submission
- Improved: Aircraft/airline id and custom-text are now separate fields end-to-end, instead of one field overloaded with a `"Custom: X"` sentinel
- Improved: Screener form shows uploader-suggested aircraft/airline/addon names in an info block instead of a stuck field error
- Improved: Screener addons UI simplified to a single creatable multi-select, matching the upload page
- Improved: Highlight/Decline buttons hidden from non-admins, matching existing backend restriction
- Improved: `WarningBlock` info variation is now blue-tinted instead of gray
- New: Rejection reasons — "Bad composition" and "Bad centering" split into separate options, and a new "Bad cropping" reason added
- New: "Traffic" subcategory added under Formation & Events (multiple aircraft in shot, not necessarily formation flying)
- Improved: Picture category descriptions in guidelines docs now sourced from `pictureCategories` (single source of truth), matching how Rejection Reasons already worked, instead of separately maintained prose
- New: Upload form now shows the category's description in an info block once a category is selected
- New: Screen page has stat tiles for "Awaiting second opinion" and "Available for you to screen", plus, for admins, "Custom fields queue"
- New: Admin-only queue for submissions with an uploader-typed (unresolved) aircraft/airline. Regular screeners no longer pull these; admins can only save the resolved field, not accept/reject/escalate/skip until it's resolved
- Improved: Moderation home page now shows the sidebar's links as tiles instead of blank filler text
- New: Escalated pictures now show prior screeners' rejection reasons in the screening history, not just their action/notes
- Improved: Screener info modal (screening history on picture cards) — action no longer capitalized, "by {screener}" instead of an em dash, and rejection reasons now shown too, matching the escalated-screening history view
- Removed: `login_attempts` table dropped — superseded by `security_events` since the auth-hardening pass; also removed from GDPR export
- Fixed: Hitting the daily upload limit (20/day, pictures+avatar+banner combined) now shows "Too many uploads today" with a support reference code and a 429, instead of a generic "Error preparing upload" 500
- Removed: `upload_log` table dropped — the daily upload quota now counts `security_events` rows instead, matching every other rate limit in the app
- Improved: Blog listing page now fetches posts server-side instead of client-side, removing the loading skeleton flash
- Improved: Blog post/listing lookups now cached (`'use cache'`, 1-day profile) instead of hitting the database on every page view
- Removed: 8 unused API endpoints and their dead backing code — `GET /api/v1/blog`, `GET /api/v1/blog/[slug]`, `GET /api/v1/data/aircraft/[id]`, `GET /api/v1/data/addon/[id]`, `GET /api/v1/data/airport/[id]`, `GET /api/v1/data/flightsim/[id]`, `GET /api/v1/member`, `GET /api/v1/me` — none had any caller left in the app, discord bot, or ingest lambdas
- Changed: Watermark opacity capped at 50% (was unbounded, defaulted to 80%) — pairs with the new "bad watermark" rejection reason guidance about watermarks being too prominent
- New: "Oversaturated" rejection reason added under Lighting
- Fixed: Screener edit form now actually shows the selected airline's callsign/ICAO/IATA — was reading the API response body directly instead of unwrapping its `data` field, so the info block rendered with every value blank
