# Requirements — Food Diary MVP (v0.1)

Status: **Approved** by the Product Owner on 2026-12-06 (see `docs/08_MANAGEMENT/DECISION_AND_APPROVAL_LOG.md`).

## 1. Product vision

A simple, private, judgment-free personal food diary that increases awareness of eating habits.
It is **not** a calorie-counting, weight-loss or nutrition-analysis application.

Updated by CR-003 (D28, 2026-12-08): the diary may also record physical activity and body weight.
Weight is recorded **neutrally** — many people track it to gain, to lose or to stay the same —
so the app shows it without goals, BMI, trend arrows, "good/bad" colours or recommendations.
Both trackers are optional and switched off by default.

## 2. Target user and platform

| Topic        | Decision                                                                      |
| ------------ | ----------------------------------------------------------------------------- |
| Users        | A single user (the Product Owner), one device                                 |
| Platform     | Installable web application (PWA): works on Android, iOS and desktop browsers |
| Storage      | Local on the device only (IndexedDB). No server, no account                   |
| Connectivity | Fully functional offline                                                      |
| UI language  | Hebrew by default, English switchable in Settings                             |

## 3. Functional requirements

| ID     | Requirement                                                                                                                                                                                                                                                                                                                                                                                               | Priority |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-001 | Quick add: a text box permanently shown at the top of the main screen. Free text is the only mandatory field. Date/time defaults to "now" (on the currently viewed day) and can be changed. Submitting adds the entry immediately.                                                                                                                                                                        | Must     |
| FR-002 | Optional entry details: meal type, hunger before (1–5), fullness after (1–5), personal note / feeling, one photo. All optional and hidden behind a "details" toggle so the quick path stays one step.                                                                                                                                                                                                     | Must     |
| FR-003 | Meal types are a user-editable list (add, rename, delete) in Settings. Defaults: Breakfast, Lunch, Dinner, Snack. A default meal type is suggested from the time of day; the user can change or clear it.                                                                                                                                                                                                 | Must     |
| FR-004 | History: the main screen shows one day at a time with previous/next day navigation. A dedicated **Calendar screen** shows a month grid, marks days that have entries, and shows the entries of the selected date below the grid.                                                                                                                                                                          | Must     |
| FR-005 | Edit and delete existing entries (all fields, including date and time). Deletion requires confirmation.                                                                                                                                                                                                                                                                                                   | Must     |
| FR-006 | Simple free-text search across entry text and notes; results grouped by date, newest first.                                                                                                                                                                                                                                                                                                               | Must     |
| FR-007 | Backup and restore: export a full backup file (JSON, including photos and settings) and restore from it (merge — never deletes existing entries). Export a human-readable text version of the diary.                                                                                                                                                                                                      | Must     |
| FR-009 | PDF export (CR-002): in Settings, export the diary as a PDF file created on the device (CR-004): on a phone the share sheet opens (save or send), on a computer the file downloads. Choose "All entries" or a date range (from–to, inclusive; default: the last 7 days). Grouped by day, oldest first; includes time, meal type, text, hunger/fullness, note and photo.                                   | Should   |
| FR-010 | Physical activity (CR-003): optional tracker, switched on in Settings. An activity has a free-text description (not a list), date and time, and optional duration (whole minutes, 1–1440) and distance (km, up to 2 decimals, > 0 and ≤ 1000). Shown on the day screen below the meals; add, edit, delete with confirmation; included in search, text/PDF export (when switched on) and always in backup. | Should   |
| FR-011 | Weight (CR-003): optional tracker, switched on in Settings. At most one weight per day (kg, one decimal, 1–500) with an optional note; shown on the day screen. A weight screen shows a plain line graph for a period (month, 3 months, year, all; default 3 months) and the records list. No goals, BMI, trends or judging colours. Included in text/PDF export (when switched on) and always in backup. | Should   |
| FR-008 | Localization: Hebrew and English; RTL and LTR layouts; mixed Hebrew/English text inside an entry renders correctly; language switching; localized date/time formats. All user-facing strings come from a central localization module.                                                                                                                                                                     | Must     |

## 4. Non-functional requirements

