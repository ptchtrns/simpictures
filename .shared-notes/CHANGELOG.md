# Changelog

## Unreleased

### Fixed
- `screeningResponsible` now cleared to `null` on accept, matching reject/skip/escalate. Previously accept was the only decision path that left a stale claim lock on an already-terminal picture.
- "Custom: X" no longer leaks through as a stuck/displayed value after a screener accepts a submission with an uploader-typed aircraft or airline.

### Changed
- **Aircraft/airline: id and custom-text are now separate fields everywhere** — form state, wire payload, service inputs, and DB writes (`aircraft`/`aircraftCustom`, `airline`/`airlineCustom`). Previously one field carried either a numeric id or a `"Custom: X"` string, disambiguated at runtime — the exact pattern that caused the leak above. The two are now schema-enforced as mutually exclusive, and a screener decision always nulls the `*String` DB column so it can never coexist with a real id.
- Screener form: uploader-suggested custom aircraft/airline/addon names are shown in a dedicated info block (bold name), not as a stuck field error. The old approach (`setError` with a manual message) could leave the form silently unsubmittable with no visible feedback.
- Screener addons UI simplified to match the upload page: one creatable multi-select instead of a per-item field list with individual add/remove controls. Screeners can now also type a brand-new addon name directly (previously id-only).
- Addon payloads now send real JSON types (`number` for a picked id, `string` for custom text) instead of stringifying everything and having the server guess via `Number()`. Fixes a latent bug where a custom addon named something numeric-looking (e.g. `"737"`) would've been misread as an addon id.

### Known gaps
- 15 `aircraft_string` + 3 `airline_string` rows in the DB still carry the old baked-in `"Custom: "` prefix from before this change. Not cleaned up as part of this pass (explicit call — handle separately). Until fixed, those specific pictures will show a doubled `"Custom: Custom: X"` in the screener's suggestion block.
