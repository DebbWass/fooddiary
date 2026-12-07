# Test Plan and Results

## Strategy

| Level        | Tool                                     | Scope                                                               |
| ------------ | ---------------------------------------- | ------------------------------------------------------------------- |
| Unit         | Vitest                                   | Date utilities, meal suggestion, search normalization, i18n, backup |
| Integration  | Vitest + fake-indexeddb                  | Entries and settings repositories                                   |
| Component    | Vitest + jsdom + Testing Library         | App start, quick add, navigation, language switch                   |
| Manual / E2E | Production build in a browser (Chromium) | User flows, RTL/LTR, offline, light/dark                            |
| Static       | `tsc --noEmit` (strict), Prettier        | Types and formatting                                                |

Run: `npm test`, `npm run typecheck`, `npm run format:check`, `npm run build`.

## Automated test cases

| ID     | File                | Covers                                                                                                                           | Req.                           |
| ------ | ------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| TC-001 | dates.test.ts       | Day/month arithmetic, input value parsing, month grid starting Sunday                                                            | FR-004                         |
| TC-002 | meals-text.test.ts  | Meal suggestion by hour; deleted default types; niqqud/case-insensitive normalize                                                | FR-003, FR-006                 |
| TC-003 | i18n.test.ts        | Key parity he/en, placeholder parity, params, direction, 24h Hebrew time, weekday start, meal names                              | FR-008                         |
| TC-004 | entries.test.ts     | Add (trim, validation), mixed text + all details + photo, day range, update, delete, search, upsert                              | FR-001/2/5/6, NFR-010          |
| TC-005 | settings.test.ts    | Default language/meal types; persist language and meal list                                                                      | FR-003, FR-008                 |
| TC-006 | backup.test.ts      | Round trip incl. photo; 8 invalid-file cases; meal-type merge; text export; file names                                           | FR-007, NFR-010                |
| TC-007 | app.test.tsx        | Hebrew RTL start; Enter saves; empty text error; navigation; switch to English                                                   | FR-001, FR-004, FR-006, FR-008 |
| TC-008 | pdf-export.test.tsx | Range resolution and validation; day grouping; file titles; Settings export (all, range, empty, invalid), cleanup after printing | FR-009                         |

## Manual test cases (browser)

| ID     | Steps                                                                                                         | Expected                                                                                             | Req.           |
| ------ | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | -------------- |
| TC-101 | Type mixed Hebrew/English text, press Enter                                                                   | Saved, box cleared, entry shown, toast "נשמר"                                                        | FR-001, FR-008 |
| TC-102 | Open details, set meal, hunger 3, fullness 3, note; save                                                      | Card shows meal tag, dots and note                                                                   | FR-002         |
| TC-103 | Reload page                                                                                                   | Entries persist                                                                                      | NFR-010        |
| TC-104 | Open calendar; select another day; select back                                                                | Grid in Hebrew, dot on days with entries, list below                                                 | FR-004         |
| TC-105 | Tap entry, change time to 07:30, save                                                                         | Order updates, toast "נשמר"                                                                          | FR-005         |
| TC-106 | Search "GRANOLA"                                                                                              | Matching entry found, grouped by date                                                                | FR-006         |
| TC-107 | Settings → English, back to diary                                                                             | All text English, LTR, Hebrew entry text still RTL                                                   | FR-008         |
| TC-108 | Edit → Delete → confirm                                                                                       | Confirmation shown; entry removed; toast "Deleted"                                                   | FR-005         |
| TC-109 | Stop the server, reload                                                                                       | App and data load from cache                                                                         | NFR-004        |
| TC-110 | Light and dark color scheme                                                                                   | Both themes readable                                                                                 | NFR-007        |
| TC-111 | Add a photo from gallery/camera                                                                               | Thumbnail shown, stored resized                                                                      | FR-002         |
| TC-112 | Download backup; restore it; export text                                                                      | Files downloaded; restore reports count                                                              | FR-007         |
| TC-113 | Install to home screen on a phone                                                                             | App opens standalone                                                                                 | NFR-004        |
| TC-115 | Settings → Export to PDF: all entries, then a date range; save as PDF in the print dialog (desktop and phone) | PDF contains only the chosen days, Hebrew RTL, English entries LTR, photos shown; app UI not printed | FR-009         |
| TC-114 | Live site: headers, redirects, service worker, offline cache                                                  | Security headers on all files; app shell cached without redirect                                     | NFR-001/004    |

## Results — 2026-12-06 (v0.1.0)

