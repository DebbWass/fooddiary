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

Empty day: a gentle message ("Nothing recorded for this day yet"), shown only when the day has no
meals, activities or weight.

When switched on in Settings (CR-003), below the meals:

```
│ 🏃 Physical activity   + Add activity │
│ ┌─────────────────────────┐ │
│ │ 07:30  45 min · 6.5 km  │ │  activity card (tap → activity dialog)
│ │ Run in the park         │ │
│ └─────────────────────────┘ │
│ ⚖ Weight          📈 Weight graph │
│ ┌─────────────────────────┐ │
│ │ 62.4 kg   note          │ │  or "+ Add weight" when none (tap → weight dialog)
│ └─────────────────────────┘ │
```

### Weight graph (CR-003)

Reached from "Weight graph" on the day screen (header shows a back arrow). Period buttons
(Month · 3 months · Year · All; default 3 months) and "Add weight". A plain line graph in the accent
colour with three horizontal guide lines (kg values) and the first/last date. Below it, the records,
newest first (date, kg, note); tapping one opens the weight dialog. No goals, BMI, trend arrows,
differences or judging colours (NFR-008).

### Calendar

Month title with previous/next month arrows and a "Today" button; 7-column grid (week starts on
Sunday in both languages); a small dot under days with entries; selected day highlighted; the
entries of the selected day are listed below the grid. Tapping an entry opens the editor.

### Search

Search field (auto-focused). Results grouped under date headings, newest first. Matching is
case-insensitive and ignores Hebrew niqqud.

### Settings

1. Language: עברית / English.
2. Meal types: list with a colour circle, rename (inline text field) and delete; "Add meal type" field.
   Tapping the circle opens a row of 8 colours below the type; choosing one closes it (CR-005).
3. More tracking: switches for "Physical activity" and "Weight" (off by default; off hides, never deletes).
4. Backup & data: "Download backup", "Restore from backup" (file picker), "Export as text".
5. Privacy note: "Your diary is stored only on this device."

### Entry editor (dialog)

Fields: text (required), date, time, meal type chips (with "none"), hunger before, fullness after,
note, photo (add / replace / remove). Buttons: Save, Cancel, Delete (with confirmation dialog).

### Activity dialog / weight dialog (CR-003)

Activity: "What did you do?" (free text, required), date, time, duration in minutes and distance in km
(both marked "Optional"; comma or dot accepted). Weight: kg (required), date, hint "One weight per day.
Saving again replaces it.", optional note. Both: Save, Cancel, and Delete with confirmation when editing.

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

### Meal-type colours (CR-005)

Each meal type has one colour from a calm palette; each colour has a stripe, a pale tag background and
a dark text tone, with separate light and dark-mode values (`app.css`, `[data-meal-color]`).

| Colour     | Stripe (light) | Default for |
| ---------- | -------------- | ----------- |
| honey      | `#D9A441`      | Breakfast   |
| sage       | `#6E9A72`      | Lunch       |
| lavender   | `#8B80C9`      | Dinner      |
| terracotta | `#C2643F`      | Snack       |
| sky        | `#5B93C7`      | —           |
| rose       | `#C9708F`      | —           |
| olive      | `#8F9A4A`      | —           |
| sand       | `#9A948A`      | —           |

- Entry card: 5px stripe on the inline-start edge; meal tag in the pale background with the dark text.
- Meal chips: a small dot in the colour; the chosen chip takes the pale background and a coloured border.
- PDF: the meal name as a rounded label in the light-mode colours.
- Colour is never the only signal: the meal name is always written.

## 5. Localization

- Strings live in `src/i18n/strings.ts` (one object per language, same keys — enforced by type and test).
- `<html lang dir>` is updated on language change; layout uses logical CSS properties
  (`margin-inline-start`, `inset-inline-end`, …) so it mirrors automatically.
- User text fields and entry text use `dir="auto"` so mixed Hebrew/English renders correctly.
- Dates and times use `Intl.DateTimeFormat` with `he-IL` / `en-US`; Hebrew uses 24-hour time.
- Default meal types are translated until the user renames them.
- Directional icons (previous/next arrows) are mirrored in RTL.
