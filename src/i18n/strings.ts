/**
 * All user-facing strings. Every language must define exactly the same keys
 * (enforced by the type below and by tests/i18n.test.ts).
 * Placeholders use {name} syntax.
 */

const en = {
  appTitle: 'Food Diary',

  // Navigation
  navCalendar: 'Calendar',
  navSearch: 'Search',
  navSettings: 'Settings',
  navBack: 'Back to diary',

  // Quick add
  quickAddLabel: 'What did you eat?',
  quickAddPlaceholder: 'What did you eat?',
  quickAddSave: 'Save entry',
  detailsShow: 'Details',
  detailsHide: 'Hide details',
  timeLabel: 'Time',
  dateLabel: 'Date',

  // Entry fields
  mealTypeLabel: 'Meal',
  mealTypeNone: 'None',
  hungerBefore: 'Hunger before',
  fullnessAfter: 'Fullness after',
  scaleLow: 'A little',
  scaleHigh: 'Very',
  scaleValue: '{value} of 5',
  scaleClear: 'Clear',
  noteLabel: 'Note / feeling',
  notePlaceholder: 'How did you feel? Where were you?',
  photoLabel: 'Photo',
  photoAdd: 'Add photo',
  photoReplace: 'Replace photo',
  photoRemove: 'Remove photo',
  photoAlt: 'Photo of the food',
  entryTextLabel: 'What did you eat',

  // Day view
  today: 'Today',
  yesterday: 'Yesterday',
  previousDay: 'Previous day',
  nextDay: 'Next day',
  goToToday: 'Today',
  openCalendar: 'Open calendar',
  emptyDay: 'Nothing recorded for this day yet.',

  // Calendar view
  calendarTitle: 'Calendar',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  dayHasEntries: 'has entries',
  showDay: 'Show this day in the diary',

  // Search view
  searchTitle: 'Search',
  searchPlaceholder: 'Search your diary',
  searchHint: 'Type a word to search your entries.',
  searchNoResults: 'No entries found for “{query}”.',
  searchResultCount: '{count} entries found',
  searchResultOne: '1 entry found',

  // Editor
  editorTitle: 'Edit entry',
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  close: 'Close',
  confirmDeleteTitle: 'Delete this entry?',
  confirmDeleteBody: 'This cannot be undone.',

  // Settings
  settingsTitle: 'Settings',
  languageLabel: 'Language',
  languageHebrew: 'עברית',
  languageEnglish: 'English',
  mealTypesTitle: 'Meal types',
  mealTypesHint: 'These appear as choices when you add an entry.',
  mealTypeNameLabel: 'Meal type name',
  mealTypeAdd: 'Add',
  mealTypeNewPlaceholder: 'New meal type',
  mealTypeDelete: 'Delete “{name}”',
  dataTitle: 'Backup & data',
  dataHint:
    'Your diary is stored only on this device. Download a backup from time to time to keep it safe.',
  backupDownload: 'Download backup',
  backupRestore: 'Restore from backup',
  restoreHint: 'Restoring adds the entries from the file. Nothing is deleted.',
  exportText: 'Export as text',
  restoreDone: '{count} entries restored.',
  restoreError: 'This file could not be read as a Food Diary backup. Nothing was changed.',
  aboutTitle: 'About',
  aboutText: 'A personal food diary for awareness. No accounts, no tracking, no judgment.',

  // Default meal types
  mealBreakfast: 'Breakfast',
  mealLunch: 'Lunch',
  mealDinner: 'Dinner',
  mealSnack: 'Snack',

  // Feedback
  saved: 'Saved',
  deleted: 'Deleted',
  errorGeneric: 'Something went wrong. Please try again.',
  errorEmptyText: 'Please write what you ate.',
  errorTextTooLong: 'The text is too long.',
  errorInvalidDate: 'The date or time is not valid.',
  errorPhoto: 'The photo could not be added.',

  // PDF export
  pdfTitle: 'Export to PDF',
  pdfHint: 'A print window will open. To save a file, choose the Save as PDF option.',
  pdfRangeLabel: 'Which entries',
  pdfRangeAll: 'All entries',
  pdfRangeDates: 'Date range',
  pdfFrom: 'From',
  pdfTo: 'To',
  pdfExport: 'Create PDF',
  pdfNoEntries: 'There are no entries in this date range.',
  pdfNoEntriesAll: 'There are no entries to export yet.',
  pdfMissingDates: 'Please choose both dates.',
  pdfInvalidRange: 'The start date is after the end date.',
  pdfRangeText: '{from} – {to}',
  pdfEntryCount: '{count} entries',
  pdfEntryOne: '1 entry',
  pdfCreatedOn: 'Created on {date}',

  // Text export
  exportHunger: 'Hunger before: {value}/5',
  exportFullness: 'Fullness after: {value}/5',
  exportNote: 'Note: {note}',
  exportPhoto: '[photo]',
};

export type StringKey = keyof typeof en;
export type Strings = Record<StringKey, string>;

