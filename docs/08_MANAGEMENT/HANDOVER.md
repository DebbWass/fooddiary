# Handover

_Last updated: 2026-12-07, session 3 (BUG-008: PDF export did nothing on iPhone)._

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

| Area         | Files                                                                    |
| ------------ | ------------------------------------------------------------------------ |
| App shell    | `index.html`, `src/main.tsx`, `src/app.tsx`                              |
| Screens      | `src/components/{DayView,CalendarView,SearchView,SettingsView}.tsx`      |
| Entry UI     | `src/components/{QuickAdd,EntryFields,EntryList,EntryEditor,Dialog}.tsx` |
| Data         | `src/data/{db,entries,settings}.ts`                                      |
| Localization | `src/i18n/{strings.ts,i18n.tsx}`                                         |
| PDF export   | `src/utils/pdfExport.ts`, `src/components/PrintDiary.tsx`, print CSS     |
| Utilities    | `src/utils/{dates,meals,text,image,backup}.ts`                           |
| Offline      | `public/sw.js`, `public/manifest.webmanifest`, `public/icons/`           |
| Tests        | `tests/*.test.ts(x)`                                                     |

## Pending approvals / decisions

0. BUG-008 fixed in v0.2.1 (D27): upload `dist/` to Cloudflare; PO retests PDF export on the iPhone.
   CR-002: design approved (D22–D25), merged, released as v0.2.0.
   PO to run TC-115 on the live site (real "Save as PDF" on desktop and phone, with a photo).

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
