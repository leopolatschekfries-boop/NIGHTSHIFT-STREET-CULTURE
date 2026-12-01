import { validateSave, SaveError } from './SaveValidation';
import type { SaveData } from '../types';

const DB_NAME = 'nightshift';
const STORE = 'saves';
const MAIN = 'main';
const BACKUP = 'backup';

export interface SaveBackend {
  read(key: string): Promise<unknown>;
  /** Atomically writes main and rotates the previous main into backup. Resolves only when durable. */
  writeWithBackup(data: SaveData): Promise<void>;
  clear(): Promise<void>;
  readonly kind: 'indexeddb' | 'localstorage';
}

function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

export class IndexedDbBackend implements SaveBackend {
  readonly kind = 'indexeddb' as const;
  private dbPromise: Promise<IDBDatabase> | null = null;

  constructor(private factory: IDBFactory = indexedDB) {}

  private db(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = new Promise((resolve, reject) => {
        const open = this.factory.open(DB_NAME, 1);
        open.onupgradeneeded = () => {
          if (!open.result.objectStoreNames.contains(STORE)) open.result.createObjectStore(STORE);
        };
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
        open.onblocked = () => reject(new Error('IndexedDB blockiert'));
      });
    }
    return this.dbPromise;
  }

  async read(key: string): Promise<unknown> {
    const db = await this.db();
    return req(db.transaction(STORE, 'readonly').objectStore(STORE).get(key));
  }

  async writeWithBackup(data: SaveData): Promise<void> {
    const db = await this.db();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      const getPrev = store.get(MAIN);
      getPrev.onsuccess = () => {
        if (getPrev.result) store.put(getPrev.result, BACKUP);
        store.put(data, MAIN);
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Speichern fehlgeschlagen'));
      tx.onabort = () => reject(tx.error ?? new Error('Speichern abgebrochen'));
    });
  }

  async clear(): Promise<void> {
    const db = await this.db();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
}

/** Fallback for browsers without usable IndexedDB (e.g. some private modes). */
export class LocalStorageBackend implements SaveBackend {
  readonly kind = 'localstorage' as const;
  async read(key: string): Promise<unknown> {
    const raw = localStorage.getItem(`nightshift:${key}`);
    return raw ? JSON.parse(raw) : undefined;
  }
  async writeWithBackup(data: SaveData): Promise<void> {
    const prev = localStorage.getItem(`nightshift:${MAIN}`);
    if (prev) localStorage.setItem(`nightshift:${BACKUP}`, prev);
    localStorage.setItem(`nightshift:${MAIN}`, JSON.stringify(data)); // throws on quota errors
  }
  async clear(): Promise<void> {
    localStorage.removeItem(`nightshift:${MAIN}`);
    localStorage.removeItem(`nightshift:${BACKUP}`);
  }
}

export interface LoadResult {
  save: SaveData | null;
  source: 'main' | 'backup' | 'none';
  warning?: string;
}

export class SaveSystem {
  private writing: Promise<void> = Promise.resolve();
  private pending: SaveData | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(public backend: SaveBackend) {}

  static async create(): Promise<SaveSystem> {
    try {
      if (typeof indexedDB === 'undefined') throw new Error('no idb');
      const backend = new IndexedDbBackend();
      await backend.read(MAIN); // probe
      return new SaveSystem(backend);
    } catch {
      return new SaveSystem(new LocalStorageBackend());
    }
  }

  /** Loads main; falls back to backup if main is missing fields or corrupt. */
  async load(): Promise<LoadResult> {
    let mainError: string | undefined;
    try {
      const main = await this.backend.read(MAIN);
      if (main) return { save: validateSave(main), source: 'main' };
    } catch (e) {
      mainError = e instanceof SaveError ? e.message : 'Hauptspielstand konnte nicht gelesen werden.';
    }
    try {
      const backup = await this.backend.read(BACKUP);
      if (backup) {
        return { save: validateSave(backup), source: 'backup', warning: `Hauptspielstand beschädigt (${mainError ?? 'unbekannt'}). Backup wurde geladen.` };
      }
    } catch {
      /* fall through */
    }
    return { save: null, source: 'none', warning: mainError ? `Spielstand beschädigt: ${mainError} Neues Spiel gestartet.` : undefined };
  }

  /** Writes immediately (serialised with other writes). Rejects if the write failed. */
  async saveNow(save: SaveData): Promise<void> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.pending = null;
    const snapshot = structuredClone({ ...save, updatedAt: Date.now() });
    this.writing = this.writing.catch(() => undefined).then(() => this.backend.writeWithBackup(snapshot));
    return this.writing;
  }

  /** Debounced autosave for frequent small changes. */
  schedule(save: SaveData, onResult: (ok: boolean, err?: unknown) => void, delay = 400): void {
    this.pending = save;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      const data = this.pending;
      if (!data) return;
      this.saveNow(data).then(() => onResult(true), (err) => onResult(false, err));
    }, delay);
  }

  hasPending(): boolean {
    return this.pending !== null;
  }

  async reset(): Promise<void> {
    if (this.timer) clearTimeout(this.timer);
    this.pending = null;
    await this.writing.catch(() => undefined);
    await this.backend.clear();
  }
}
