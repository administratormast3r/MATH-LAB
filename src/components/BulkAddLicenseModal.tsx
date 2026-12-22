import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Layers,
  RefreshCw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  addDaysToToday,
  buildLabReferenceSheetRows,
  type BulkCreateLicenseInput,
  downloadEmptyCsvTemplate,
  normalizeAllowedLabs,
  serializeAllowedLabs,
} from '../services/licenseApi';
import {
  type LabId,
  type LicenseItem,
  type LicenseStatus,
} from '../types/license';
import {
  SELLABLE_MODULES,
  getModuleByCode,
  getModulePrefix,
} from '../data/productCatalog';
import { useSiteConfig } from '../services/siteConfig';
import {
  LabSelectorGrid,
  SELLABLE_LAB_IDS,
  deriveAllowedLabsFromModuleCodes,
  formatModuleNamesFromCodes,
  parseSellableModuleCodes,
} from './LabAccessMatrix';

interface BulkAddLicenseModalProps {
  isOpen: boolean;
  defaultValidityDays: string;
  existingLicenses: LicenseItem[];
  onClose: () => void;
  onBulkSubmit: (items: BulkCreateLicenseInput[]) => Promise<{
    success: boolean;
    added_count: number;
    skipped_duplicates: string[];
    message: string;
  }>;
}

type WizardMode = 'generator' | 'import';
type WizardStep = 'setup' | 'preview' | 'result';

interface DraftLicenseRow extends BulkCreateLicenseInput {
  id: string;
  selected: boolean;
}

const MAX_BULK_ITEMS = 50;

const DURATION_SHORTCUTS = [
  { label: '30 Hari', days: '30' },
  { label: '90 Hari', days: '90' },
  { label: '180 Hari', days: '180' },
  { label: '1 Tahun', days: '365' },
  { label: 'Selamanya', days: '' },
];

function createPrefixedKey(prefix: string, usedKeys: Set<string>): string {
  const cleanPrefix =
    prefix
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 12) || 'AHA';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const seg = () =>
    Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');

  for (let attempt = 0; attempt < 50; attempt++) {
    const candidate = `${cleanPrefix}-${seg()}-${seg()}`;
    if (!usedKeys.has(candidate)) {
      usedKeys.add(candidate);
      return candidate;
    }
  }
  const fallback = `${cleanPrefix}-${seg()}-${String(Date.now()).slice(-4)}`;
  usedKeys.add(fallback);
  return fallback;
}

