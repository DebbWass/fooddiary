/**
 * Minimal promise-based IndexedDB access (see ADR-004).
 * All diary data lives in the "food-diary" database on this device only.
 */

export const DB_NAME = 'food-diary';
export const DB_VERSION = 2;
export const ENTRIES_STORE = 'entries';
export const SETTINGS_STORE = 'settings';
/** Added in version 2 (CR-003). */
export const ACTIVITIES_STORE = 'activities';
export const WEIGHTS_STORE = 'weights';

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(ENTRIES_STORE)) {
          const entries = db.createObjectStore(ENTRIES_STORE, { keyPath: 'id' });
          entries.createIndex('eatenAt', 'eatenAt');
        }
        if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
          db.createObjectStore(SETTINGS_STORE, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(ACTIVITIES_STORE)) {
          const activities = db.createObjectStore(ACTIVITIES_STORE, { keyPath: 'id' });
          activities.createIndex('doneAt', 'doneAt');
        }
        if (!db.objectStoreNames.contains(WEIGHTS_STORE)) {
          db.createObjectStore(WEIGHTS_STORE, { keyPath: 'date' });
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        // Allow future versions in another tab to upgrade.
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => {
        dbPromise = null;
        reject(request.error);
      };
    });
  }
  return dbPromise;
}

/** Closes the connection; used by tests to start from a clean database. */
export async function closeDb(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    db.close();
    dbPromise = null;
  }
}

export function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new DOMException('Transaction aborted', 'AbortError'));
  });
}
