/**
 * IndexedDB storage for user-filled Excel workbooks mapped to Modul Induk entries.
 * Allows storing full .xlsx/.xlsm binaries (with formulas, tables, styles, etc.)
 * without hitting the 5MB localStorage limit.
 */

export interface CustomModuleWorkbookMeta {
  moduleId: string;
  canonicalName: string;
  moduleName: string;
  moduleCode: string;
  groupId: string;
  categoryId: string;
  fileName: string;
  sizeBytes: number;
  sheetNames: string[];
  selectedSheets: string[];
  uploadedAt: string;
}

export interface CustomModuleWorkbookRecord extends CustomModuleWorkbookMeta {
  buffer: ArrayBuffer;
}

const DB_NAME = 'aha_math_lab_custom_templates_v1';
const STORE_NAME = 'module_workbooks';
const DB_VERSION = 1;
const UPDATE_EVENT = 'aha-custom-template-updated';

function emitUpdate() {
  try {
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
  } catch {
    // ignore in non-browser contexts
  }
}

export function subscribeCustomModuleWorkbooks(callback: () => void): () => void {
  const handler = () => callback();
  window.addEventListener(UPDATE_EVENT, handler);
  return () => window.removeEventListener(UPDATE_EVENT, handler);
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
    req.onerror = () => reject(req.error || new Error('Gagal membuka penyimpanan template.'));
  });
}

export async function saveCustomModuleWorkbook(
  record: CustomModuleWorkbookRecord
): Promise<void> {
  const db = await openDb();
  const safeRecord: CustomModuleWorkbookRecord = {
    ...record,
    buffer: record.buffer.slice(0),
  };
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(safeRecord);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Gagal menyimpan template Excel.'));
  });
  db.close();
  emitUpdate();
}

export async function getCustomModuleWorkbook(
  moduleId: string
): Promise<CustomModuleWorkbookRecord | null> {
  try {
    const db = await openDb();
    const res = await new Promise<CustomModuleWorkbookRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(moduleId);
      req.onsuccess = () => resolve(req.result as CustomModuleWorkbookRecord | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (!res) return null;
    return {
      ...res,
      buffer: res.buffer.slice(0),
    };
  } catch {
    return null;
  }
}

export async function listCustomModuleWorkbookMetas(): Promise<CustomModuleWorkbookMeta[]> {
  try {
    const db = await openDb();
    const rows = await new Promise<CustomModuleWorkbookRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as CustomModuleWorkbookRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rows
      .map(({ buffer: _buf, ...meta }) => meta)
      .sort((a, b) => (b.uploadedAt || '').localeCompare(a.uploadedAt || ''));
  } catch {
    return [];
  }
}

export async function deleteCustomModuleWorkbook(moduleId: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(moduleId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Gagal menghapus template Excel.'));
  });
  db.close();
  emitUpdate();
}
