/**
 * Penyimpanan lokal berbasis IndexedDB untuk seluruh data operasional AHA MATH LAB
 * (lisensi, log aktivitas, riwayat pemakaian lisensi, pesanan, pengguna, hak akses,
 * dan pengaturan tampilan) lengkap dengan antrian sinkronisasi latar belakang
 * otomatis ke Google Sheets (Apps Script).
 */

const DB_NAME = 'aha_math_lab_local_db';
const DB_VERSION = 1;
const STORE_SNAPSHOTS = 'snapshots';
const STORE_SYNC_QUEUE = 'sync_queue';
const STORE_META = 'meta';

export type LocalSnapshotKey =
  | 'licenses'
  | 'logs'
  | 'usageHistory'
  | 'users'
  | 'settings'
  | 'orders'
  | 'role_permissions'
  | 'site_config';

export type SyncTaskKind = 'push_snapshot' | 'save_site_config' | 'sync_vba_manifest';

export interface PendingSyncTask {
  id: string;
  kind: SyncTaskKind;
  dedupeKey: string;
  createdAt: string;
  updatedAt: string;
  attempts: number;
  lastError?: string;
}

export type BackgroundSyncPhase = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export type SettingsSyncPhase = 'idle' | 'syncing' | 'synced' | 'pending' | 'offline' | 'error';

export interface LocalSyncState {
  phase: BackgroundSyncPhase;
  isHydrated: boolean;
  pendingCount: number;
  lastSyncedAt: string;
  lastError: string;
  settingsPhase: SettingsSyncPhase;
  settingsLastSyncedAt: string;
  settingsLastError: string;
}

interface SnapshotRecord {
  key: LocalSnapshotKey;
  value: unknown;
  updatedAt: string;
}

interface MetaRecord {
  key: string;
  value: string;
}

const LEGACY_LOCALSTORAGE_MAP: Array<{ key: LocalSnapshotKey; storageKey: string }> = [
  { key: 'licenses', storageKey: 'aha_demo_licenses' },
  { key: 'logs', storageKey: 'aha_demo_logs' },
  { key: 'usageHistory', storageKey: 'aha_demo_usage_history' },
  { key: 'users', storageKey: 'aha_demo_users' },
  { key: 'settings', storageKey: 'aha_demo_settings' },
  { key: 'orders', storageKey: 'aha_orders_db' },
  { key: 'role_permissions', storageKey: 'aha_role_permissions' },
  { key: 'site_config', storageKey: 'aha_math_lab_site_config_v2' },
];

const snapshotsCache = new Map<LocalSnapshotKey, unknown>();
const queueCache = new Map<string, PendingSyncTask>();
const metaCache = new Map<string, string>();

let hydrationPromise: Promise<void> | null = null;
let hydrated = false;
let flushingPromise: Promise<{ flushed: number; failed: number }> | null = null;

let syncState: LocalSyncState = {
  phase: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'idle',
  isHydrated: false,
  pendingCount: 0,
  lastSyncedAt: '',
  lastError: '',
  settingsPhase: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'idle',
  settingsLastSyncedAt: '',
  settingsLastError: '',
};

type SyncStateListener = (state: LocalSyncState) => void;
const listeners = new Set<SyncStateListener>();

function emitSyncState(): void {
  const snapshot: LocalSyncState = { ...syncState };
  for (const listener of listeners) {
    try {
      listener(snapshot);
    } catch {
      // Abaikan error listener individual
    }
  }
}

export function subscribeLocalSyncState(listener: SyncStateListener): () => void {
  listeners.add(listener);
  listener({ ...syncState });
  return () => {
    listeners.delete(listener);
  };
}

export function getLocalSyncState(): LocalSyncState {
  return { ...syncState };
}

export function setLocalSyncState(patch: Partial<LocalSyncState>): void {
  syncState = {
    ...syncState,
    ...patch,
    pendingCount: patch.pendingCount !== undefined ? patch.pendingCount : queueCache.size,
  };
  emitSyncState();
}

export function isLocalIndexedDbHydrated(): boolean {
  return hydrated;
}

function isIndexedDbSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbSupported()) {
      reject(new Error('IndexedDB tidak tersedia.'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
        db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_SYNC_QUEUE)) {
        db.createObjectStore(STORE_SYNC_QUEUE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Gagal membuka IndexedDB lokal.'));
  });
}

async function idbGetAll<T>(storeName: string): Promise<T[]> {
  const db = await openDb();
  try {
    return await new Promise<T[]>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve((req.result as T[]) || []);
      req.onerror = () => reject(req.error || new Error(`Gagal membaca store ${storeName}.`));
    });
  } finally {
    db.close();
  }
}

