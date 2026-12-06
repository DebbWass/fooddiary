# Traceability Matrix

Requirement → User story → Task → Implementation → Test → Result → Approval

| Req.        | Story          | Task(s)            | Implementation                                                            | Tests                                | Result (2026-12-06)                       | PO approval |
| ----------- | -------------- | ------------------ | ------------------------------------------------------------------------- | ------------------------------------ | ----------------------------------------- | ----------- |
| FR-001      | US-001, US-003 | TASK-004, TASK-006 | `components/QuickAdd.tsx`, `data/entries.ts`                              | TC-004, TC-007, TC-101               | Passed                                    | Pending UAT |
| FR-002      | US-002         | TASK-006           | `components/EntryFields.tsx`, `utils/image.ts`                            | TC-004, TC-102, TC-111               | Passed except TC-111 (not run)            | Pending UAT |
| FR-003      | US-010         | TASK-005, TASK-010 | `data/settings.ts`, `utils/meals.ts`, `components/SettingsView.tsx`       | TC-002, TC-005                       | Passed                                    | Pending UAT |
| FR-004      | US-004, US-005 | TASK-007, TASK-008 | `components/DayView.tsx`, `components/CalendarView.tsx`, `utils/dates.ts` | TC-001, TC-007, TC-104               | Passed                                    | Pending UAT |
| FR-005      | US-006         | TASK-009           | `components/EntryEditor.tsx`, `components/Dialog.tsx`                     | TC-004, TC-105, TC-108               | Passed                                    | Pending UAT |
| FR-006      | US-007         | TASK-009           | `components/SearchView.tsx`, `entries.searchEntries`                      | TC-002, TC-004, TC-106               | Passed                                    | Pending UAT |
| FR-007      | US-008         | TASK-011           | `utils/backup.ts`, `components/SettingsView.tsx`                          | TC-006, TC-112                       | Unit passed; TC-112 not run               | Pending UAT |
| FR-009      | — (CR-002)     | TASK-016           | `utils/pdfExport.ts`, `components/PrintDiary.tsx`, `SettingsView.tsx`     | TC-008, TC-115                       | TC-008 passed; TC-115 partly (see QA)     | Pending UAT |
| FR-008      | US-009         | TASK-003           | `i18n/strings.ts`, `i18n/i18n.tsx`, logical CSS                           | TC-003, TC-007, TC-107               | Passed                                    | Pending UAT |
| NFR-001/002 | —              | TASK-002, TASK-012 | No network code; CSP in `index.html`                                      | Code review                          | Passed                                    | Pending UAT |
| NFR-003     | —              | all                | No `console` calls; `errors.ts` content-free messages                     | Code review (`grep console src` = 0) | Passed                                    | Pending UAT |
| NFR-004     | —              | TASK-012           | `public/sw.js`, `manifest.webmanifest`, icons                             | TC-109, TC-113                       | TC-109 passed; TC-113 not run             | Pending UAT |
| NFR-005     | —              | TASK-013           | Preact, single dependency                                                 | Build size 18.5 KB gzip              | Passed                                    | Pending UAT |
| NFR-006     | —              | all UI tasks       | Semantic HTML, labels, focus ring, 44px targets, reduced motion           | Accessibility-tree review            | Partially verified (no screen-reader run) | Pending UAT |
| NFR-007     | —              | TASK-013           | `styles/app.css` tokens + dark mode                                       | TC-110                               | Passed                                    | Pending UAT |
| NFR-008     | —              | TASK-003           | Neutral strings only                                                      | String review                        | Passed                                    | Pending UAT |
| NFR-009     | —              | TASK-001           | TS strict, modules, tests, docs                                           | `tsc`, 47 tests                      | Passed                                    | Pending UAT |
| NFR-010     | —              | TASK-004, TASK-011 | Validation before write; merge-only restore                               | TC-004, TC-006                       | Passed                                    | Pending UAT |
