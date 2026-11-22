# TE Visuals photo sync

Focused on Tom reads a paginated feed at `https://www.tevisuals.com/api/sync/focused-on-tom/portfolio`. TE Visuals publishes only Tom’s public portfolio photos and keeps ownership, section order, camera settings, Lightroom ratings, and licensing links authoritative.

Set `FOT_PORTFOLIO_READ_KEY` for the Focused on Tom server to the same read-only value as `FOT_MANIFEST_READ_KEY` on TE Visuals. The private TE Visuals `FOT_SYNC_API_KEY` belongs only on TE Visuals. Focused on Tom temporarily accepts the former local variable name and logs a deprecation warning once. Deploy TE Visuals first, then Focused on Tom.

The browser polls the public catalog every 60 seconds while visible. It skips unchanged versions and defers later refreshes while a gallery is open. Without a configured read key, the public catalog serves the bundled snapshot without contacting a production site. Live authentication failures return an unavailable response and the browser retains the last catalog it loaded.

The portfolio uses approved published previews. The separate image-preview endpoint only accepts known catalog IDs and preset sizes, never arbitrary URLs or original-file keys. Buying a license and downloading originals happen on TE Visuals.

Run `npm test` to check pagination, author attribution, publication changes, rating metadata, access failures, offline fallback, and image-preview behavior.