async function idbPut<T>(storeName: string, record: T): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error(`Gagal menulis store ${storeName}.`));
    });
  } finally {
    db.close();
  }
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error(`Gagal menghapus dari ${storeName}.`));
    });
  } finally {
    db.close();
  }
}

/**
 * Muat seluruh snapshot lokal, metadata, dan antrian sinkronisasi dari IndexedDB
 * ke cache memori. Jika IndexedDB belum berisi data, lakukan migrasi otomatis
 * satu kali dari localStorage lama.
 */
export async function hydrateLocalIndexedDb(): Promise<void> {
  if (hydrated) return;
  if (hydrationPromise) return hydrationPromise;

  hydrationPromise = (async () => {
    if (!isIndexedDbSupported()) {
      hydrated = true;
      setLocalSyncState({ isHydrated: true });
      return;
    }

    try {
      const [snaps, queueRows, metaRows] = await Promise.all([
        idbGetAll<SnapshotRecord>(STORE_SNAPSHOTS),
        idbGetAll<PendingSyncTask>(STORE_SYNC_QUEUE),
        idbGetAll<MetaRecord>(STORE_META),
      ]);

      for (const row of snaps) {
        if (row && row.key) {
          snapshotsCache.set(row.key, row.value);
        }
      }
      for (const task of queueRows) {
        if (task && task.id) {
          queueCache.set(task.id, task);
        }
      }
      for (const m of metaRows) {
        if (m && m.key) {
          metaCache.set(m.key, m.value);
        }
      }

      // Migrasi otomatis satu kali dari localStorage lama jika snapshot belum ada di IndexedDB
      if (typeof window !== 'undefined') {
        const nowIso = new Date().toISOString();
        for (const entry of LEGACY_LOCALSTORAGE_MAP) {
          if (snapshotsCache.has(entry.key)) continue;
          try {
            const raw = window.localStorage.getItem(entry.storageKey);
            if (!raw) continue;
            const parsed = JSON.parse(raw) as unknown;
            snapshotsCache.set(entry.key, parsed);
            void idbPut<SnapshotRecord>(STORE_SNAPSHOTS, {
              key: entry.key,
              value: parsed,
              updatedAt: nowIso,
            }).catch(() => undefined);
          } catch {
            // Abaikan JSON rusak
          }
        }
        if (!metaCache.has('lastSyncedAt')) {
          const legacySync = window.localStorage.getItem('aha_last_sync_at') || '';
          if (legacySync) {
            metaCache.set('lastSyncedAt', legacySync);
            void idbPut<MetaRecord>(STORE_META, {
              key: 'lastSyncedAt',
              value: legacySync,
            }).catch(() => undefined);
          }
        }
      }
    } catch {
      // Tetap lanjutkan dengan cache memori / fallback localStorage bila mode privat memblokir IDB
    } finally {
      hydrated = true;
      const isOfflineNow = typeof navigator !== 'undefined' && !navigator.onLine;
      const savedSettingsSyncedAt = metaCache.get('settingsLastSyncedAt') || '';
      const hasPendingSettings = queueCache.has('save_site_config');
      const initialSettingsPhase: SettingsSyncPhase = isOfflineNow
        ? 'offline'
        : hasPendingSettings
        ? 'pending'
        : savedSettingsSyncedAt
        ? 'synced'
        : 'idle';
      setLocalSyncState({
        isHydrated: true,
        pendingCount: queueCache.size,
        lastSyncedAt: metaCache.get('lastSyncedAt') || '',
        phase: isOfflineNow ? 'offline' : 'idle',
        settingsPhase: initialSettingsPhase,
        settingsLastSyncedAt: savedSettingsSyncedAt,
      });
      hydrationPromise = null;
    }
  })();

  return hydrationPromise;
}

export function readSnapshot<T>(key: LocalSnapshotKey): T | null {
  if (snapshotsCache.has(key)) {
    return snapshotsCache.get(key) as T;
  }
  return null;
}

export function writeSnapshot<T>(key: LocalSnapshotKey, value: T): void {
  const nowIso = new Date().toISOString();
  snapshotsCache.set(key, value);
  if (isIndexedDbSupported()) {
    void idbPut<SnapshotRecord>(STORE_SNAPSHOTS, {
      key,
      value,
      updatedAt: nowIso,
    }).catch(() => undefined);
  }
}

export function removeSnapshot(key: LocalSnapshotKey): void {
  snapshotsCache.delete(key);
  if (isIndexedDbSupported()) {
    void idbDelete(STORE_SNAPSHOTS, key).catch(() => undefined);
  }
}

export function getSyncMeta(key: string): string {
  return metaCache.get(key) || '';
}