| Check                                   | Result                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------- |
| Automated tests                         | **47 / 47 passed** (7 files)                                              |
| Type check (strict)                     | Passed                                                                    |
| Prettier                                | Passed                                                                    |
| Build                                   | Passed. JS 18.5 KB gzip, CSS 2.9 KB gzip (NFR-005 target < 30 KB)         |
| npm audit                               | 0 vulnerabilities                                                         |
| TC-101 … TC-110                         | **Passed** (Chromium, 375×812 mobile viewport and desktop, light + dark)  |
| Console errors                          | None                                                                      |
| TC-111 photo                            | **Not executed** — needs a real file picker / camera; awaiting UAT        |
| TC-112 backup/restore/export in browser | **Not executed in browser** — logic covered by TC-006; awaiting UAT       |
| TC-113 install on phone                 | **Not executed** — awaiting the PO on her phone                           |
| Screen reader                           | **Not executed** — semantic structure reviewed in accessibility tree only |

## Results — live deployment 2026-12-06

| Check                                                             | Result                                                                                                                                                  |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TC-114 site loads (Chromium, desktop)                             | **Passed** — Hebrew RTL diary shown                                                                                                                     |
| TC-114 headers                                                    | **Passed** — CSP, nosniff, no-referrer on all files; `no-cache` on `/`, `sw.js`, manifest; `immutable` on `assets/`; `_headers` itself not served (404) |
| TC-114 `/index.html`                                              | Redirects to `/`, as anticipated by the BUG-006 fix; the cached shell is not a redirect                                                                 |
| TC-114 service worker + cache                                     | **Passed** — active; shell, JS, CSS, manifest and icon cached after the second load                                                                     |
| Offline on the live site                                          | **Not executed** — the test browser cannot be disconnected; verified locally (TC-109)                                                                   |
| TC-113 install on phone                                           | **Not executed** — awaiting the PO on her phone                                                                                                         |
| TC-114 after rename (https://fooddiary.my-food-diary.workers.dev) | **Passed** — diary loads in Hebrew RTL, CSP present, manifest served, service worker active; old addresses no longer resolve                            |

## Results — PDF export 2026-12-06 (CR-002, branch `claude/export-food-diary-pdf-a2416a`)

| Test                                   | Result                                                                                                                                                  |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Automated (typecheck, 55 tests, build) | **Passed**                                                                                                                                              |
| TC-115 dev server, Chromium            | **Partly passed** — section shown in he (dark theme); range export produced only the chosen days, RTL document, file title set and restored after print |
| TC-115 real print dialog / saved PDF   | **Not executed** — `window.print()` was stubbed in the automated browser; needs the PO on desktop and phone (UAT)                                       |
| TC-115 photos in PDF                   | **Not executed** — no photo in the test data                                                                                                            |

## Results — BUG-008 fix 2026-12-07 (iPhone PDF export, branch `claude/iphone-pdf-export-f3658c`)

| Test                                                  | Result                                                                                                        |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Automated (typecheck, 56 tests, format, build)        | **Passed** — new test asserts `window.print()` runs synchronously in the click (fails with the old code path) |
| TC-115 dev server, Chromium: all entries + date range | **Passed** — print called within the click, document has the chosen days, file title set; no console errors   |
| TC-115 on a real iPhone (Safari and home-screen app)  | **Not executed** — no iPhone available to the dev team; needs the PO after deployment                         |

## Defects

| ID      | Found in    | Description                                                                                                                                                                                   | Status                                                                                                 |
| ------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| BUG-001 | TC-101      | Entries saved in the same minute were listed in random order                                                                                                                                  | Fixed (secondary sort by createdAt)                                                                    |
| BUG-002 | TC-101      | Empty RTL fields showed the placeholder left-aligned ("?מה אכלת")                                                                                                                             | Fixed (dir=auto only when text present)                                                                |
| BUG-003 | TC-101      | Duplicate clock icon next to the native time picker                                                                                                                                           | Fixed                                                                                                  |
| BUG-004 | TC-106      | "נמצאו 1 רשומות" — wrong singular form                                                                                                                                                        | Fixed                                                                                                  |
| BUG-006 | Review      | Service worker cached the shell under `/index.html`; Cloudflare redirects it to `/`, and a redirected response cannot serve a navigation → offline start could fail. Also cached error pages. | Fixed (shell stored under `/`, redirect flag stripped, only OK responses cached); TC-109 re-run passed |
| BUG-007 | TC-114      | On the very first visit the JS/CSS are not cached yet (service worker not in control), so offline use works from the second online visit                                                      | Open — workaround: open twice while online; backlog BL-010                                             |
| BUG-005 | Review      | Day heading was inside a button (invalid HTML) and read "היוםיום ראשון"                                                                                                                       | Fixed                                                                                                  |
| BUG-008 | PO (iPhone) | Tapping "Create PDF" on iPhone did nothing: `window.print()` ran after awaited database/photo loading, outside the tap, and iOS Safari ignores it                                             | Fixed (pending iPhone retest) — the document is prepared ahead and printed synchronously in the tap    |
