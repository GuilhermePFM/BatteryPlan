// The price file chosen on the run form, kept across the sign-in redirect.
// sessionStorage holds text only and a few MB at most, so the file itself goes
// to IndexedDB; a mark in sessionStorage ties it to this tab, as the rest of the
// draft is, so another tab or a later visit does not pick it up.

const DB_NAME = "batteryplan";
const STORE = "draft";
const KEY = "prices";
const MARK = "batteryplan:draft-file";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, act: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = act(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

/** Keeps the file for this tab, or forgets it when null. Failures are silent: the form still works. */
export async function saveDraftFile(file: File | null): Promise<void> {
  try {
    if (!file) {
      sessionStorage.removeItem(MARK);
      await run("readwrite", (store) => store.delete(KEY));
      return;
    }
    await run("readwrite", (store) => store.put(file, KEY));
    sessionStorage.setItem(MARK, "1");
  } catch {
    // storage may be unavailable or full
  }
}

/** The file this tab kept, or null. */
export async function readDraftFile(): Promise<File | null> {
  try {
    if (!sessionStorage.getItem(MARK)) return null;
    const stored = await run<unknown>("readonly", (store) => store.get(KEY));
    return stored instanceof File ? stored : null;
  } catch {
    return null;
  }
}
