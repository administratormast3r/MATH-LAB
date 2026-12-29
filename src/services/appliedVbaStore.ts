/**
 * Penyimpanan kode VBA hasil "Generate Code VBA" per Modul Induk.
 * Menggunakan IndexedDB (bebas batas 5MB localStorage) dengan cache memori sinkron
 * untuk performa cepat, migrasi otomatis dari localStorage lama, serta sinkronisasi
 * ke Google Sheets (melalui Google Apps Script) agar konsisten di semua perangkat admin.
 */

const LEGACY_STORAGE_KEY = 'aha_math_lab_applied_vba_v1';
const DB_NAME = 'aha_math_lab_applied_vba_db';
const STORE_NAME = 'vba_modules';
const DB_VERSION = 1;
const UPDATE_EVENT = 'aha-applied-vba-updated';

const SHEETS_MANIFEST_KEY = 'vba_applied_manifest_json';

export interface AppliedVbaRecord {
  moduleId: string;
  moduleCode: string;
  canonicalName: string;
  moduleTitle: string;
  subTabCount: number;
  subTabsSpec: string;
  expectedPrefixes: string;
  vbaCode: string;
  xlsmVbaCode: string;
  appliedAt: string;
  appVersion: string;
  syncedToSheets?: boolean;
  syncedAt?: string;
}

export interface AppliedVbaManifestItem {
  moduleId: string;
  moduleCode: string;
  canonicalName: string;
  moduleTitle: string;
  subTabCount: number;
  subTabsSpec: string;
  expectedPrefixes: string;
  appliedAt: string;
  appVersion: string;
}

type AppliedVbaMap = Record<string, AppliedVbaRecord>;

// Cache memori sinkron agar generator Excel/VBS dapat membaca seketika tanpa menunggu IDB
let memoryCache: AppliedVbaMap = {};
let hydrationPromise: Promise<AppliedVbaMap> | null = null;
let isHydrated = false;

function emitUpdate(): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
  } catch {
    // Abaikan di luar browser
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'moduleId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Gagal membuka IndexedDB VBA.'));
  });
}

async function idbPutRecord(record: AppliedVbaRecord): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Gagal menyimpan VBA ke IndexedDB.'));
  });
  db.close();
}

async function idbDeleteRecord(moduleId: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(moduleId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Gagal menghapus VBA dari IndexedDB.'));
  });
  db.close();
}

async function idbGetAllRecords(): Promise<AppliedVbaRecord[]> {
  const db = await openDb();
  const rows = await new Promise<AppliedVbaRecord[]>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve((req.result as AppliedVbaRecord[]) || []);
    req.onerror = () => reject(req.error || new Error('Gagal membaca VBA dari IndexedDB.'));
  });
  db.close();
  return rows;
}

function readLegacyLocalStorage(): AppliedVbaMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as AppliedVbaMap) : {};
  } catch {
    return {};
  }
}

function clearLegacyLocalStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // abaikan
  }
}

const UNSAFE_LEGACY_VBA_PATTERN = /mshta\.exe|WScript\.Shell|aha_mathlab_gate\.hta|HTA:APPLICATION|ActiveXObject|CARD_UNBLOCK_WARN|InputBox\(|VBA\.UserForms\.Add/i;

function isOutdatedGateVba(code: string): boolean {
  if (!code || !code.includes('BangunGerbangAkses')) return false;
  return (
    !code.includes('CalibrateGateColumns') ||
    !code.includes('[Black]') ||
    !code.includes('DisplayFormulaBar') ||
    !code.includes('AHA_UNBLOCK_SHEET') ||
    !code.includes('EnsureAdminPwdBox')
  );
}

function isUnsafeLegacyVbaRecord(record: AppliedVbaRecord | null | undefined): boolean {
  if (!record) return false;
  return (
    UNSAFE_LEGACY_VBA_PATTERN.test(record.vbaCode || '') ||
    UNSAFE_LEGACY_VBA_PATTERN.test(record.xlsmVbaCode || '') ||
    isOutdatedGateVba(record.xlsmVbaCode || '') ||
    isOutdatedGateVba(record.vbaCode || '')
  );
}

/**
 * Muat seluruh record VBA tersimpan dari IndexedDB ke cache memori.
 * Sekaligus memigrasikan data lama dari localStorage bila ada dan menghapus
 * otomatis cache VBA lama yang masih mengandung kode HTA/WScript.Shell.
 */
export async function hydrateAppliedVbaCache(): Promise<AppliedVbaRecord[]> {
  if (hydrationPromise) {
    const map = await hydrationPromise;
    return Object.values(map).sort((a, b) =>
      (b.appliedAt || '').localeCompare(a.appliedAt || '')
    );
  }

  hydrationPromise = (async () => {
    const nextMap: AppliedVbaMap = {};
    try {
      const existingRows = await idbGetAllRecords();
      for (const row of existingRows) {
        if (!row || !row.moduleId) continue;
        if (isUnsafeLegacyVbaRecord(row)) {
          void idbDeleteRecord(row.moduleId).catch(() => undefined);
          continue;
        }
        nextMap[row.moduleId] = row;
      }

      // Migrasi otomatis satu kali dari localStorage lama
      const legacy = readLegacyLocalStorage();
      const legacyKeys = Object.keys(legacy);
      if (legacyKeys.length > 0) {
        for (const k of legacyKeys) {
          const item = legacy[k];
          if (item && item.moduleId && !nextMap[item.moduleId]) {
            nextMap[item.moduleId] = item;
            await idbPutRecord(item);
          }
        }
        clearLegacyLocalStorage();
      }
    } catch {
      // Fallback ke localStorage bila IndexedDB diblokir browser (mode privat ketat)
      const legacy = readLegacyLocalStorage();
      Object.assign(nextMap, legacy);
    }

    memoryCache = { ...memoryCache, ...nextMap };
    isHydrated = true;
    emitUpdate();
    return memoryCache;
  })();

  try {
    const finalMap = await hydrationPromise;
    return Object.values(finalMap).sort((a, b) =>
      (b.appliedAt || '').localeCompare(a.appliedAt || '')
    );
  } finally {
    hydrationPromise = null;
  }
}

// Mulai hidrasi ringan saat modul dimuat di browser
if (typeof window !== 'undefined') {
  void hydrateAppliedVbaCache();
}

export function subscribeAppliedVba(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const handler = () => callback();
  window.addEventListener(UPDATE_EVENT, handler);
  return () => window.removeEventListener(UPDATE_EVENT, handler);
}

export function saveAppliedVba(record: AppliedVbaRecord): void {
  memoryCache[record.moduleId] = record;
  emitUpdate();

  void idbPutRecord(record).catch(() => {
    // Fallback aman bila IDB gagal
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(memoryCache));
      } catch {
        // abaikan quota
      }
    }
  });
}

