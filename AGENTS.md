# Instructions for AI agents and developers

## Start of every session

1. Read this file, `docs/01_PROJECT/PROJECT_STATUS.md`, `docs/08_MANAGEMENT/HANDOVER.md`.
2. Review `docs/05_DEVELOPMENT/TASK_TRACKER.md` and `docs/08_MANAGEMENT/DECISION_AND_APPROVAL_LOG.md`.
3. Run `npm install && npm test` and report the current state to the Product Owner before continuing.

## Working rules (from `Food_Diary_Project_Prompt.md`)

- Communicate with the Product Owner **in Hebrew**. Code, comments, docs and file names in English.
- The Product Owner approves every product, design and technical decision. Silence is not approval.
- Do not add features outside the approved scope; new ideas go to `docs/01_PROJECT/BACKLOG.md`,
  changes go through a change request (CR-xxx) in the decision log.
- Never report a test as passed unless it was executed. Separate verified results from assumptions.

## Engineering rules

- All user-facing text lives in `src/i18n/strings.ts` (both `he` and `en`; tests enforce parity).
  Use gender-neutral Hebrew (infinitives/impersonal forms).
- Use CSS logical properties (`margin-inline-start`, `inset-inline-end`) — never left/right.
- User-entered text is rendered with `dir="auto"`.
- Never log diary content (no `console.*` in `src`). No network calls, analytics or external assets.
- Keep the runtime dependency count minimal (currently only `preact`).
- Before a commit: `npm run typecheck && npm test && npm run format:check && npm run build`.
- Release: bump `version` in `package.json` and `CACHE_VERSION` in `public/sw.js`; update `CHANGELOG.md`.

## End of every session

Update `PROJECT_STATUS.md`, `TASK_TRACKER.md`, `TEST_PLAN_AND_RESULTS.md`,
`DECISION_AND_APPROVAL_LOG.md`, `HANDOVER.md` and `CHANGELOG.md`.
