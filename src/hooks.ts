import { useEffect, useState } from 'preact/hooks';

/** Object URL for a photo Blob, revoked automatically when it changes or unmounts. */
export function usePhotoUrl(photo: Blob | undefined): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!photo) {
      setUrl(undefined);
      return;
    }
    const objectUrl = URL.createObjectURL(photo);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photo]);
  return url;
}

/**
 * Runs an async loader whenever `deps` change and returns its latest result.
 * Results of outdated calls are ignored.
 */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[]): T | undefined {
  const [value, setValue] = useState<T>();
  useEffect(() => {
    let active = true;
    load().then(
      (result) => {
        if (active) setValue(result);
      },
      () => {
        // Errors surface as "no data"; diary content is never logged (NFR-003).
      },
    );
    return () => {
      active = false;
    };
  }, deps);
  return value;
}

/** Current time, refreshed every minute (for the quick-add time chip). */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