export function setSyncMeta(key: string, value: string): void {
  metaCache.set(key, value);
  if (key === 'lastSyncedAt') {
    setLocalSyncState({ lastSyncedAt: value });
  } else if (key === 'settingsLastSyncedAt') {
    setLocalSyncState({ settingsLastSyncedAt: value });
  }
  if (isIndexedDbSupported()) {
    void idbPut<MetaRecord>(STORE_META, { key, value }).catch(() => undefined);
  }
}

/**
 * Tambahkan tugas sinkronisasi tertunda ke IndexedDB.
 * Tugas dengan `dedupeKey` sama akan digabung agar tidak membanjiri Google Sheets.
 */
export function enqueueSyncTask(kind: SyncTaskKind, dedupeKey?: string): PendingSyncTask {
  const key = dedupeKey || kind;
  const nowIso = new Date().toISOString();
  const existing = queueCache.get(key);
  const task: PendingSyncTask = existing
    ? {
        ...existing,
        updatedAt: nowIso,
      }
    : {
        id: key,
        kind,
        dedupeKey: key,
        createdAt: nowIso,
        updatedAt: nowIso,
        attempts: 0,
      };

  queueCache.set(task.id, task);
  const isOfflineNow = typeof navigator !== 'undefined' && !navigator.onLine;
  setLocalSyncState({
    pendingCount: queueCache.size,
    phase: isOfflineNow ? 'offline' : syncState.phase,
    ...(kind === 'save_site_config'
      ? { settingsPhase: isOfflineNow ? 'offline' : 'pending' }
      : {}),
  });

  if (isIndexedDbSupported()) {
    void idbPut<PendingSyncTask>(STORE_SYNC_QUEUE, task).catch(() => undefined);
  }
  return task;
}

export function listPendingSyncTasks(): PendingSyncTask[] {
  return Array.from(queueCache.values()).sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  );
}

export function removeSyncTask(id: string): void {
  if (!queueCache.has(id)) return;
  queueCache.delete(id);
  setLocalSyncState({
    pendingCount: queueCache.size,
    ...(id === 'save_site_config' && syncState.settingsPhase === 'pending'
      ? { settingsPhase: syncState.settingsLastSyncedAt ? 'synced' : 'idle' }
      : {}),
  });
  if (isIndexedDbSupported()) {
    void idbDelete(STORE_SYNC_QUEUE, id).catch(() => undefined);
  }
}

/**
 * Eksekusi seluruh antrian sinkronisasi tertunda di latar belakang ke Google Sheets.
 * Jika suatu tugas gagal karena jaringan/timeout, tugas tetap disimpan di IndexedDB
 * agar dicoba ulang otomatis pada siklus sinkronisasi berikutnya.
 */
export async function flushSyncQueue(
  executor: (task: PendingSyncTask) => Promise<void>
): Promise<{ flushed: number; failed: number }> {
  if (flushingPromise) return flushingPromise;
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    setLocalSyncState({ phase: 'offline' });
    return { flushed: 0, failed: 0 };
  }

  const tasks = listPendingSyncTasks();
  if (tasks.length === 0) {
    return { flushed: 0, failed: 0 };
  }

  flushingPromise = (async () => {
    let flushed = 0;
    let failed = 0;
    setLocalSyncState({ phase: 'syncing', lastError: '' });

    for (const task of tasks) {
      try {
        await executor(task);
        removeSyncTask(task.id);
        flushed += 1;
      } catch (err) {
        failed += 1;
        const msg = err instanceof Error ? err.message : 'Gagal sinkronisasi ke Google Sheets.';
        const updatedTask: PendingSyncTask = {
          ...task,
          attempts: task.attempts + 1,
          updatedAt: new Date().toISOString(),
          lastError: msg,
        };
        queueCache.set(task.id, updatedTask);
        if (isIndexedDbSupported()) {
          void idbPut<PendingSyncTask>(STORE_SYNC_QUEUE, updatedTask).catch(() => undefined);
        }
        setLocalSyncState({ phase: 'error', lastError: msg, pendingCount: queueCache.size });
      }
    }

    if (failed === 0 && flushed > 0) {
      setLocalSyncState({ phase: 'synced', lastError: '', pendingCount: queueCache.size });
    }
    return { flushed, failed };
  })();

  try {
    return await flushingPromise;
  } finally {
    flushingPromise = null;
  }
}

export function getLocalDbCounts(): Record<string, number> {
  const countArr = (k: LocalSnapshotKey) => {
    const v = snapshotsCache.get(k);
    return Array.isArray(v) ? v.length : v ? 1 : 0;
  };
  return {
    licenses: countArr('licenses'),
    logs: countArr('logs'),
    usageHistory: countArr('usageHistory'),
    orders: countArr('orders'),
    pendingQueue: queueCache.size,
  };
}

// Mulai hidrasi ringan otomatis saat modul dimuat di browser
if (typeof window !== 'undefined') {
  void hydrateLocalIndexedDb();
}
