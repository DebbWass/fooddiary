# Architecture

Status: **Approved** 2026-12-06 (technology stack approved in chat). Decisions: `DECISIONS.md`.

## 1. Overview

A client-only Progressive Web App. There is no backend; all data stays in the browser's
IndexedDB on the user's device.

```
┌──────────── UI (Preact components) ─────────────┐
│ App ─ Header, DayView, CalendarView, SearchView,  │
│       SettingsView, QuickAdd, EntryEditor, …      │
├──────────── Application services ────────────────┤
│ i18n (strings, formatting, direction)             │
│ settings (language, meal types)                   │
│ backup (serialize / parse / text export)          │
├──────────── Data access ─────────────────────────┤
│ entries repository  ──►  IndexedDB "food-diary"  │
└──────────────────────────────────────────────────┘
          Service worker (offline cache of app shell)
```

## 2. Technology stack

| Concern    | Choice                                                         | Why                                                   |
| ---------- | -------------------------------------------------------------- | ----------------------------------------------------- |
| Language   | TypeScript (strict)                                            | Type safety, maintainability                          |
| UI         | Preact 10                                                      | React-compatible API, ~4 KB, fast startup             |
| Build      | Vite 8                                                         | Fast dev server, small optimized builds               |
| Storage    | IndexedDB (thin own wrapper)                                   | Large capacity, stores photos as Blobs, no dependency |
| Settings   | IndexedDB (`settings` store) + `localStorage` copy of language | Language needed synchronously at startup              |
| Offline    | Hand-written service worker                                    | Small, no extra dependency                            |
| Tests      | Vitest + jsdom + fake-indexeddb + Testing Library              | Fast unit and component tests                         |
| Formatting | Prettier; `tsc --noEmit` as static check                       | Minimal tooling                                       |

Runtime dependency count: **1** (`preact`).

## 3. Project structure

```
src/
  main.tsx              entry point, service-worker registration
  app.tsx               view routing and shared state
  types.ts              domain types
  components/           UI components (one per file)
  data/db.ts            IndexedDB open/upgrade + promise helpers
  data/entries.ts       entries repository (CRUD, by range, search)
  data/settings.ts      settings repository (language, meal types)
  i18n/strings.ts       all user-facing strings (he, en)
  i18n/i18n.tsx         I18n context, t(), date/time formatting, direction
  utils/dates.ts        day keys, day arithmetic, month grid
  utils/image.ts        photo resize/compression
  utils/backup.ts       backup serialization/validation, text export
  utils/meals.ts        meal-type suggestion by time
  styles/app.css        design tokens and styles
public/
  manifest.webmanifest, sw.js, icons/
tests/                  Vitest tests
scripts/generate-icons.mjs  generates PNG app icons (no dependencies)
```

## 4. Data model

IndexedDB database `food-diary`, version 1.

**Store `entries`** (keyPath `id`, index `eatenAt`)

| Field           | Type                | Notes                                                       |
| --------------- | ------------------- | ----------------------------------------------------------- |
| `id`            | string (UUID)       | `crypto.randomUUID()`                                       |
| `text`          | string              | required, trimmed, non-empty, ≤ 2000 chars                  |
| `eatenAt`       | number              | epoch milliseconds (local time when shown)                  |
| `mealTypeId`    | string \| undefined | references a meal type; dangling ids are shown as "no type" |
| `hungerBefore`  | 1–5 \| undefined    |                                                             |
| `fullnessAfter` | 1–5 \| undefined    |                                                             |
| `note`          | string \| undefined | ≤ 2000 chars                                                |
| `photo`         | Blob \| undefined   | JPEG, longest side ≤ 1280 px                                |
| `createdAt`     | number              | epoch ms                                                    |
| `updatedAt`     | number              | epoch ms                                                    |

**Store `settings`** (keyPath `key`): `{ key: 'language', value: 'he' | 'en' }`,
`{ key: 'mealTypes', value: MealType[] }` where `MealType = { id, defaultKey?, name? }`.
A default meal type (`defaultKey` set, no `name`) is displayed with its translated name.

**Backup file** (`food-diary-backup-YYYY-MM-DD.json`):
`{ app: 'food-diary', version: 1, exportedAt, settings: { language, mealTypes }, entries: [ …entry, photo as data URL ] }`.
Restore validates every field, then upserts entries by `id` and replaces meal types with the union
of existing and imported ones. Nothing is deleted.

## 5. Security and privacy

- No network requests other than loading the app's own static files.
- No cookies, analytics, external fonts or CDNs.
- Content Security Policy meta tag restricts scripts, styles, images and connections to `'self'`
  (plus `blob:`/`data:` images for photos).
- Diary text is never logged. Errors are reported to the user by a generic localized message.
- Data loss mitigation: immediate persistence, `navigator.storage.persist()` requested on first
  save, and manual backup/restore. Deleting an entry requires confirmation.
- Limitation: IndexedDB data is removed if the user clears the browser's site data. Documented
  in the user guide (README) with a recommendation to back up regularly.

## 6. Testing strategy

- Unit tests: dates utilities, meal suggestion, backup validation/round-trip, i18n key parity.
- Integration tests: entries and settings repositories against `fake-indexeddb`.
- Component tests: quick add flow, day navigation.
- Manual / browser tests: RTL/LTR, calendar, editor, search, backup, offline, dark mode.
  Recorded in `docs/06_QA/TEST_PLAN_AND_RESULTS.md`.
