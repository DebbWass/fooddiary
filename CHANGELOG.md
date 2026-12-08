# Changelog

## [0.4.0] — 2026-12-08 (merged to `main` and pushed; to upload to Cloudflare; awaiting UAT)

### Added

- Meal-type colours (FR-012, CR-005): every meal type has a colour from a calm palette of 8, readable
  in light and dark mode. Entry cards show a coloured stripe and meal tag (day, calendar, search); the
  meal chips show a coloured dot; the PDF shows the meal name as a coloured label
- Settings → Meal types: tap the circle next to a type to choose its colour. Defaults: breakfast
  honey, lunch sage, dinner lavender, snack terracotta; a new type gets the next unused colour
- Colours are kept in the backup (format unchanged; older backups restore with the default colours)
- 8 automated tests (107 in total)

## [0.3.1] — 2026-12-08 (merged to `main` and pushed; to upload to Cloudflare; iPhone retest pending)

### Fixed

- BUG-011 (CR-004): "Create PDF" did nothing in the home-screen app on iPhone, because iOS ignores
  the print dialog there. The app now creates the PDF file itself (pages drawn with the browser's own
  text engine, no new dependency) and opens the share sheet on a phone, or downloads the file on a
  computer. The button shows "Preparing the file…" while the file is being created
- 11 automated tests (99 in total)

### Removed

- The print-only document and print CSS (replaced by the PDF file)

## [0.3.0] — 2026-12-08 (merged to `main`; to upload to Cloudflare; awaiting UAT)

### Added

- Physical activity (FR-010, CR-003): free-text description, time, optional duration and distance;
  on the day screen, in search, text/PDF export and backup
- Weight (FR-011, CR-003): one neutral record per day with an optional note, and a weight screen
  with a line graph (month / 3 months / year / all) and the records list
- Settings → "More tracking": both trackers off by default; switching off hides, never deletes
- Database version 2 (two new stores; existing entries kept) and backup format version 2
  (version 1 files still restore)
- 32 automated tests (88 in total)

### Fixed

- BUG-009: flaky PDF test; a tap before the PDF document was ready could do nothing if the
  document was re-prepared meanwhile
- BUG-010: weight graph dates clipped / reversed in Hebrew (found during development)

## [0.2.1] — 2026-12-07 (built for Cloudflare upload; iPhone retest pending)

### Fixed

- BUG-008: "Create PDF" did nothing on iPhone. The PDF document is now prepared in advance,
  so the print dialog opens directly from the tap, as iOS Safari requires
- 1 automated test (56 in total)

## [0.2.0] — 2026-12-06 (built for Cloudflare upload; PDF export awaiting UAT)

### Added

- Export the diary to PDF (FR-009, CR-002): all entries or a from–to date range, via the
  device print dialog ("Save as PDF"); grouped by day, with details, notes and photos
- 8 automated tests (55 in total)

## [0.1.0] — 2026-12-06 (deployed to Cloudflare; awaiting UAT)

### Added

- Quick add with optional meal type, hunger/fullness, note and photo (FR-001, FR-002)
- Editable meal types with time-of-day suggestion (FR-003)
- Day view and month calendar screen (FR-004, CR-001)
- Edit and delete with confirmation (FR-005)
- Text search (FR-006)
- Backup, restore (merge) and text export (FR-007)
- Hebrew/English with RTL/LTR and localized dates (FR-008)
- Offline service worker, web app manifest and icons; automatic dark mode
- 47 automated tests
- Cloudflare Pages `_headers` (security headers, cache rules) and deployment guide

### Fixed during QA

- BUG-001 … BUG-005 (see `docs/06_QA/TEST_PLAN_AND_RESULTS.md`)
- BUG-006: offline start could fail on hosts that redirect `/index.html` to `/`