| ID      | Requirement                                                                                                                         |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| NFR-001 | Privacy by design: diary data never leaves the device except through a user-initiated backup/export file.                           |
| NFR-002 | No analytics, advertising, tracking, external fonts or third-party network calls.                                                   |
| NFR-003 | Diary content is never written to logs or the console.                                                                              |
| NFR-004 | Works offline after the first load; installable to the home screen.                                                                 |
| NFR-005 | Fast startup: production JS bundle (gzipped) under 30 KB, excluding photos.                                                         |
| NFR-006 | Accessibility: semantic HTML, keyboard operable, visible focus, labelled controls, WCAG AA color contrast, respects reduced motion. |
| NFR-007 | Visual style "natural and calm" (warm cream background, sage-green accent); automatic dark mode following the device.               |
| NFR-008 | Non-judgmental language: no scores, no "good/bad" food messaging, no recommendations.                                               |
| NFR-009 | Maintainability: TypeScript strict mode, modular structure, automated unit tests, documentation enabling hand-over.                 |
| NFR-010 | Reliability: entries are persisted immediately on save; corrupted or invalid backup files are rejected without changing data.       |

## 5. User stories and acceptance criteria

| Story  | As the user, I want to…                                    | Acceptance criteria                                                                                                                                                                                 |
| ------ | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| US-001 | jot down what I ate in seconds                             | AC-1 Typing text and pressing Enter/Send saves the entry with the current time. AC-2 Empty/whitespace text cannot be saved. AC-3 The box clears and the entry appears in the day list.              |
| US-002 | optionally add meal type, hunger/fullness, a note, a photo | AC-1 Details are hidden by default. AC-2 Each field can be left empty. AC-3 A photo is resized before storage. AC-4 A meal type is pre-suggested by time and can be cleared.                        |
| US-003 | adjust the time of an entry                                | AC-1 The time can be changed before saving. AC-2 Date and time can be changed while editing.                                                                                                        |
| US-004 | browse previous days                                       | AC-1 Previous/next arrows move by one day. AC-2 A "Today" shortcut returns to today. AC-3 Entries are sorted by time.                                                                               |
| US-005 | pick a date in a calendar and see what I ate               | AC-1 Month grid with weekday headers in the active language. AC-2 Days with entries are marked. AC-3 Selecting a date lists its entries below the grid. AC-4 Previous/next month navigation.        |
| US-006 | fix or remove an entry                                     | AC-1 Tapping an entry opens the editor. AC-2 Changes are saved. AC-3 Delete asks for confirmation, then removes the entry.                                                                          |
| US-007 | find past entries by a word                                | AC-1 Search matches text and notes, case-insensitive. AC-2 Results are grouped by date. AC-3 Empty result shows a friendly message.                                                                 |
| US-008 | keep my data safe                                          | AC-1 Backup downloads a JSON file with all entries, photos and settings. AC-2 Restore merges the file. AC-3 An invalid file shows an error and changes nothing. AC-4 Text export is readable.       |
| US-009 | use the app in Hebrew or English                           | AC-1 Language switch changes all UI text, direction and date formats immediately. AC-2 The choice persists. AC-3 Mixed-direction entry text displays correctly.                                     |
| US-011 | record my physical activity in my own words                | AC-1 The description is free text. AC-2 Duration and distance are optional. AC-3 The activity appears on its day, sorted by time. AC-4 It can be edited and deleted (with confirmation).            |
| US-012 | follow my weight neutrally, with a graph                   | AC-1 One weight per day; saving again replaces it. AC-2 The graph shows the chosen period with no goal or judgment. AC-3 The records list is shown below the graph. AC-4 Editing and deleting work. |
| US-013 | choose which trackers I see                                | AC-1 Both trackers are off by default. AC-2 Switching on shows them on the day screen. AC-3 Switching off hides them and deletes nothing.                                                           |
| US-010 | manage my meal types                                       | AC-1 Add, rename and delete types in Settings. AC-2 Deleting a type does not delete entries (they simply show no type). AC-3 Default types are shown in the active language until renamed.          |

## 6. Out of scope for the MVP (see `docs/01_PROJECT/BACKLOG.md`)

Reminders/notifications, multi-device sync, accounts, statistics/insights, multiple photos per entry,
calorie or nutrition data, food databases.
