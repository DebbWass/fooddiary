# Handover

_Last updated: 2026-12-08, session 6 (CR-005: meal-type colours)._

**Session 6:** PO asked to see meal types in colour (to notice e.g. how much she snacked) and to let
each user choose the colours. After a mock-up, PO approved (D33–D35): a palette of 8 calm colours chosen
in Settings → Meal types (tap the circle); colours on entry cards (stripe + tag), meal chips and the PDF;
defaults breakfast honey, lunch sage, dinner lavender, snack terracotta; a new type gets the next unused
colour. New: `utils/mealColors.ts`, `MealType.color` (optional key), `MealTag` in `EntryList.tsx`,
`[data-meal-color]` rules in `app.css` (light + dark), a `box` draw op in `pdfLayout.ts`/`pdfRender.ts`,
`tests/meal-colors.test.tsx` (Vitest now loads `app.css` as text for it, see `vite.config.ts`). ADR-013.
Version 0.4.0, committed on branch `claude/meal-categories-colors-38e9cc`, merged to `main` and pushed
(D36). PO uploaded `dist/` to Cloudflare (D37); live site checked: serves 0.4.0. Next: PO tries the
colours (TC-118) and retests the PDF on the iPhone (TC-115).
Note: the JS bundle is 29.98 KB gzip, right at NFR-005's 30 KB limit (RSK-05).

**Session 5:** PO sent a video: "Create PDF" still did nothing on iPhone (v0.2.1, app opened from the
home screen). Cause: iOS ignores `window.print()` in home-screen web apps, so the BUG-008 fix could not
help there. PO approved creating a real PDF file in the app (D30) by drawing pages as images, with no
new dependency (D31, ADR-012). New: `utils/pdfWriter.ts`, `utils/pdfLayout.ts`, `utils/pdfRender.ts`,
`utils/pdfDiary.ts`; removed `components/PrintDiary.tsx` and the print CSS. The file is created when
Settings opens or the selection changes; the tap opens the share sheet synchronously (phone) or
downloads (computer). In tests the canvas renderer is mocked globally (`tests/setup.ts`); the blocks
passed to it are checked instead. Version 0.3.1, committed on branch `claude/iphone-pdf-export-6eeb0f`, merged to `main`
and pushed to GitHub (D32); not deployed yet. Next: `npm run build`, upload `dist/` to Cloudflare; PO
retests TC-115 on the iPhone from the home-screen app and in Safari.

**Session 4:** PO asked for weight tracking and a free-text physical-activity log (with duration and
distance). Weight conflicted with the written vision ("not a weight-loss app"); the PO decided weight
is recorded neutrally and asked for a graph (D28, CR-003). Implemented on branch
`claude/weight-activity-tracking-ec49c2` as v0.3.0 — committed, merged to `main` and pushed to
GitHub (D29); not deployed yet. New: `data/activities.ts`, `data/weights.ts`, `utils/weightChart.ts`,
`utils/numbers.ts`, `components/{ActivityEditor,ActivityList,WeightEditor,WeightView}.tsx`;
IndexedDB version 2; backup format version 2. Both trackers are off by default (Settings → "More
tracking"). Also fixed BUG-009 (flaky PDF test + a tap-before-ready edge case) and BUG-010.
Next: `npm run build` and upload `dist/` to Cloudflare; PO tries it on the phone (UAT of US-011 … US-013).

**Session 3:** PO reported that "Create PDF" does not respond on iPhone. Cause: `window.print()` was
called after awaited IndexedDB/photo loading, so iOS Safari no longer treated it as part of the tap.
Fix approved (D27) and committed on branch `claude/iphone-pdf-export-f3658c` as v0.2.1: `SettingsView`
prepares the print document whenever the selection changes (`preparePrintDiary` in
`PrintDiary.tsx`), and the tap calls `print()` synchronously. Next: merge to `main` and push
(D26), upload `dist/` to Cloudflare, PO retests TC-115 on the iPhone (Safari and home-screen app).

## Current state

- **Phase:** MVP implemented and tested by the dev team; waiting for Product Owner UAT.
- **Last completed task:** TASK-016 PDF export (CR-002, FR-009) on branch
  `claude/export-food-diary-pdf-a2416a` — implemented and unit/component tested; not merged, not deployed.
- **Implementation:** all FR-001…FR-008 implemented. See `docs/02_REQUIREMENTS/TRACEABILITY_MATRIX.md`.
- **Repository:** git, branch `main`; remote `origin` = https://github.com/DebbWass/fooddiary (D26, replaces D17).

## Key files

| Area         | Files                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------- |
| App shell    | `index.html`, `src/main.tsx`, `src/app.tsx`                                                       |
| Screens      | `src/components/{DayView,CalendarView,SearchView,SettingsView}.tsx`                               |
| Entry UI     | `src/components/{QuickAdd,EntryFields,EntryList,EntryEditor,Dialog}.tsx`                          |
| Data         | `src/data/{db,entries,settings,activities,weights}.ts`                                            |
| Localization | `src/i18n/{strings.ts,i18n.tsx}`                                                                  |
| PDF export   | `src/utils/pdf{Export,Diary,Layout,Render,Writer}.ts`                                             |
| Activity     | `src/data/activities.ts`, `src/components/{ActivityEditor,ActivityList}.tsx`                      |
| Weight       | `src/data/weights.ts`, `src/utils/weightChart.ts`, `src/components/{WeightEditor,WeightView}.tsx` |
| Meal colours | `src/utils/mealColors.ts`, `[data-meal-color]` in `src/styles/app.css`                            |
| Utilities    | `src/utils/{dates,meals,text,image,backup}.ts`                                                    |
| Offline      | `public/sw.js`, `public/manifest.webmanifest`, `public/icons/`                                    |
| Tests        | `tests/*.test.ts(x)`                                                                              |

## Pending approvals / decisions

0. CR-005 (v0.4.0, live since 2026-12-08, D37): PO runs TC-118 on the phone; open the app twice online.
   BUG-011 fixed in v0.3.1 (D30–D32, merged and pushed): upload `dist/` to Cloudflare; PO retests PDF export on the iPhone (home-screen app and Safari).
   CR-002: design approved (D22–D25), merged, released as v0.2.0.
   PO to run TC-115 on the live site (save the PDF from the share sheet on the phone, open the download on the computer, with a photo).

1. UAT of the MVP by the Product Owner (try it daily; report anything in Hebrew).
2. Live at https://fooddiary.my-food-diary.workers.dev (D20, D21). PO to install on the phone from this
   address only (TC-113) and open it twice while online (BUG-007).

## Known limitations

- Photo attach, backup download/restore and text export were not exercised in a real browser
  yet (logic unit-tested). Install-to-home-screen not tested (needs HTTPS).
- No screen-reader session run yet.
- Data lives in one browser on one device; clearing site data deletes it (backup!).
- When releasing a new version, bump `CACHE_VERSION` in `public/sw.js` and `version` in `package.json`.

## Exact next steps

1. PO runs UAT using `README.md` → "Run locally" (or after hosting, on the phone).
2. Record UAT results in `docs/06_QA/TEST_PLAN_AND_RESULTS.md`; fix defects as BUG-xxx.
3. Deploy (see guide), record the address in the guide, run TC-113 on the phone; then finish
   Phase 9 (release notes, user guide).

## How to resume

```
npm install
npm test
npm run dev        # http://localhost:5173
```

Read `AGENTS.md`, this file, `docs/01_PROJECT/PROJECT_STATUS.md` and
`docs/05_DEVELOPMENT/TASK_TRACKER.md` first.
