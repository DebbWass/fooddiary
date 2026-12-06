import 'fake-indexeddb/auto';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/preact';
import { closeDb, DB_NAME } from '../src/data/db';

// Every test starts with an empty database and no cached settings.
afterEach(async () => {
  cleanup();
  await closeDb();
  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase(DB_NAME);
    request.onsuccess = request.onerror = request.onblocked = () => resolve();
  });
  if (typeof localStorage !== 'undefined') localStorage.clear();
});
