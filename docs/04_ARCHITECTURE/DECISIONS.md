# Architecture Decision Records

| ID      | Date       | Decision                                                                 | Status                                                        |
| ------- | ---------- | ------------------------------------------------------------------------ | ------------------------------------------------------------- |
| ADR-001 | 2026-12-06 | Build as an installable PWA (web), not a native app                      | Approved                                                      |
| ADR-002 | 2026-12-06 | Local-only storage in IndexedDB; no backend, no account                  | Approved                                                      |
| ADR-003 | 2026-12-06 | Preact + TypeScript + Vite                                               | Approved                                                      |
| ADR-004 | 2026-12-06 | Own minimal IndexedDB wrapper instead of a library                       | Proposed by dev, within approved "minimal dependencies" scope |
| ADR-005 | 2026-12-06 | Hand-written service worker instead of a PWA plugin                      | Proposed by dev, within approved "minimal dependencies" scope |
| ADR-006 | 2026-12-06 | Photos stored as resized JPEG Blobs inside the entry record              | Proposed by dev, implements approved FR-002                   |
| ADR-007 | 2026-12-06 | Restore merges (upsert by id) and never deletes existing data            | Proposed by dev, implements approved FR-007 / NFR-010         |
| ADR-008 | 2026-12-06 | Lean documentation set (~14 files) instead of the full 45-file structure | Approved                                                      |
| ADR-009 | 2026-12-06 | Prettier + strict `tsc` as static checks; no ESLint                      | Proposed by dev, within approved "minimal dependencies" scope |

## ADR-001 — PWA

**Context:** single user, wants phone use, offline, simplicity. **Alternatives:** native Android;
native Android + iOS (React Native/Flutter); desktop only. **Decision:** PWA — one codebase,
no app store, works on all devices. **Consequences:** reliable scheduled notifications are not
possible on iOS (reminders deferred anyway); the app must be served over HTTPS to be installed
on a phone (hosting decision pending, see `docs/01_PROJECT/BACKLOG.md`).

## ADR-002 — Local-only storage

**Context:** privacy by design, one device. **Alternatives:** cloud sync with account.
**Decision:** IndexedDB only. **Consequences:** no sync; data can be lost if browser data is
cleared → mitigated by backup/restore and `navigator.storage.persist()`.

## ADR-003 — Preact + TypeScript + Vite

**Alternatives:** React (heavier, ~45 KB), vanilla JS (harder to test/maintain).
**Decision:** Preact for size and speed with React-compatible knowledge transfer.

## ADR-004 — Own IndexedDB wrapper

The app needs ~6 operations. A 60-line wrapper avoids a dependency and is fully tested with
`fake-indexeddb`.

## ADR-005 — Hand-written service worker

Strategy: cache-first for static assets, network-first for navigations with cache fallback;
caches files as they are fetched, and pre-caches the shell on install. Old caches are deleted on
activate. Bump `CACHE_VERSION` in `public/sw.js` on each release.

## ADR-006 — Photo storage

Photos are resized client-side (longest side 1280 px, JPEG quality 0.8, typically 100–300 KB)
and stored as Blobs in the entry. Keeps the model simple; backup embeds them as data URLs.

## ADR-007 — Merge-only restore

Restoring a backup never deletes data. Entries with the same id are replaced by the backup
version; others are added. Protects against accidental data loss.

## ADR-008 — Lean documentation

Only documents that carry real content are created; several suggested files are merged
(e.g. requirements + user stories + acceptance criteria + MVP scope → `REQUIREMENTS.md`).

## ADR-009 — Static checks

TypeScript strict mode (with `noUncheckedIndexedAccess`) catches most issues ESLint would.
Prettier keeps formatting consistent. ESLint can be added later if the codebase grows.

## ADR-010 — PDF export through the print dialog (CR-002, approved D22) — superseded by ADR-012

- **Context:** The PO asked to export the diary to PDF. Generating a PDF in JavaScript needs a library
  plus an embedded Hebrew font and bidi handling (hundreds of KB, new runtime dependency).
- **Decision:** Render a print-only document (`components/PrintDiary.tsx`) and call `window.print()`;
  the user chooses "Save as PDF". The document title is set to an ASCII file name while printing.
- **Consequences:** No dependency, correct Hebrew/RTL and mixed text, works offline, on Android, iOS and
  desktop. One extra step for the user (choose "Save as PDF"). Layout depends slightly on the browser.

## ADR-011 — Activity and weight stores, own SVG graph (CR-003, approved D28)

- **Context:** The PO asked for weight tracking with a graph and a physical-activity log.
- **Decision:** Two new IndexedDB stores (database version 2). Weights are keyed by local date, which
  enforces one weight per day. The graph is a small hand-written SVG line chart
  (`utils/weightChart.ts` computes the geometry, `components/WeightView.tsx` draws it). The graph is
  drawn left to right in both languages; its date labels keep the language's text direction.
- **Consequences:** No chart library and no new dependency (the runtime stays `preact` only).
  Backup format version 2; version 1 files still restore.

## ADR-012 — PDF file drawn in the app (CR-004, BUG-011, approved D30, D31)

- **Context:** On iPhone, a web app opened from the home screen ignores `window.print()` (a long-standing
  iOS limitation), so ADR-010 did not work there (BUG-011, seen in the PO's video on v0.2.1).
- **Decision:** The app lays the diary out on A4 pages (`utils/pdfLayout.ts`: line wrapping, page
  breaks, headings kept with the next entry), draws each page on a canvas with the browser's own text
  engine (`utils/pdfRender.ts`), and packs the JPEG pages into a PDF file (`utils/pdfWriter.ts`,
  hand-written, about 100 lines). The content comes from `utils/pdfDiary.ts`. The file is created
  ahead of time; the tap calls `navigator.share()` synchronously (phones) or downloads it.
- **Consequences:** No dependency and no embedded font; Hebrew, English, mixed lines and emoji look as
  in the app; works in the home-screen app. Text in the PDF cannot be selected or searched; about
  100–300 KB per page. The "Create PDF" button is disabled for the moment the file is being created.

## ADR-013 — Meal-type colours as palette keys (CR-005, approved D33–D35)

- **Context:** The PO asked to see meal types in colour (e.g. to notice snacks at a glance) and to let
  each user choose the colours.
- **Decision:** A meal type stores an optional colour **key** from a fixed palette of 8
  (`MealType.color`), not a colour value. `utils/mealColors.ts` resolves the colour of each type
  (chosen → built-in default → first unused). The screen colours, light and dark, are CSS custom
  properties on `[data-meal-color]` in `app.css`; the light values are repeated in
  `MEAL_COLOR_VALUES` for the PDF, and `tests/meal-colors.test.tsx` checks that the two agree.
- **Consequences:** Every colour is readable in both themes (WCAG AA for the tag text); no data
  migration (missing colour = default); backup format unchanged (an optional field; an unknown
  colour from a newer version is ignored). No new dependency.
