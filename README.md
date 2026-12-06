# Food Diary · יומן אוכל

A simple, private, judgment-free personal food diary. Write what you ate in free text, in Hebrew
or English. No calories, no scores, no account. Everything stays on your device.

## Features (v0.1)

- Quick add from a box at the top of the screen (Enter to save)
- Optional details: meal type, hunger before / fullness after (1–5), note or feeling, photo
- One-day view with previous/next day, and a month calendar to pick any date
- Edit and delete entries; simple text search
- Hebrew (default) and English, right-to-left and left-to-right, mixed text in one entry
- Backup file + restore, and export as readable text
- Works offline; installable as an app; automatic dark mode

## Run locally

Requires Node.js 20+.

```
npm install
npm run dev          # development server: http://localhost:5173
npm test             # automated tests
npm run build        # production build into dist/
npm run preview      # serve the production build: http://localhost:4173
```

## Install on a phone

A PWA can be installed only when served over HTTPS. The build in `dist/` is static files and can be
hosted on any static host. Hosting has not been chosen yet (see `docs/08_MANAGEMENT/DECISION_AND_APPROVAL_LOG.md`).

## Your data

- Stored only in this browser on this device (IndexedDB). Nothing is sent anywhere.
- Clearing the browser's site data, or uninstalling the browser, deletes the diary.
  **Download a backup from Settings from time to time.**
- Restoring a backup adds its entries; it never deletes existing ones.

## Documentation

| Topic                 | File                                                                  |
| --------------------- | --------------------------------------------------------------------- |
| Requirements          | `docs/02_REQUIREMENTS/REQUIREMENTS.md`                                |
| Traceability          | `docs/02_REQUIREMENTS/TRACEABILITY_MATRIX.md`                         |
| UX/UI design          | `docs/03_DESIGN/UX_UI_DESIGN.md`                                      |
| Architecture          | `docs/04_ARCHITECTURE/ARCHITECTURE.md`, `DECISIONS.md`                |
| Tasks                 | `docs/05_DEVELOPMENT/TASK_TRACKER.md`                                 |
| Tests                 | `docs/06_QA/TEST_PLAN_AND_RESULTS.md`                                 |
| Status / handover     | `docs/01_PROJECT/PROJECT_STATUS.md`, `docs/08_MANAGEMENT/HANDOVER.md` |
| Decisions & approvals | `docs/08_MANAGEMENT/DECISION_AND_APPROVAL_LOG.md`                     |
| Original brief        | `Food_Diary_Project_Prompt.md`                                        |