export function getAppliedVba(moduleId: string): AppliedVbaRecord | null {
  if (!isHydrated && typeof window !== 'undefined') {
    const legacy = readLegacyLocalStorage();
    if (legacy[moduleId] && !memoryCache[moduleId] && !isUnsafeLegacyVbaRecord(legacy[moduleId])) {
      memoryCache[moduleId] = legacy[moduleId];
    }
  }
  const found = memoryCache[moduleId] || null;
  if (found && isUnsafeLegacyVbaRecord(found)) {
    deleteAppliedVba(moduleId);
    return null;
  }
  return found;
}

export function listAppliedVbaRecords(): AppliedVbaRecord[] {
  return Object.values(memoryCache).sort((a, b) =>
    (b.appliedAt || '').localeCompare(a.appliedAt || '')
  );
}

export function deleteAppliedVba(moduleId: string): void {
  if (!(moduleId in memoryCache)) return;
  delete memoryCache[moduleId];
  emitUpdate();

  void idbDeleteRecord(moduleId).catch(() => {
    // abaikan error IDB
  });
}

export function buildAppliedVbaManifest(): AppliedVbaManifestItem[] {
  return listAppliedVbaRecords().map((r) => ({
    moduleId: r.moduleId,
    moduleCode: r.moduleCode,
    canonicalName: r.canonicalName,
    moduleTitle: r.moduleTitle,
    subTabCount: r.subTabCount,
    subTabsSpec: r.subTabsSpec,
    expectedPrefixes: r.expectedPrefixes,
    appliedAt: r.appliedAt,
    appVersion: r.appVersion,
  }));
}

/**
 * Sinkronkan metadata & status kode VBA tersimpan ke Google Sheets (tab Pengaturan)
 * menggunakan endpoint Apps Script `save_settings` sehingga lintas perangkat admin
 * dapat mengetahui versi sub-modul VBA aktif yang terakhir diterapkan.
 */
export async function syncAppliedVbaManifestToSheets(
  gasUrl: string
): Promise<{ success: boolean; message: string; syncedCount: number }> {
  const cleanUrl = (gasUrl || '').trim();
  if (!cleanUrl) {
    return {
      success: false,
      message: 'URL Google Apps Script belum diatur.',
      syncedCount: 0,
    };
  }

  const records = listAppliedVbaRecords();
  const manifest = buildAppliedVbaManifest();
  const nowIso = new Date().toISOString();

  try {
    const resp = await fetch(cleanUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'save_settings',
        settings: {
          [SHEETS_MANIFEST_KEY]: JSON.stringify(manifest),
          vba_manifest_updated_at: nowIso,
        },
      }),
    });

    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }

    const updated = records.map((r) => ({
      ...r,
      syncedToSheets: true,
      syncedAt: nowIso,
    }));
    for (const r of updated) {
      memoryCache[r.moduleId] = r;
      void idbPutRecord(r).catch(() => undefined);
    }
    emitUpdate();

    return {
      success: true,
      message: `${manifest.length} manifest VBA tersinkronisasi ke Google Sheets.`,
      syncedCount: manifest.length,
    };
  } catch (err) {
    return {
      success: false,
      message:
        err instanceof Error
          ? `Gagal sinkron VBA ke Google Sheets: ${err.message}`
          : 'Gagal sinkron manifest VBA ke Google Sheets.',
      syncedCount: 0,
    };
  }
}

