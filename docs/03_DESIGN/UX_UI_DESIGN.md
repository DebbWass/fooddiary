# UX / UI Design

Status: **Approved** 2026-12-06 (main-screen sketch and calendar screen sketch approved in chat).

## 1. Principles

- One step to record: open → type → Enter.
- Everything beyond the text is optional and folded away.
- Calm, neutral language. No numbers that judge, no colors that signal "good" or "bad".
- Same layout in Hebrew (RTL) and English (LTR), mirrored using CSS logical properties.

## 2. Navigation

A single-page app with four views. The header is always visible.

| View     | Reached from                                   | Purpose                                              |
| -------- | ---------------------------------------------- | ---------------------------------------------------- |
| Day      | App start; back button in other views          | Quick add + entries of one day (FR-001/004)          |
| Calendar | Calendar icon in header; tapping the day title | Month grid + entries of selected date (FR-004)       |
| Search   | Search icon in header                          | Free-text search (FR-006)                            |
| Settings | Gear icon in header                            | Language, meal types, backup/export (FR-003/007/008) |

The entry editor is a modal dialog opened by tapping an entry (from Day, Calendar or Search).

## 3. Screens

### Day (main)

```
┌─────────────────────────────┐
│ Food Diary        📅 🔍 ⚙   │  header
├─────────────────────────────┤
│ ┌───────────────────────┐ ➤ │  quick add (textarea, dir=auto)
│ │ What did you eat?      │   │
│ └───────────────────────┘   │
│ 🕐 14:32  [Lunch]  + Details │  time chip · suggested meal · details toggle
│  (details: meal chips, hunger 1–5, fullness 1–5, note, photo)
├─────────────────────────────┤
│  ‹   Sunday, 6 December   ›  │  day navigation (+ "Today" when not today)
│ ┌─────────────────────────┐ │
│ │ 13:05 · Lunch           │ │  entry card (tap → editor)
│ │ Tuna salad              │ │
│ │ Hunger ●●●○○ Full ●●●●○ │ │
│ └─────────────────────────┘ │
└─────────────────────────────┘
```

Empty day: a gentle message ("Nothing recorded for this day yet").

### Calendar

Month title with previous/next month arrows and a "Today" button; 7-column grid (week starts on
Sunday in both languages); a small dot under days with entries; selected day highlighted; the
entries of the selected day are listed below the grid. Tapping an entry opens the editor.

### Search

Search field (auto-focused). Results grouped under date headings, newest first. Matching is
case-insensitive and ignores Hebrew niqqud.

### Settings

1. Language: עברית / English.
2. Meal types: list with rename (inline text field) and delete; "Add meal type" field.
3. Backup & data: "Download backup", "Restore from backup" (file picker), "Export as text".
4. Privacy note: "Your diary is stored only on this device."

### Entry editor (dialog)

Fields: text (required), date, time, meal type chips (with "none"), hunger before, fullness after,
note, photo (add / replace / remove). Buttons: Save, Cancel, Delete (with confirmation dialog).

## 4. Visual design

| Token          | Light     | Dark      |
| -------------- | --------- | --------- |
| Background     | `#F7F4EE` | `#1C1D1A` |
| Surface (card) | `#FFFFFF` | `#262723` |
| Accent         | `#5E8366` | `#8DB394` |
| Text           | `#2E2E2A` | `#ECEAE4` |
| Muted text     | `#6B6A63` | `#A9A79F` |
| Border         | `#E4DFD5` | `#3A3B36` |

- System font stack (no web fonts → privacy and speed); 16px base, generous line height.
- Rounded cards (14px radius), soft borders rather than heavy shadows.
- Touch targets ≥ 44px. Visible focus ring in the accent color.
- Dark mode via `prefers-color-scheme`; reduced motion respected.

## 5. Localization

- Strings live in `src/i18n/strings.ts` (one object per language, same keys — enforced by type and test).
- `<html lang dir>` is updated on language change; layout uses logical CSS properties
  (`margin-inline-start`, `inset-inline-end`, …) so it mirrors automatically.
- User text fields and entry text use `dir="auto"` so mixed Hebrew/English renders correctly.
- Dates and times use `Intl.DateTimeFormat` with `he-IL` / `en-US`; Hebrew uses 24-hour time.
- Default meal types are translated until the user renames them.
- Directional icons (previous/next arrows) are mirrored in RTL.
