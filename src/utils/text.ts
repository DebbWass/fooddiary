/** Hebrew niqqud and cantillation marks (U+0591–U+05C7). */
const HEBREW_MARKS = new RegExp('[\u0591-\u05C7]', 'g');

/** Lower-cases, strips Hebrew vowel marks and collapses whitespace for matching. */
export function normalizeForSearch(value: string): string {
  return value
    .normalize('NFC')
    .replace(HEBREW_MARKS, '')
    .toLocaleLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}
