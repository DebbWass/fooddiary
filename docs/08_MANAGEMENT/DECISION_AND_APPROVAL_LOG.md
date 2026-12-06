# Decision and Approval Log

All decisions below were made by the Product Owner (PO) in chat on 2026-12-06 unless noted.

| #   | Date       | Topic                    | Decision                                                                                                                                                                         | Approved by    |
| --- | ---------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| D1  | 2026-12-06 | Platform                 | Installable web app (PWA)                                                                                                                                                        | PO             |
| D2  | 2026-12-06 | Users & storage          | Single user, one device, local storage only                                                                                                                                      | PO             |
| D3  | 2026-12-06 | Entry fields             | Free text + date/time; optional meal type, note/feeling, hunger/fullness, photo                                                                                                  | PO             |
| D4  | 2026-12-06 | Adding an entry          | Fixed quick-add text box at the top of the main screen                                                                                                                           | PO             |
| D5  | 2026-12-06 | Visual style             | "Natural and calm" (cream + sage green), dark mode follows device                                                                                                                | PO             |
| D6  | 2026-12-06 | History navigation       | One day at a time with arrows                                                                                                                                                    | PO             |
| D7  | 2026-12-06 | Hunger / fullness        | Hunger before (1–5) and fullness after (1–5), both optional                                                                                                                      | PO             |
| D8  | 2026-12-06 | Backup                   | Full backup file + restore, and readable text export                                                                                                                             | PO             |
| D9  | 2026-12-06 | Reminders                | Deferred to a future version                                                                                                                                                     | PO             |
| D10 | 2026-12-06 | Search                   | Simple text search in MVP                                                                                                                                                        | PO             |
| D11 | 2026-12-06 | Meal types               | User-editable list (defaults: breakfast, lunch, dinner, snack)                                                                                                                   | PO             |
| D12 | 2026-12-06 | Default language         | Hebrew, switchable in Settings                                                                                                                                                   | PO             |
| D13 | 2026-12-06 | Calendar screen (CR-001) | Added: month calendar screen; choose a date and see that day's entries                                                                                                           | PO (requested) |
| D14 | 2026-12-06 | Requirements FR-001…008  | Approved, including D13                                                                                                                                                          | PO             |
| D15 | 2026-12-06 | Tech stack               | Preact + TypeScript + Vite, IndexedDB                                                                                                                                            | PO             |
| D16 | 2026-12-06 | Documentation scope      | Lean documentation                                                                                                                                                               | PO             |
| D17 | 2026-12-06 | Version control          | Local git repository only (no remote)                                                                                                                                            | PO             |
| D18 | 2026-12-06 | Start development        | "מאשרת, תתחיל" — approval to implement the MVP                                                                                                                                   | PO             |
| D19 | 2026-12-06 | Hosting                  | Cloudflare Pages, direct upload of `dist/` (code stays private, git stays local)                                                                                                 | PO             |
| D20 | 2026-12-06 | First deployment         | PO uploaded `dist/` via the Cloudflare dashboard; live at an earlier workers.dev address                                                                            | PO             |
| D21 | 2026-12-06 | Public address           | Neutral address without personal details: https://fooddiary.my-food-diary.workers.dev (worker `fooddiary`, subdomain `my-food-diary`); changed by the PO before any real entries | PO             |

## Change requests

| ID     | Date       | Request                                               | Impact                                               | Status                                  |
| ------ | ---------- | ----------------------------------------------------- | ---------------------------------------------------- | --------------------------------------- |
| CR-001 | 2026-12-06 | Calendar screen to pick a date and see what was eaten | FR-004 extended; one more view; no data-model change | Approved (before requirements sign-off) |

## Pending decisions

None.
