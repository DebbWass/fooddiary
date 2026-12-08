# Backlog (future versions — not approved for implementation)

| ID     | Idea                                                        | Notes                                                                  |
| ------ | ----------------------------------------------------------- | ---------------------------------------------------------------------- |
| BL-001 | Gentle reminders                                            | Deferred by PO (D9). Limited for PWAs on iOS.                          |
| BL-002 | Sync between devices                                        | Needs a backend/account; conflicts with local-only privacy model.      |
| BL-003 | Reorder meal types                                          | Settings currently support add, rename, delete.                        |
| BL-004 | Several photos per entry                                    | MVP supports one photo.                                                |
| BL-005 | Calm, non-judgmental awareness views (e.g. hunger patterns) | Must respect NFR-008; needs PO discussion.                             |
| BL-006 | Automatic backup reminder (e.g. "last backup 30 days ago")  | Would reduce data-loss risk.                                           |
| BL-007 | Undo after delete                                           | Today: confirmation dialog only.                                       |
| BL-008 | ESLint                                                      | If the codebase grows (ADR-009).                                       |
| BL-009 | Browser E2E tests (e.g. Playwright)                         | Manual browser tests today.                                            |
| BL-011 | Calendar: mark days with activities or weight               | CR-003 shows them on the day screen only; the calendar marks meals.    |
| BL-010 | Cache the app on the very first visit (BUG-007)             | E.g. inject the hashed asset list into `sw.js` at build time.          |
| BL-012 | Daily count per meal type (e.g. "3 snacks today")           | Came up with CR-005. Must stay neutral (NFR-008); needs PO discussion. |

## Out of scope (by product definition)

Calorie counting, nutrition analysis, food databases, weighing food/portions, scores or judgments.
Body weight may be recorded (CR-003), but without goals, BMI, trends or judgments.
