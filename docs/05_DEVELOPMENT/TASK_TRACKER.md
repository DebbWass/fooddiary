# Task Tracker

Statuses: Proposed · Pending Approval · Approved · Not Started · In Progress · In Review · In Testing · Blocked · Completed · Deferred

"Completed" here means implemented, reviewed and tested by the development team. Product Owner
acceptance (UAT) is tracked separately in the last column.

| ID       | Title                                                   | Req.                    | Priority | Depends on | Status     | Tests                                  | PO acceptance    |
| -------- | ------------------------------------------------------- | ----------------------- | -------- | ---------- | ---------- | -------------------------------------- | ---------------- |
| TASK-001 | Project setup (Vite, TS, Preact, git, Prettier, Vitest) | NFR-009                 | High     | —          | Completed  | build, tsc                             | Pending UAT      |
| TASK-002 | Requirements, design, architecture docs                 | all                     | High     | —          | Completed  | —                                      | Approved in chat |
| TASK-003 | Localization module (he/en, RTL/LTR, Intl)              | FR-008, NFR-008         | High     | 001        | Completed  | TC-003, TC-107                         | Pending UAT      |
| TASK-004 | IndexedDB layer + entries repository                    | FR-001, FR-005, NFR-010 | High     | 001        | Completed  | TC-004                                 | Pending UAT      |
| TASK-005 | Settings repository (language, meal types)              | FR-003, FR-008          | High     | 004        | Completed  | TC-005                                 | Pending UAT      |
| TASK-006 | Quick add + optional details fields                     | FR-001, FR-002          | High     | 003–005    | Completed  | TC-007, TC-101, TC-102                 | Pending UAT      |
| TASK-007 | Day view with day navigation                            | FR-004                  | High     | 006        | Completed  | TC-007                                 | Pending UAT      |
| TASK-008 | Calendar screen (CR-001)                                | FR-004                  | High     | 007        | Completed  | TC-001, TC-104                         | Pending UAT      |
| TASK-009 | Entry editor, delete confirmation, search               | FR-005, FR-006          | High     | 004        | Completed  | TC-105, TC-106, TC-108                 | Pending UAT      |
| TASK-010 | Settings screen: language, meal types                   | FR-003, FR-008          | High     | 005        | Completed  | TC-007, TC-107                         | Pending UAT      |
| TASK-011 | Backup, restore, text export                            | FR-007                  | High     | 004, 005   | In Testing | TC-006 passed; TC-112 awaiting UAT     | Pending UAT      |
| TASK-012 | Offline service worker, manifest, icons                 | NFR-004                 | Medium   | 001        | In Testing | TC-109 passed; TC-113 needs hosting    | Pending UAT      |
| TASK-013 | Visual design, dark mode, accessibility                 | NFR-005–007             | High     | all UI     | Completed  | TC-110                                 | Pending UAT      |
| TASK-014 | Photo attach + resize                                   | FR-002                  | Medium   | 006        | In Testing | TC-111 awaiting UAT                    | Pending UAT      |
| TASK-015 | Hosting on Cloudflare (D19, D20)                        | NFR-004                 | Medium   | 012        | In Testing | TC-114 passed; TC-113 on phone pending | Phone install    |
| TASK-017 | Physical activity tracker (CR-003)                      | FR-010                  | Medium   | 004, 010   | In Testing | TC-009, TC-011 passed; TC-116 passed   | Pending UAT      |
| TASK-018 | Weight tracker with graph (CR-003)                      | FR-011                  | Medium   | 004, 010   | In Testing | TC-009–011 passed; TC-117 passed       | Pending UAT      |
| TASK-016 | PDF export with date range / all (CR-002)               | FR-009                  | Medium   | 004, 010   | In Testing | TC-008/012 passed; BUG-011 fixed       | Pending UAT      |
| TASK-019 | Meal-type colours with a colour picker (CR-005)         | FR-012                  | Medium   | 005, 010   | In Testing | TC-013 passed; TC-118 dev-browser      | Pending UAT      |