/**
 * Tarik manifest VBA aktif dari Google Sheets untuk mendeteksi pembaruan yang
 * diterapkan oleh admin lain di perangkat berbeda.
 */
export async function pullAppliedVbaManifestFromSheets(
  gasUrl: string
): Promise<{ success: boolean; remoteItems: AppliedVbaManifestItem[]; message: string }> {
  const cleanUrl = (gasUrl || '').trim();
  if (!cleanUrl) {
    return { success: false, remoteItems: [], message: 'URL GAS belum diatur.' };
  }

  try {
    const sep = cleanUrl.includes('?') ? '&' : '?';
    const resp = await fetch(`${cleanUrl}${sep}action=get_settings&t=${Date.now()}`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = (await resp.json()) as {
      settings?: Record<string, string>;
      data?: { settings?: Record<string, string> };
    };
    const settingsMap = data.settings || data.data?.settings || {};
    const raw = settingsMap[SHEETS_MANIFEST_KEY];
    if (!raw) {
      return { success: true, remoteItems: [], message: 'Belum ada manifest VBA di Google Sheets.' };
    }
    const parsed = JSON.parse(raw) as unknown;
    const items = Array.isArray(parsed) ? (parsed as AppliedVbaManifestItem[]) : [];
    return {
      success: true,
      remoteItems: items,
      message: `${items.length} manifest VBA ditemukan di Google Sheets.`,
    };
  } catch (err) {
    return {
      success: false,
      remoteItems: [],
      message:
        err instanceof Error
          ? `Gagal membaca manifest VBA dari Google Sheets: ${err.message}`
          : 'Gagal membaca manifest VBA dari Google Sheets.',
    };
  }
}

/**
 * Menyelaraskan konstanta sesi dinamis (lisensi pembeli, klien, tanggal kadaluarsa,
 * mode admin langsung, URL GAS, dan password admin) ke dalam kode VBA tersimpan
 * agar hasil Generate Code VBA selalu ikut masuk ke file Excel yang diunduh maupun dikirim.
 */
export function patchAppliedVbaConstants(
  vbaCode: string,
  overrides: {
    gasUrl?: string;
    licenseKey?: string;
    clientName?: string;
    expiredDate?: string;
    adminDirectMode?: boolean;
    adminPassword?: string;
    appVersion?: string;
    isCustomTemplate?: boolean;
    subTabsSpec?: string;
    expectedPrefixes?: string;
  }
): string {
  const esc = (s: string) => s.replace(/"/g, '""').replace(/\r?\n/g, ' ');
  let out = vbaCode;

  const replaceConst = (name: string, literal: string) => {
    const re = new RegExp(
      `(^|\\n)(Private|Public)\\s+Const\\s+${name}\\s+As\\s+String\\s*=\\s*"[^"]*"`,
      'm'
    );
    if (re.test(out)) {
      out = out.replace(re, `$1$2 Const ${name} As String = "${literal}"`);
    }
  };

  if (overrides.gasUrl !== undefined) {
    replaceConst('AHA_GAS_URL', esc(overrides.gasUrl));
  }
  if (overrides.licenseKey !== undefined) {
    replaceConst('AHA_DEFAULT_LICENSE_KEY', esc(overrides.licenseKey));
  }
  if (overrides.clientName !== undefined) {
    replaceConst('AHA_DEFAULT_CLIENT_NAME', esc(overrides.clientName));
  }
  if (overrides.expiredDate !== undefined) {
    replaceConst('AHA_DEFAULT_EXPIRED_DATE', esc(overrides.expiredDate));
  }
  if (overrides.adminPassword !== undefined) {
    replaceConst('AHA_PROTECT_PASSWORD', esc(overrides.adminPassword));
  }
  if (overrides.appVersion !== undefined) {
    replaceConst('AHA_APP_VERSION', esc(overrides.appVersion));
  }
  if (overrides.subTabsSpec !== undefined) {
    replaceConst('AHA_DEFAULT_SUB_TABS', esc(overrides.subTabsSpec));
  }
  if (overrides.expectedPrefixes !== undefined) {
    replaceConst('AHA_EXPECTED_PREFIXES', esc(overrides.expectedPrefixes));
  }
  if (overrides.adminDirectMode !== undefined) {
    out = out.replace(
      /(^|\n)(Private|Public)\s+Const\s+AHA_DIRECT_ADMIN_MODE\s+As\s+Boolean\s*=\s*(True|False)/m,
      `$1$2 Const AHA_DIRECT_ADMIN_MODE As Boolean = ${overrides.adminDirectMode ? 'True' : 'False'}`
    );
  }
  if (overrides.isCustomTemplate !== undefined) {
    out = out.replace(
      /(^|\n)(Private|Public)\s+Const\s+AHA_IS_CUSTOM_TEMPLATE\s+As\s+Boolean\s*=\s*(True|False)/m,
      `$1$2 Const AHA_IS_CUSTOM_TEMPLATE As Boolean = ${overrides.isCustomTemplate ? 'True' : 'False'}`
    );
  }

  return out;
}
