import 'fake-indexeddb/auto';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/preact';
import { closeDb, DB_NAME } from '../src/data/db';
import { renderBlocksToPdf } from '../src/utils/pdfRender';

// jsdom has no canvas: the PDF pages are not drawn in tests. Tests read the blocks
// passed to the renderer instead (see tests/pdf-export.test.tsx).
vi.mock('../src/utils/pdfRender', () => ({
  renderBlocksToPdf: vi.fn(async () => new Blob(['%PDF-1.4'], { type: 'application/pdf' })),
}));

// Every test starts with an empty database and no cached settings.
afterEach(async () => {
  cleanup();
  vi.mocked(renderBlocksToPdf).mockClear();
  await closeDb();
  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onsuccess = request.onerror = request.onblocked = () => resolve();
  });
  if (typeof localStorage !== 'undefined') localStorage.clear();
});