const he: Strings = {
  appTitle: 'יומן אוכל',

  navCalendar: 'לוח שנה',
  navSearch: 'חיפוש',
  navSettings: 'הגדרות',
  navBack: 'חזרה ליומן',

  quickAddLabel: 'מה אכלת?',
  quickAddPlaceholder: 'מה אכלת?',
  quickAddSave: 'שמירת רשומה',
  detailsShow: 'פרטים',
  detailsHide: 'הסתרת פרטים',
  timeLabel: 'שעה',
  dateLabel: 'תאריך',

  mealTypeLabel: 'ארוחה',
  mealTypeNone: 'ללא',
  hungerBefore: 'רעב לפני',
  fullnessAfter: 'שובע אחרי',
  scaleLow: 'מעט',
  scaleHigh: 'מאוד',
  scaleValue: '{value} מתוך 5',
  scaleClear: 'ניקוי',
  noteLabel: 'הערה / תחושה',
  notePlaceholder: 'איך הרגשת? איפה היית?',
  photoLabel: 'תמונה',
  photoAdd: 'הוספת תמונה',
  photoReplace: 'החלפת תמונה',
  photoRemove: 'הסרת תמונה',
  photoAlt: 'תמונה של האוכל',
  entryTextLabel: 'מה אכלת',

  today: 'היום',
  yesterday: 'אתמול',
  previousDay: 'היום הקודם',
  nextDay: 'היום הבא',
  goToToday: 'להיום',
  openCalendar: 'פתיחת לוח השנה',
  emptyDay: 'עדיין לא נרשם דבר ביום הזה.',

  calendarTitle: 'לוח שנה',
  previousMonth: 'החודש הקודם',
  nextMonth: 'החודש הבא',
  dayHasEntries: 'יש רשומות',
  showDay: 'הצגת היום ביומן',

  searchTitle: 'חיפוש',
  searchPlaceholder: 'חיפוש ביומן',
  searchHint: 'אפשר להקליד מילה כדי לחפש ברשומות.',
  searchNoResults: 'לא נמצאו רשומות עבור „{query}”.',
  searchResultCount: 'נמצאו {count} רשומות',
  searchResultOne: 'נמצאה רשומה אחת',

  editorTitle: 'עריכת רשומה',
  save: 'שמירה',
  cancel: 'ביטול',
  delete: 'מחיקה',
  close: 'סגירה',
  confirmDeleteTitle: 'למחוק את הרשומה?',
  confirmDeleteBody: 'אי אפשר לבטל את הפעולה הזו.',

  settingsTitle: 'הגדרות',
  languageLabel: 'שפה',
  languageHebrew: 'עברית',
  languageEnglish: 'English',
  mealTypesTitle: 'סוגי ארוחות',
  mealTypesHint: 'הסוגים האלה מוצגים לבחירה בהוספת רשומה.',
  mealTypeNameLabel: 'שם סוג הארוחה',
  mealTypeAdd: 'הוספה',
  mealTypeNewPlaceholder: 'סוג ארוחה חדש',
  mealTypeDelete: 'מחיקת „{name}”',
  dataTitle: 'גיבוי ונתונים',
  dataHint: 'היומן שמור רק במכשיר הזה. כדאי להוריד גיבוי מדי פעם כדי לשמור עליו.',
  backupDownload: 'הורדת קובץ גיבוי',
  backupRestore: 'שחזור מגיבוי',
  restoreHint: 'השחזור מוסיף את הרשומות מהקובץ. שום דבר לא נמחק.',
  exportText: 'ייצוא כטקסט',
  restoreDone: 'שוחזרו {count} רשומות.',
  restoreError: 'לא ניתן לקרוא את הקובץ כגיבוי של יומן האוכל. לא בוצע שום שינוי.',
  aboutTitle: 'אודות',
  aboutText: 'יומן אוכל אישי למודעות. בלי חשבונות, בלי מעקב, בלי שיפוטיות.',

  mealBreakfast: 'ארוחת בוקר',
  mealLunch: 'ארוחת צהריים',
  mealDinner: 'ארוחת ערב',
  mealSnack: 'נשנוש',

  saved: 'נשמר',
  deleted: 'נמחק',
  errorGeneric: 'משהו השתבש. אפשר לנסות שוב.',
  errorEmptyText: 'צריך לכתוב מה אכלת.',
  errorTextTooLong: 'הטקסט ארוך מדי.',
  errorInvalidDate: 'התאריך או השעה אינם תקינים.',
  errorPhoto: 'לא ניתן להוסיף את התמונה.',

  pdfTitle: 'ייצוא ל-PDF',
  pdfHint: 'ייפתח חלון הדפסה. כדי לשמור קובץ, יש לבחור באפשרות שמירה כ-PDF.',
  pdfRangeLabel: 'אילו רשומות',
  pdfRangeAll: 'כל הרשומות',
  pdfRangeDates: 'טווח תאריכים',
  pdfFrom: 'מתאריך',
  pdfTo: 'עד תאריך',
  pdfExport: 'יצירת PDF',
  pdfNoEntries: 'אין רשומות בטווח התאריכים הזה.',
  pdfNoEntriesAll: 'עדיין אין רשומות לייצוא.',
  pdfMissingDates: 'יש לבחור את שני התאריכים.',
  pdfInvalidRange: 'תאריך ההתחלה מאוחר מתאריך הסיום.',
  pdfRangeText: '{from} – {to}',
  pdfEntryCount: '{count} רשומות',
  pdfEntryOne: 'רשומה אחת',
  pdfCreatedOn: 'הופק בתאריך {date}',

  exportHunger: 'רעב לפני: {value}/5',
  exportFullness: 'שובע אחרי: {value}/5',
  exportNote: 'הערה: {note}',
  exportPhoto: '[תמונה]',
};

export const STRINGS: Record<'he' | 'en', Strings> = { he, en };
