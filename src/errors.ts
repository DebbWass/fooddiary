import { ValidationError } from './data/entries';
import type { StringKey } from './i18n/strings';

/** Maps an error to a localized, content-free message key (never exposes diary text). */
export function errorMessageKey(error: unknown): StringKey {
  if (error instanceof ValidationError) {
    switch (error.code) {
      case 'emptyText':
        return 'errorEmptyText';
      case 'textTooLong':
        return 'errorTextTooLong';
      case 'invalidDate':
        return 'errorInvalidDate';
      case 'emptyActivityText':
        return 'errorEmptyActivity';
      case 'invalidDuration':
        return 'errorInvalidDuration';
      case 'invalidDistance':
        return 'errorInvalidDistance';
      case 'invalidWeight':
        return 'errorInvalidWeight';
    }
  }
  return 'errorGeneric';
}
