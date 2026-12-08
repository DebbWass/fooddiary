/**
 * Parses an optional number typed by the user. Accepts a comma as the decimal separator.
 * Empty input gives undefined; anything that is not a number gives NaN (rejected by validation).
 */
export function parseOptionalNumber(value: string): number | undefined {
  const trimmed = value.trim().replace(',', '.');
  if (!trimmed) return undefined;
  return /^\d*\.?\d+$|^\d+\.$/.test(trimmed) ? Number(trimmed) : NaN;
}

/** Shows a stored number in an input: "5.25", or "" when unset. */
export function numberInputValue(value: number | undefined): string {
  return value === undefined ? '' : String(value);
}
