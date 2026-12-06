# Handover

_Last updated: 2026-12-06, end of session 1._

## Current state

- **Phase:** MVP implemented and tested by the dev team; waiting for Product Owner UAT.
- **Last completed task:** TASK-013 (visual design / accessibility) and QA bug fixes BUG-001…005.
- **Implementation:** all FR-001…FR-008 implemented. See `docs/02_REQUIREMENTS/TRACEABILITY_MATRIX.md`.
- **Repository:** local git, branch `main`. No remote (by decision D17).

## Key files

| Area         | Files                                                                    |
| ------------ | ------------------------------------------------------------------------ |
| App shell    | `index.html`, `src/main.tsx`, `src/app.tsx`                              |
| Screens      | `src/components/{DayView,CalendarView,SearchView,SettingsView}.tsx`      |
| Entry UI     | `src/components/{QuickAdd,EntryFields,EntryList,EntryEditor,Dialog}.tsx` |
| Data         | `src/data/{db,entries,settings}.ts`                                      |
| Localization | `src/i18n/{strings.ts,i18n.tsx}`                                         |
| Utilities    | `src/utils/{dates,meals,text,image,backup}.ts`                           |
| Offline      | `public/sw.js`, `public/manifest.webmanifest`, `public/icons/`           |
| Tests        | `tests/*.test.ts(x)`                                                     |

## Pending approvals / decisions

1. UAT of the MVP by the Product Owner (try it daily; report anything in Hebrew).
2. First deployment to Cloudflare Pages (TASK-015): PO creates the account, then uploads `dist/`
   following `docs/07_RELEASE/DEPLOYMENT_GUIDE.md` (or approves an assisted upload).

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