function normalizeImportedDate(rawVal: unknown, fallbackDate: string): string {
  if (rawVal === null || rawVal === undefined || rawVal === '') {
    return fallbackDate;
  }
  if (typeof rawVal === 'number' && Number.isFinite(rawVal) && rawVal > 20000 && rawVal < 90000) {
    const parsed = XLSX.SSF.parse_date_code(rawVal);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${parsed.y}-${pad(parsed.m)}-${pad(parsed.d)}`;
    }
  }
  const s = String(rawVal).trim();
  if (!s) return fallbackDate;
  const isoMatch = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }
  const dmyMatch = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
  }
  return s;
}

function normalizeImportedStatus(rawVal: unknown, defaultStatus: LicenseStatus): LicenseStatus {
  const s = String(rawVal ?? '').trim().toLowerCase();
  if (!s) return defaultStatus;
  if (s.includes('non') || s === 'blocked' || s === 'inactive' || s === '0' || s === 'tidak') {
    return 'Nonaktif';
  }
  if (s.includes('aktif') || s === 'active' || s === '1') {
    return 'Aktif';
  }
  return defaultStatus;
}

function detectColumn(headers: string[], patterns: string[]): string {
  for (const p of patterns) {
    const exact = headers.find((h) => h.toLowerCase().trim() === p);
    if (exact) return exact;
  }
  for (const p of patterns) {
    const partial = headers.find((h) => h.toLowerCase().includes(p));
    if (partial) return partial;
  }
  return '';
}

export const BulkAddLicenseModal: React.FC<BulkAddLicenseModalProps> = ({
  isOpen,
  defaultValidityDays,
  existingLicenses,
  onClose,
  onBulkSubmit,
}) => {
  const siteConfig = useSiteConfig();
  const [mode, setMode] = useState<WizardMode>('generator');
  const [step, setStep] = useState<WizardStep>('setup');

  // Generator state
  const [quantity, setQuantity] = useState(10);
  const [selectedModuleCode, setSelectedModuleCode] = useState<string>(
    SELLABLE_MODULES[0]?.code || 'AHA111'
  );
  const [keyPrefix, setKeyPrefix] = useState(() =>
    getModulePrefix(SELLABLE_MODULES[0]?.code || 'AHA111', siteConfig.modulePrefixes)
  );
  const [clientInputMode, setClientInputMode] = useState<'prefix' | 'list'>('prefix');
  const [clientPrefix, setClientPrefix] = useState('Klien AHA MATH LAB');
  const [clientListText, setClientListText] = useState('');
  const [defaultStatus, setDefaultStatus] = useState<LicenseStatus>('Aktif');
  const [defaultExpiry, setDefaultExpiry] = useState('');
  const [defaultModuleCodes, setDefaultModuleCodes] = useState<string[]>(
    SELLABLE_MODULES[0]?.code ? [SELLABLE_MODULES[0].code] : []
  );
  const [defaultAllowedLabs, setDefaultAllowedLabs] = useState<LabId[]>(
    SELLABLE_MODULES[0]?.labMapping ? [...SELLABLE_MODULES[0].labMapping] : [...SELLABLE_LAB_IDS]
  );
  const [editingRowLabsId, setEditingRowLabsId] = useState<string | null>(null);

  // Import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState('');
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState('');
  const [workbookRef, setWorkbookRef] = useState<XLSX.WorkBook | null>(null);
  const [rawRows, setRawRows] = useState<Record<string, unknown>[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [colKey, setColKey] = useState('');
  const [colClient, setColClient] = useState('');
  const [colStatus, setColStatus] = useState('');
  const [colExpiry, setColExpiry] = useState('');
  const [colLabs, setColLabs] = useState('');
  const [totalRowsInFile, setTotalRowsInFile] = useState(0);

  // Preview & execution state
  const [draftRows, setDraftRows] = useState<DraftLicenseRow[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [importResult, setImportResult] = useState<{
    success: boolean;
    added_count: number;
    skipped_duplicates: string[];
    message: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode('generator');
      setStep('setup');
      setQuantity(10);
      const defaultCode = SELLABLE_MODULES[0]?.code || 'AHA111';
      setSelectedModuleCode(defaultCode);
      setKeyPrefix(getModulePrefix(defaultCode, siteConfig.modulePrefixes));
      setClientInputMode('prefix');
      setClientPrefix('Klien AHA MATH LAB');
      setClientListText('');
      setDefaultStatus('Aktif');
      setDefaultExpiry(addDaysToToday(defaultValidityDays));
      const defaultMod = SELLABLE_MODULES[0];
      setDefaultModuleCodes(defaultMod?.code ? [defaultMod.code] : []);
      setDefaultAllowedLabs(
        defaultMod?.labMapping ? [...defaultMod.labMapping] : [...SELLABLE_LAB_IDS]
      );
      setEditingRowLabsId(null);
      setFileName('');
      setSheetNames([]);
      setSelectedSheet('');
      setWorkbookRef(null);
      setRawRows([]);
      setHeaders([]);
      setColKey('');
      setColClient('');
      setColStatus('');
      setColExpiry('');
      setColLabs('');
      setTotalRowsInFile(0);
      setDraftRows([]);
      setErrorMsg('');
      setImportResult(null);
    }
  }, [isOpen, defaultValidityDays]);

  const existingKeySet = useMemo(
    () => new Set(existingLicenses.map((l) => l.license_key.trim().toUpperCase())),
    [existingLicenses]
  );

  const rowDiagnostics = useMemo(() => {
    const keyCounts = new Map<string, number>();
    draftRows.forEach((row) => {
      const k = row.license_key.trim().toUpperCase();
      if (k) keyCounts.set(k, (keyCounts.get(k) || 0) + 1);
    });

    return draftRows.map((row) => {
      const k = row.license_key.trim().toUpperCase();
      const missingName = !row.nama_klien.trim();
      const missingKey = !k;
      const dupInServer = Boolean(k && existingKeySet.has(k));
      const dupInBatch = Boolean(k && (keyCounts.get(k) || 0) > 1);
      const valid = !missingName && !missingKey && !dupInServer && !dupInBatch;
      return {
        missingName,
        missingKey,
        dupInServer,
        dupInBatch,
        valid,
      };
    });
  }, [draftRows, existingKeySet]);

  const summaryStats = useMemo(() => {
    let selectedValid = 0;
    let selectedTotal = 0;
    let duplicateCount = 0;
    let emptyNameCount = 0;

    draftRows.forEach((row, idx) => {
      const diag = rowDiagnostics[idx];
      if (diag.dupInBatch || diag.dupInServer) duplicateCount++;
      if (diag.missingName) emptyNameCount++;
      if (row.selected) {
        selectedTotal++;
        if (diag.valid) selectedValid++;
      }
    });

    return { selectedValid, selectedTotal, duplicateCount, emptyNameCount };
  }, [draftRows, rowDiagnostics]);

  if (!isOpen) return null;

  const parseSheetFromWorkbook = (wb: XLSX.WorkBook, targetSheet: string) => {
    const ws = wb.Sheets[targetSheet];
    if (!ws) return;
    const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
    const filtered = jsonRows.filter((row) =>
      Object.values(row).some((val) => String(val ?? '').trim() !== '')
    );
    const detectedHeaders =
      filtered.length > 0
        ? Object.keys(filtered[0])
        : (XLSX.utils.sheet_to_json<string[]>(ws, { header: 1 })[0] || []).map((h) =>
            String(h || '').trim()
          );

    const cleanHeaders = detectedHeaders.filter(Boolean);
    setTotalRowsInFile(filtered.length);
    setRawRows(filtered.slice(0, MAX_BULK_ITEMS));
    setHeaders(cleanHeaders);
    setColKey(detectColumn(cleanHeaders, ['license_key', 'kode_lisensi', 'license', 'kode', 'key']));
    setColClient(
      detectColumn(cleanHeaders, ['nama_klien', 'nama', 'klien', 'client', 'sekolah', 'instansi'])
    );
    setColStatus(detectColumn(cleanHeaders, ['status', 'aktif']));
    setColExpiry(detectColumn(cleanHeaders, ['expired_date', 'expired', 'masa_berlaku', 'berlaku']));
    setColLabs(
      detectColumn(cleanHeaders, ['allowed_labs', 'lab_aktif', 'labs', 'modul_lab', 'modul'])
    );
  };

  const handleFileUpload = async (file: File) => {
    setErrorMsg('');
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      if (!wb.SheetNames.length) {
        setErrorMsg('File tidak memiliki lembar kerja (sheet) yang valid.');
        return;
      }
      setWorkbookRef(wb);
      setFileName(file.name);
      setSheetNames(wb.SheetNames);
      const firstSheet = wb.SheetNames[0];
      setSelectedSheet(firstSheet);
      parseSheetFromWorkbook(wb, firstSheet);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Gagal membaca file: ${err.message}`
          : 'File CSV/Excel tidak valid atau rusak.'
      );
    }
  };

  const handleDownloadSampleExcel = () => {
    const sampleRows = [
      {
        License_Key: 'AHA-SMPL-0001',
        Nama_Klien: 'SMA Negeri 1 Nusantara',
        Status: 'Aktif',
        Expired_Date: addDaysToToday('365') || '2027-12-31',
        Slot_1_ID: '',
        Slot_1_Info: '',
        Slot_2_ID: '',
        Slot_2_Info: '',
        Last_Seen: '',
        Allowed_Labs: serializeAllowedLabs([...SELLABLE_LAB_IDS]),
      },
      {
        License_Key: 'AHA-SMPL-0002',
        Nama_Klien: 'SMK Bina Matematika',
        Status: 'Aktif',
        Expired_Date: addDaysToToday('180') || '2027-06-30',
        Slot_1_ID: '',
        Slot_1_Info: '',
        Slot_2_ID: '',
        Slot_2_Info: '',
        Last_Seen: '',
        Allowed_Labs: 'GEO_LAB,MATRIX_LAB,ALGEBRA_LAB,CALCULUS_LAB',
      },
      {
        License_Key: '',
        Nama_Klien: 'Bimbel Geometri Cerdas',
        Status: 'Aktif',
        Expired_Date: '',
        Slot_1_ID: '',
        Slot_1_Info: '',
        Slot_2_ID: '',
        Slot_2_Info: '',
        Last_Seen: '',
        Allowed_Labs: 'GEO_LAB,TRIGONO_LAB,VECTOR_LAB',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sampleRows);
    ws['!cols'] = [
      { wch: 20 },
      { wch: 28 },
      { wch: 12 },
      { wch: 15 },
      { wch: 18 },
      { wch: 22 },
      { wch: 18 },
      { wch: 22 },
      { wch: 20 },
      { wch: 52 },
    ];
    const refWs = XLSX.utils.aoa_to_sheet(buildLabReferenceSheetRows());
    refWs['!cols'] = [
      { wch: 14 },
      { wch: 16 },
      { wch: 22 },
      { wch: 26 },
      { wch: 26 },
      { wch: 16 },
      { wch: 46 },
      { wch: 18 },
      { wch: 16 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Lisensi');
    XLSX.utils.book_append_sheet(wb, refWs, 'Referensi_LAB');
    XLSX.writeFile(wb, 'Template_Import_Lisensi_AHA_MATH_LAB.xlsx');
  };

  const handleBuildGeneratorPreview = () => {
    setErrorMsg('');
    const used = new Set(existingKeySet);
    const rows: DraftLicenseRow[] = [];

    if (clientInputMode === 'list') {
      const names = clientListText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, MAX_BULK_ITEMS);

      if (names.length === 0) {
        setErrorMsg('Masukkan minimal 1 nama klien (satu nama per baris).');
        return;
      }

      names.forEach((name, idx) => {
        rows.push({
          id: `gen-${idx}-${Date.now()}`,
          selected: true,
          license_key: createPrefixedKey(keyPrefix, used),
          nama_klien: name,
          status: defaultStatus,
          expired_date: defaultExpiry,
          allowed_labs: [...defaultAllowedLabs],
          kode_modul: defaultModuleCodes.join(','),
          nama_modul: formatModuleNamesFromCodes(defaultModuleCodes),
        });
      });
    } else {
      const count = Math.max(1, Math.min(MAX_BULK_ITEMS, Math.round(quantity || 1)));
      const baseName = clientPrefix.trim() || 'Klien AHA MATH LAB';
      for (let i = 0; i < count; i++) {
        const num = String(i + 1).padStart(2, '0');
        rows.push({
          id: `gen-${i}-${Date.now()}`,
          selected: true,
          license_key: createPrefixedKey(keyPrefix, used),
          nama_klien: `${baseName} #${num}`,
          status: defaultStatus,
          expired_date: defaultExpiry,
          allowed_labs: [...defaultAllowedLabs],
          kode_modul: defaultModuleCodes.join(','),
          nama_modul: formatModuleNamesFromCodes(defaultModuleCodes),
        });
      }
    }

    setDraftRows(rows);
    setEditingRowLabsId(null);
    setStep('preview');
  };

  const handleBuildImportPreview = () => {
    setErrorMsg('');
    if (rawRows.length === 0) {
      setErrorMsg('Unggah file CSV atau Excel yang berisi minimal 1 baris data terlebih dahulu.');
      return;
    }
    if (!colClient) {
      setErrorMsg('Pilih kolom yang berisi Nama Klien terlebih dahulu.');
      return;
    }

    const used = new Set(existingKeySet);
    const rows: DraftLicenseRow[] = rawRows.slice(0, MAX_BULK_ITEMS).map((raw, idx) => {
      const rawKey = colKey ? String(raw[colKey] ?? '').trim().toUpperCase() : '';
      const finalKey = rawKey || createPrefixedKey(keyPrefix, used);
      const clientName = String(raw[colClient] ?? '').trim();
      const status = colStatus
        ? normalizeImportedStatus(raw[colStatus], defaultStatus)
        : defaultStatus;
      const expiry = colExpiry
        ? normalizeImportedDate(raw[colExpiry], defaultExpiry)
        : defaultExpiry;
      const rawLabsVal = colLabs ? String(raw[colLabs] ?? '').trim() : '';
      const rowLabs = rawLabsVal ? normalizeAllowedLabs(rawLabsVal) : [...defaultAllowedLabs];
      const rowCodes = rawLabsVal
        ? parseSellableModuleCodes(undefined, finalKey, rowLabs)
        : [...defaultModuleCodes];

      return {
        id: `imp-${idx}-${Date.now()}`,
        selected: Boolean(clientName),
        license_key: finalKey,
        nama_klien: clientName,
        status,
        expired_date: expiry,
        allowed_labs: rowLabs,
        kode_modul: rowCodes.join(','),
        nama_modul: formatModuleNamesFromCodes(rowCodes),
      };
    });

    setDraftRows(rows);
    setEditingRowLabsId(null);
    setStep('preview');
  };

  const handleRegenerateDuplicates = () => {
    const used = new Set(existingKeySet);
    const seenInDraft = new Set<string>();
    setDraftRows((prev) =>
      prev.map((row) => {
        const currentKey = row.license_key.trim().toUpperCase();
        if (!currentKey || used.has(currentKey) || seenInDraft.has(currentKey)) {
          const fresh = createPrefixedKey(keyPrefix, new Set([...used, ...seenInDraft]));
          seenInDraft.add(fresh);
          return { ...row, license_key: fresh };
        }
        seenInDraft.add(currentKey);
        return row;
      })
    );
  };

  const handleSaveBatch = async () => {
    setErrorMsg('');
    const validToCreate = draftRows
      .filter((row, idx) => row.selected && rowDiagnostics[idx]?.valid)
      .slice(0, MAX_BULK_ITEMS)
      .map(({ license_key, nama_klien, status, expired_date, allowed_labs, kode_modul, nama_modul }) => ({
        license_key: license_key.trim().toUpperCase(),
        nama_klien: nama_klien.trim(),
        status,
        expired_date: expired_date.trim(),
        allowed_labs: normalizeAllowedLabs(allowed_labs),
        kode_modul,
        nama_modul,
      }));

    if (validToCreate.length === 0) {
      setErrorMsg(
        'Tidak ada baris valid yang dipilih. Pastikan nama klien terisi dan tidak ada kode lisensi duplikat.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await onBulkSubmit(validToCreate);
      setImportResult(res);
      setStep('result');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan batch lisensi.');
    } finally {
      setSubmitting(false);
    }
  };

  const updateRowField = <K extends keyof DraftLicenseRow>(
    id: string,
    field: K,
    value: DraftLicenseRow[K]
  ) => {
    setDraftRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const allSelected = draftRows.length > 0 && draftRows.every((r) => r.selected);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#031A12]/80 p-0 backdrop-blur-sm transition-opacity duration-200 sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col rounded-t-2xl border border-emerald-200 bg-white shadow-2xl transition-colors duration-200 sm:rounded-2xl dark:border-emerald-800/90 dark:bg-[#062117] dark:text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-emerald-100 px-6 py-4 dark:border-emerald-900/70">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-emerald-800 dark:text-emerald-400" />
              <h2 className="truncate text-base font-bold text-slate-900 dark:text-white">
                Bulk Generator &amp; Import CSV / Excel (Maks. 50 Lisensi)
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {step === 'setup' && 'Langkah 1/3 · Pilih sumber pembuatan atau unggah file CSV/Excel'}
              {step === 'preview' && 'Langkah 2/3 · Periksa, edit inline & validasi sebelum disimpan'}
              {step === 'result' && 'Langkah 3/3 · Ringkasan hasil impor massal'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-900/50 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === 'setup' && (
            <div className="space-y-5">
              {/* Switcher Mode */}
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-emerald-50 p-1 dark:bg-[#031A12]">
                <button
                  type="button"
                  onClick={() => {
                    setMode('generator');
                    setErrorMsg('');
                  }}
                  className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    mode === 'generator'
                      ? 'bg-white text-emerald-950 shadow-xs dark:bg-[#0B3526] dark:text-emerald-100'
                      : 'text-slate-600 hover:text-emerald-900 dark:text-emerald-200/75'
                  }`}
                >
                  <Sparkles className="h-4 w-4 text-emerald-800 dark:text-emerald-400" />
                  <span>Bulk Generator (1–50 Kode)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('import');
                    setErrorMsg('');
                  }}
                  className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    mode === 'import'
                      ? 'bg-white text-emerald-950 shadow-xs dark:bg-[#0B3526] dark:text-emerald-100'
                      : 'text-slate-600 hover:text-emerald-900 dark:text-emerald-200/75'
                  }`}
                >
                  <FileSpreadsheet className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  <span>Import CSV / Excel (.csv, .xlsx, .xls)</span>
                </button>
              </div>

              {mode === 'generator' ? (
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Metode Penamaan Klien
                      </label>
                      <div className="mt-1.5 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setClientInputMode('prefix')}
                          className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                            clientInputMode === 'prefix'
                              ? 'border-emerald-700 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-900/60 dark:text-emerald-100'
                              : 'border-emerald-200 bg-white text-slate-700 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-slate-200'
                          }`}
                        >
                          Prefix + Nomor
                        </button>
                        <button
                          type="button"
                          onClick={() => setClientInputMode('list')}
                          className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                            clientInputMode === 'list'
                              ? 'border-emerald-700 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-900/60 dark:text-emerald-100'
                              : 'border-emerald-200 bg-white text-slate-700 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-slate-200'
                          }`}
                        >
                          Daftar Per Baris
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="bulk-module-select"
                        className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                      >
                        Pilih Modul &amp; Prefix Kustom Admin
                      </label>
                      <select
                        id="bulk-module-select"
                        value={selectedModuleCode}
                        onChange={(e) => {
                          const code = e.target.value;
                          setSelectedModuleCode(code);
                          if (code) {
                            setKeyPrefix(getModulePrefix(code, siteConfig.modulePrefixes));
                            const found = getModuleByCode(code);
                            if (found && found.status === 'available') {
                              setDefaultModuleCodes([found.code]);
                              setDefaultAllowedLabs(deriveAllowedLabsFromModuleCodes([found.code]));
                            }
                          }
                        }}
                        className="mt-1.5 min-h-[38px] w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-slate-100"
                      >
                        {SELLABLE_MODULES.map((m) => (
                          <option key={m.code} value={m.code}>
                            [{getModulePrefix(m.code, siteConfig.modulePrefixes)}] {m.legacyLabel}
                          </option>
                        ))}
                      </select>
                      <input
                        id="bulk-key-prefix"
                        type="text"
                        maxLength={12}
                        value={keyPrefix}
                        onChange={(e) =>
                          setKeyPrefix(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                        }
                        placeholder="Prefix kustom..."
                        className="mt-2 min-h-[40px] w-full rounded-lg border border-emerald-200 bg-white px-3.5 py-2 font-mono text-sm font-bold text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-slate-100"
                      />
                    </div>
                  </div>

                  {clientInputMode === 'prefix' ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="bulk-quantity"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                        >
                          Jumlah Lisensi (1 – 50)
                        </label>
                        <div className="mt-1.5 flex items-center gap-2">
                          <input
                            id="bulk-quantity"
                            type="number"
                            min={1}
                            max={MAX_BULK_ITEMS}
                            value={quantity}
                            onChange={(e) =>
                              setQuantity(
                                Math.max(1, Math.min(MAX_BULK_ITEMS, Number(e.target.value) || 1))
                              )
                            }
                            className="min-h-[42px] w-24 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                          />
                          <div className="flex flex-wrap gap-1.5">
                            {[5, 10, 25, 50].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setQuantity(preset)}
                                className={`min-h-[36px] rounded-md border px-2.5 py-1 font-mono text-xs font-semibold ${
                                  quantity === preset
                                    ? 'border-emerald-700 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-900/60 dark:text-emerald-100'
                                    : 'border-emerald-200 bg-white text-slate-700 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-slate-200'
                                }`}
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="bulk-client-prefix"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                        >
                          Prefix Nama Klien
                        </label>
                        <input
                          id="bulk-client-prefix"
                          type="text"
                          value={clientPrefix}
                          onChange={(e) => setClientPrefix(e.target.value)}
                          placeholder="Contoh: SMA Negeri Nusantara"
                          className="mt-1.5 min-h-[42px] w-full rounded-lg border border-emerald-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-slate-100"
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="bulk-client-list"
                          className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                        >
                          Daftar Nama Klien / Sekolah (1 baris = 1 lisensi, maksimal 50 baris)
                        </label>
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          {
                            clientListText
                              .split(/\r?\n/)
                              .map((s) => s.trim())
                              .filter(Boolean).length
                          }{' '}
                          / 50 baris
                        </span>
                      </div>
                      <textarea
                        id="bulk-client-list"
                        rows={5}
                        value={clientListText}
                        onChange={(e) => setClientListText(e.target.value)}
                        placeholder={
                          'SMA Negeri 1 Jakarta\nSMA Negeri 2 Bandung\nBimbel Geo Cerdas'
                        }
                        className="mt-1.5 w-full rounded-lg border border-emerald-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-slate-100"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950/70">
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        Unggah File Spreadsheet (.csv, .xlsx, .xls)
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        Maksimal {MAX_BULK_ITEMS} baris per batch (10 kolom sesuai sheet <span className="font-mono">Lisensi</span> + <span className="font-mono">Allowed_Labs</span>). Jika kolom Kode Lisensi kosong, kode unik dibuat otomatis.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadSampleExcel}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Contoh .xlsx</span>
                      </button>
                      <button
                        type="button"
                        onClick={downloadEmptyCsvTemplate}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Template .csv</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 px-4 py-6 text-center dark:border-emerald-700/80 dark:bg-emerald-950/30">
                    <Upload className="h-7 w-7 text-emerald-800 dark:text-emerald-400" />
                    <p className="mt-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {fileName
                        ? `File terpilih: ${fileName} (${totalRowsInFile} baris terdeteksi)`
                        : 'Pilih file .csv, .xlsx, atau .xls dari komputer Anda'}
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleFileUpload(f);
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
                    >
                      <FileSpreadsheet className="h-4 w-4" />
                      <span>{fileName ? 'Ganti File' : 'Pilih File CSV / Excel'}</span>
                    </button>
                  </div>

                  {totalRowsInFile > MAX_BULK_ITEMS && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        File berisi <strong>{totalRowsInFile} baris</strong>. Sesuai batas batch,
                        hanya <strong>{MAX_BULK_ITEMS} baris pertama</strong> yang dimuat dalam
                        impor ini.
                      </span>
                    </div>
                  )}

                  {headers.length > 0 && (
                    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          Pemetaan Kolom File
                        </span>
                        {sheetNames.length > 1 && workbookRef && (
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-slate-500">Sheet:</span>
                            <select
                              value={selectedSheet}
                              onChange={(e) => {
                                setSelectedSheet(e.target.value);
                                parseSheetFromWorkbook(workbookRef, e.target.value);
                              }}
                              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
                            >
                              {sheetNames.map((sn) => (
                                <option key={sn} value={sn}>
                                  {sn}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            Kolom Nama Klien *
                          </label>
                          <select
                            value={colClient}
                            onChange={(e) => setColClient(e.target.value)}
                            className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                          >
                            <option value="">-- Pilih Kolom --</option>
                            {headers.map((h) => (
                              <option key={h} value={h}>
                                {h}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            Kolom Kode Lisensi
                          </label>
                          <select
                            value={colKey}
                            onChange={(e) => setColKey(e.target.value)}
                            className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                          >
                            <option value="">(Buat Kode Otomatis)</option>
                            {headers.map((h) => (
                              <option key={h} value={h}>
                                {h}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            Kolom Status
                          </label>
                          <select
                            value={colStatus}
                            onChange={(e) => setColStatus(e.target.value)}
                            className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                          >
                            <option value="">(Default: {defaultStatus})</option>
                            {headers.map((h) => (
                              <option key={h} value={h}>
                                {h}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            Kolom Kedaluwarsa
                          </label>
                          <select
                            value={colExpiry}
                            onChange={(e) => setColExpiry(e.target.value)}
                            className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                          >
                            <option value="">(Default Batch)</option>
                            {headers.map((h) => (
                              <option key={h} value={h}>
                                {h}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            Kolom Modul LAB Aktif
                          </label>
                          <select
                            value={colLabs}
                            onChange={(e) => setColLabs(e.target.value)}
                            className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                          >
                            <option value="">(Default Pilihan Batch)</option>
                            {headers.map((h) => (
                              <option key={h} value={h}>
                                {h}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Pengaturan Default Masa Berlaku, Status Awal & Modul LAB */}
              <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Masa Berlaku Default Batch
                    </span>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {DURATION_SHORTCUTS.map((d) => {
                        const val = addDaysToToday(d.days);
                        return (
                          <button
                            key={d.label}
                            type="button"
                            onClick={() => setDefaultExpiry(val)}
                            className={`min-h-[32px] rounded-md border px-2 py-1 text-[11px] font-semibold ${
                              defaultExpiry === val
                                ? 'border-emerald-700 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-900/60 dark:text-emerald-100'
                                : 'border-emerald-200 bg-white text-slate-700 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-slate-200'
                            }`}
                          >
                            {d.label}
                          </button>
                        );
                      })}
                    </div>
                    <input
                      type="date"
                      value={defaultExpiry}
                      onChange={(e) => setDefaultExpiry(e.target.value)}
                      className="mt-2 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="bulk-default-status"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      Status Awal Default
                    </label>
                    <select
                      id="bulk-default-status"
                      value={defaultStatus}
                      onChange={(e) => setDefaultStatus(e.target.value as LicenseStatus)}
                      className="mt-1.5 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <option value="Aktif">Aktif (Langsung Siap Digunakan)</option>
                      <option value="Nonaktif">Nonaktif (Tunda Aktivasi)</option>
                    </select>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                  <LabSelectorGrid
                    value={defaultAllowedLabs}
                    onChange={setDefaultAllowedLabs}
                    selectedModuleCodes={defaultModuleCodes}
                    onChangeModuleCodes={(codes) => {
                      setDefaultModuleCodes(codes);
                      if (codes.length > 0 && !codes.includes(selectedModuleCode)) {
                        setSelectedModuleCode(codes[0]);
                        setKeyPrefix(getModulePrefix(codes[0], siteConfig.modulePrefixes));
                      }
                    }}
                    compact
                  />
                </div>
              </div>
            </div>
          )}

          {step === 'preview' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-950/70">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Siap Disimpan:{' '}
                    <strong className="font-mono text-emerald-800 dark:text-emerald-300">
                      {summaryStats.selectedValid}
                    </strong>{' '}
                    / {draftRows.length} baris
                  </span>
                  {summaryStats.duplicateCount > 0 && (
                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                      {summaryStats.duplicateCount} duplikat terdeteksi
                    </span>
                  )}
                  {summaryStats.emptyNameCount > 0 && (
                    <span className="font-semibold text-red-700 dark:text-red-400">
                      {summaryStats.emptyNameCount} nama kosong
                    </span>
                  )}
                </div>

                {summaryStats.duplicateCount > 0 && (
                  <button
                    type="button"
                    onClick={handleRegenerateDuplicates}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Acak Ulang Duplikat</span>
                  </button>
                )}
              </div>

              <div className="max-h-[420px] overflow-auto rounded-xl border border-emerald-200 dark:border-emerald-800">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 z-10 border-b border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100">
                    <tr>
                      <th className="px-3 py-2.5">
                        <input
                          type="checkbox"
                          checked={allSelected}
                          onChange={(e) =>
                            setDraftRows((prev) =>
                              prev.map((r) => ({ ...r, selected: e.target.checked }))
                            )
                          }
                          aria-label="Pilih semua baris"
                          className="h-4 w-4 rounded border-emerald-300 text-emerald-800"
                        />
                      </th>
                      <th className="px-3 py-2.5">#</th>
                      <th className="px-3 py-2.5">Kode Lisensi</th>
                      <th className="px-3 py-2.5">Nama Klien</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5">Berlaku s/d</th>
                      <th className="px-3 py-2.5">Modul LAB Aktif</th>
                      <th className="px-3 py-2.5">Validasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {draftRows.map((row, idx) => {
                      const diag = rowDiagnostics[idx];
                      const rowLabs = normalizeAllowedLabs(row.allowed_labs);
                      const rowCodes = parseSellableModuleCodes(
                        row.kode_modul,
                        row.license_key,
                        rowLabs
                      );
                      const isEditingLabs = editingRowLabsId === row.id;
                      return (
                        <React.Fragment key={row.id}>
                          <tr
                            className={
                              !row.selected
                                ? 'opacity-50'
                                : !diag.valid
                                ? 'bg-amber-50/50 dark:bg-amber-950/20'
                                : undefined
                            }
                          >
                            <td className="px-3 py-2">
                              <input
                                type="checkbox"
                                checked={row.selected}
                                onChange={(e) =>
                                  updateRowField(row.id, 'selected', e.target.checked)
                                }
                                aria-label={`Pilih baris ${idx + 1}`}
                                className="h-4 w-4 rounded border-emerald-300 text-emerald-800"
                              />
                            </td>
                            <td className="px-3 py-2 font-mono text-slate-500">{idx + 1}</td>
                            <td className="px-3 py-2">
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  value={row.license_key}
                                  onChange={(e) =>
                                    updateRowField(
                                      row.id,
                                      'license_key',
                                      e.target.value.toUpperCase()
                                    )
                                  }
                                  className="min-h-[34px] w-36 rounded border border-slate-300 bg-white px-2 py-1 font-mono text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                                <button
                                  type="button"
                                  title="Acak ulang kode"
                                  onClick={() => {
                                    const used = new Set([
                                      ...existingKeySet,
                                      ...draftRows.map((d) => d.license_key.toUpperCase()),
                                    ]);
                                    updateRowField(
                                      row.id,
                                      'license_key',
                                      createPrefixedKey(keyPrefix, used)
                                    );
                                  }}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                                >
                                  <RefreshCw className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="text"
                                value={row.nama_klien}
                                onChange={(e) =>
                                  updateRowField(row.id, 'nama_klien', e.target.value)
                                }
                                placeholder="Nama klien wajib diisi"
                                className="min-h-[34px] w-44 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <select
                                value={row.status}
                                onChange={(e) =>
                                  updateRowField(row.id, 'status', e.target.value as LicenseStatus)
                                }
                                className="min-h-[34px] rounded border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                              >
                                <option value="Aktif">Aktif</option>
                                <option value="Nonaktif">Nonaktif</option>
                              </select>
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="date"
                                value={row.expired_date}
                                onChange={(e) =>
                                  updateRowField(row.id, 'expired_date', e.target.value)
                                }
                                className="min-h-[34px] rounded border border-slate-300 bg-white px-2 py-1 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
                              />
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingRowLabsId(isEditingLabs ? null : row.id)
                                }
                                className={`min-h-[32px] rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                                  rowCodes.length === SELLABLE_MODULES.length
                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                                    : rowCodes.length > 0
                                    ? 'border-teal-300 bg-teal-50 text-teal-900 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200'
                                    : 'border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200'
                                }`}
                              >
                                {rowCodes.length}/{SELLABLE_MODULES.length} Modul {isEditingLabs ? '▲' : '▼'}
                              </button>
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap">
                              {diag.valid ? (
                                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Siap</span>
                                </span>
                              ) : diag.missingName ? (
                                <span className="font-semibold text-red-700 dark:text-red-400">
                                  Nama Kosong
                                </span>
                              ) : diag.dupInServer ? (
                                <span className="font-semibold text-amber-700 dark:text-amber-400">
                                  Duplikat di Server
                                </span>
                              ) : diag.dupInBatch ? (
                                <span className="font-semibold text-amber-700 dark:text-amber-400">
                                  Duplikat di Daftar
                                </span>
                              ) : (
                                <span className="font-semibold text-red-700 dark:text-red-400">
                                  Kode Kosong
                                </span>
                              )}
                            </td>
                          </tr>
                          {isEditingLabs && (
                            <tr className="bg-slate-50/90 dark:bg-slate-950/80">
                              <td colSpan={8} className="px-4 py-3">
                                <LabSelectorGrid
                                  value={rowLabs}
                                  onChange={(next) =>
                                    updateRowField(row.id, 'allowed_labs', next)
                                  }
                                  selectedModuleCodes={rowCodes}
                                  onChangeModuleCodes={(codes) => {
                                    setDraftRows((prev) =>
                                      prev.map((r) =>
                                        r.id === row.id
                                          ? {
                                              ...r,
                                              kode_modul: codes.join(','),
                                              nama_modul: formatModuleNamesFromCodes(codes),
                                            }
                                          : r
                                      )
                                    );
                                  }}
                                  compact
                                />
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {step === 'result' && importResult && (
            <div className="space-y-4 py-4">
              <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <h3 className="text-sm font-bold">Proses Batch Lisensi Selesai</h3>
                  <p className="mt-1 text-xs">{importResult.message}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-center">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/70">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Berhasil Ditambahkan</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                    {importResult.added_count}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/70">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Duplikat Dilewati</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-amber-700 dark:text-amber-400">
                    {importResult.skipped_duplicates.length}
                  </p>
                </div>
              </div>

              {importResult.skipped_duplicates.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/70">
                  <p className="font-semibold text-slate-700 dark:text-slate-200">
                    Kode duplikat yang dilewati:
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                    {importResult.skipped_duplicates.join(', ')}
                  </p>
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-6 py-4 dark:border-slate-800">
          {step === 'setup' && (
            <>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={
                  mode === 'generator' ? handleBuildGeneratorPreview : handleBuildImportPreview
                }
                className="min-h-[42px] rounded-lg bg-[#064E3B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
              >
                Lanjut ke Pratinjau &amp; Validasi &rarr;
              </button>
            </>
          )}

          {step === 'preview' && (
            <>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setStep('setup');
                }}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-4 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Kembali</span>
              </button>
              <button
                type="button"
                disabled={submitting || summaryStats.selectedValid === 0}
                onClick={() => void handleSaveBatch()}
                className="min-h-[42px] rounded-lg bg-[#064E3B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-50"
              >
                {submitting
                  ? 'Menyimpan ke Database...'
                  : `Simpan Batch (${summaryStats.selectedValid} Lisensi)`}
              </button>
            </>
          )}

          {step === 'result' && (
            <button
              type="button"
              onClick={onClose}
              className="ml-auto min-h-[42px] rounded-lg bg-[#064E3B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
            >
              Selesai &amp; Tutup
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
