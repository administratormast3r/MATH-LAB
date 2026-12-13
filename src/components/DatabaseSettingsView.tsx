import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  FileSpreadsheet,
  HardDrive,
  Lock,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { buildCodeGsScript } from '../data/hiddenScripts';
import { APP_VERSION } from '../data/versionHistory';
import {
  DEFAULT_GAS_URL,
  DEFAULT_ROLE_PERMISSIONS,
  DEFAULT_SPREADSHEET_URL,
  downloadEmptyCsvTemplate,
  downloadEmptyExcelDatabaseTemplate,
  exportFullDatabaseToExcel,
  exportLicensesToCsv,
  resetDemoDatabase,
} from '../services/licenseApi';
import type {
  ActivityLog,
  AppUser,
  LicenseItem,
  RolePermissionsMap,
} from '../types/license';

interface DatabaseSettingsViewProps {
  mode: 'gas' | 'demo';
  dbConnected?: boolean;
  gasUrl: string;
  spreadsheetUrl: string;
  defaultValidityDays: string;
  licenses: LicenseItem[];
  logs?: ActivityLog[];
  users?: AppUser[];
  rolePermissions?: RolePermissionsMap;
  onSaveConnection: (payload: { gasUrl: string; spreadsheetUrl: string }) => void;
  onResetDefaults: () => void;
  onSyncDatabase: (gasUrl: string, spreadsheetUrl: string) => Promise<void>;
  onSaveValidityDays: (days: string, spreadsheetUrl: string) => Promise<void>;
  onDemoReset: () => void;
}

const VALIDITY_PRESETS = [
  { label: '30 Hari (1 Bulan)', value: '30' },
  { label: '90 Hari (3 Bulan)', value: '90' },
  { label: '180 Hari (6 Bulan)', value: '180' },
  { label: '365 Hari (1 Tahun)', value: '365' },
  { label: 'Selamanya (Tanpa Batas)', value: '' },
];

const STORAGE_DB_CODEGS_PREFS = 'aha_db_codegs_prefs';

interface DbCodeGsPrefs {
  minimized: boolean;
  showCode: boolean;
}

function readDbCodeGsPrefs(): DbCodeGsPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_DB_CODEGS_PREFS);
    if (!raw) return { minimized: false, showCode: false };
    const parsed = JSON.parse(raw) as Partial<DbCodeGsPrefs>;
    return {
      minimized: Boolean(parsed.minimized),
      showCode: Boolean(parsed.showCode),
    };
  } catch {
    return { minimized: false, showCode: false };
  }
}

export const DatabaseSettingsView: React.FC<DatabaseSettingsViewProps> = ({
  mode,
  dbConnected = false,
  gasUrl,
  spreadsheetUrl,
  defaultValidityDays,
  licenses,
  logs = [],
  users = [],
  rolePermissions = DEFAULT_ROLE_PERMISSIONS,
  onSaveConnection,
  onResetDefaults,
  onSyncDatabase,
  onSaveValidityDays,
  onDemoReset,
}) => {
  const [urlInput, setUrlInput] = useState(gasUrl);
  const [sheetInput, setSheetInput] = useState(spreadsheetUrl);
  const [validityInput, setValidityInput] = useState(defaultValidityDays);
  const [syncing, setSyncing] = useState(false);
  const [savingValidity, setSavingValidity] = useState(false);
  const [copiedCodeGs, setCopiedCodeGs] = useState(false);
  const [codeGsPrefs, setCodeGsPrefs] = useState<DbCodeGsPrefs>(() => readDbCodeGsPrefs());

  useEffect(() => {
    localStorage.setItem(STORAGE_DB_CODEGS_PREFS, JSON.stringify(codeGsPrefs));
  }, [codeGsPrefs]);

  const activeSheetForScript = sheetInput.trim() || spreadsheetUrl || DEFAULT_SPREADSHEET_URL;
  const codeGsSource = useMemo(() => buildCodeGsScript(activeSheetForScript), [activeSheetForScript]);

  useEffect(() => {
    setUrlInput(gasUrl);
  }, [gasUrl]);

  useEffect(() => {
    setSheetInput(spreadsheetUrl);
  }, [spreadsheetUrl]);

  useEffect(() => {
    setValidityInput(defaultValidityDays);
  }, [defaultValidityDays]);

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConnection({
      gasUrl: urlInput.trim(),
      spreadsheetUrl: sheetInput.trim() || DEFAULT_SPREADSHEET_URL,
    });
  };

  const handleSync = async () => {
    if (!urlInput.trim()) return;
    setSyncing(true);
    try {
      await onSyncDatabase(urlInput.trim(), sheetInput.trim() || DEFAULT_SPREADSHEET_URL);
    } finally {
      setSyncing(false);
    }
  };

  const handleSaveValidity = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingValidity(true);
    try {
      await onSaveValidityDays(
        validityInput.trim(),
        sheetInput.trim() || DEFAULT_SPREADSHEET_URL
      );
    } finally {
      setSavingValidity(false);
    }
  };

  const safeSheetHref = sheetInput.trim().startsWith('https://')
    ? sheetInput.trim()
    : DEFAULT_SPREADSHEET_URL;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Pengaturan Koneksi Database Google Sheets */}
      <section className="rounded-xl border border-slate-200 bg-white/95 p-6 backdrop-blur-md transition-colors duration-200 dark:border-slate-700/80 dark:bg-slate-900/95">
        <div className="flex items-center gap-2.5">
          <Database className="h-5 w-5 text-blue-700 dark:text-blue-400" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Pengaturan Database Google Sheets
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Atur link file Google Spreadsheet utama, URL Web App Apps Script, sinkronkan tab sheet, atau unduh template kosong.
        </p>

        {mode === 'gas' && dbConnected && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <p className="font-semibold">
                Database Server Terkoneksi Otomatis (Tidak Perlu Setting Ulang)
              </p>
              <p className="mt-0.5 text-[11px] opacity-90">
                Server sudah terhubung ke Google Sheets &amp; melakukan sinkronisasi otomatis setiap 1 menit. Anda hanya perlu mengubah form ini jika ingin memindahkan ke spreadsheet baru.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSaveUrl} className="mt-5 space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="db-spreadsheet-url"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Link Database Google Spreadsheet
              </label>
              <a
                href={safeSheetHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
              >
                <span>Buka Sheets</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <input
              id="db-spreadsheet-url"
              type="url"
              value={sheetInput}
              onChange={(e) => setSheetInput(e.target.value)}
              placeholder={DEFAULT_SPREADSHEET_URL}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 transition-colors duration-200 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Link spreadsheet target yang digunakan oleh <span className="font-mono">Code.gs</span> untuk menyimpan lisensi dan log.
            </p>
          </div>

          <div>
            <label
              htmlFor="db-gas-url"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              URL Web App Google Apps Script (/exec)
            </label>
            <input
              id="db-gas-url"
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder={DEFAULT_GAS_URL}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 transition-colors duration-200 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Bawaan aplikasi sudah langsung terhubung ke server AHA MATH LAB. Kosongkan URL ini jika ingin beralih ke Mode Demo Lokal.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="submit"
              className="min-h-[44px] rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
            >
              Simpan Pengaturan Koneksi
            </button>

            <button
              type="button"
              disabled={!urlInput.trim() || syncing}
              onClick={handleSync}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              <span>Sinkronkan Struktur Sheets</span>
            </button>

            <button
              type="button"
              onClick={onResetDefaults}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Kembalikan Default</span>
            </button>

            {mode === 'gas' && (
              <button
                type="button"
                onClick={() =>
                  onSaveConnection({
                    gasUrl: '',
                    spreadsheetUrl: sheetInput.trim() || DEFAULT_SPREADSHEET_URL,
                  })
                }
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200 dark:hover:bg-amber-900/60 whitespace-nowrap"
              >
                <HardDrive className="h-3.5 w-3.5" />
                <span>Pakai Mode Demo Lokal</span>
              </button>
            )}
          </div>
        </form>

        <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
          <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
            Unduh Template Database &amp; Cadangan Excel / CSV
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Format <span className="font-mono font-semibold">.xlsx</span> sudah memuat 4 tab database utama (<strong>Lisensi</strong> 10 kolom termasuk <span className="font-mono">Allowed_Labs</span>, <strong>Log_Aktivitas</strong>, <strong>Admin</strong>, <strong>Pengaturan</strong>) + sheet <strong>Referensi_LAB</strong>.
          </p>

          <div className="mt-3 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={downloadEmptyExcelDatabaseTemplate}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-900 transition-colors hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200 dark:hover:bg-blue-900/60 whitespace-nowrap"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Template Kosong Excel (.xlsx)</span>
            </button>

            <button
              type="button"
              onClick={() =>
                exportFullDatabaseToExcel({
                  licenses,
                  logs,
                  users,
                  settings: {
                    default_validity_days: validityInput.trim() || defaultValidityDays,
                    spreadsheet_url: activeSheetForScript,
                    role_permissions: rolePermissions,
                  },
                  rolePermissions,
                })
              }
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60 whitespace-nowrap"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Backup Full Database (.xlsx)</span>
            </button>

            <button
              type="button"
              onClick={downloadEmptyCsvTemplate}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>Template Kosong CSV (Lisensi)</span>
            </button>

            <button
              type="button"
              onClick={() => exportLicensesToCsv(licenses)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>Ekspor Data Lisensi (CSV)</span>
            </button>
          </div>
        </div>

        {mode === 'demo' && (
          <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                resetDemoDatabase();
                onDemoReset();
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200 dark:hover:bg-amber-900/60"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Data Demo Lokal ke Awal</span>
            </button>
          </div>
        )}
      </section>

      {/* Pengaturan Lama Masa Berlaku Lisensi */}
      <section className="rounded-xl border border-slate-200 bg-white/95 p-6 backdrop-blur-md transition-colors duration-200 dark:border-slate-700/80 dark:bg-slate-900/95">
        <div className="flex items-center gap-2.5">
          <CalendarClock className="h-5 w-5 text-blue-700 dark:text-blue-400" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Pengaturan Lama Masa Berlaku Lisensi
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Tentukan durasi bawaan (default) saat membuat kode lisensi baru di AHA MATH LAB.
        </p>

        <form onSubmit={handleSaveValidity} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {VALIDITY_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setValidityInput(preset.value)}
                className={`min-h-[44px] rounded-lg border px-3.5 py-2 text-left text-xs font-semibold transition-colors duration-200 ${
                  validityInput === preset.value
                    ? 'border-blue-700 bg-blue-50 text-blue-900 dark:border-blue-500 dark:bg-blue-950/80 dark:text-blue-200'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div>
            <label
              htmlFor="custom-validity-days"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Atau Masukkan Jumlah Hari Kustom (Kosong = Selamanya)
            </label>
            <input
              id="custom-validity-days"
              type="number"
              min={1}
              max={3650}
              value={validityInput}
              onChange={(e) => setValidityInput(e.target.value)}
              placeholder="Contoh: 365"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 transition-colors duration-200 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <button
            type="submit"
            disabled={savingValidity}
            className="min-h-[44px] rounded-lg bg-blue-700 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
          >
            {savingValidity ? 'Menyimpan...' : 'Simpan Pengaturan Masa Berlaku'}
          </button>
        </form>
      </section>

      {/* Google Apps Script Backend (Code.gs) Dipindahkan ke Halaman Database */}
      <section className="rounded-xl border border-slate-200 bg-white/95 p-6 backdrop-blur-md transition-colors duration-200 lg:col-span-2 dark:border-slate-700/80 dark:bg-slate-900/95">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-blue-700 dark:text-blue-400">
              <Lock className="h-3.5 w-3.5" />
              <span>Backend Database · Google Apps Script</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-600 dark:text-slate-300">{APP_VERSION}</span>
            </div>
            <h2 className="mt-1 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <FileCode2 className="h-5 w-5 text-blue-700 dark:text-blue-400" />
              <span>Script Google Apps Script (Code.gs)</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Kini terpusat di halaman Database agar satu tempat dengan URL Spreadsheet &amp; Web App (/exec). Link Spreadsheet Anda otomatis tertanam ke dalam kode.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCodeGsPrefs((p) => ({ ...p, minimized: !p.minimized }))}
            aria-expanded={!codeGsPrefs.minimized}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            {codeGsPrefs.minimized ? (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Tampilkan Panel Code.gs</span>
              </>
            ) : (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                <span>Minimize Panel</span>
              </>
            )}
          </button>
        </div>

        {codeGsPrefs.minimized ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/90 px-4 py-3 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-300">
            <span>
              Panel <span className="font-mono font-semibold">Code.gs ({APP_VERSION})</span> sedang disembunyikan (minimized).
            </span>
            <button
              type="button"
              onClick={() => setCodeGsPrefs((p) => ({ ...p, minimized: false }))}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <FileCode2 className="h-3.5 w-3.5" />
              <span>Buka Panel Code.gs</span>
            </button>
          </div>
        ) : (
          <>
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700 dark:border-slate-700/80 dark:bg-slate-950/90 dark:text-slate-300">
              <ol className="space-y-1.5">
                <li>
                  <strong>1. Link Database Tertanam Otomatis:</strong>{' '}
                  <span className="font-mono">Code.gs</span> ({APP_VERSION}) sudah menyertakan URL &amp; ID Google Spreadsheet database Anda (
                  <span className="font-mono break-all text-blue-700 dark:text-blue-400">
                    {activeSheetForScript}
                  </span>
                  ).
                </li>
                <li>
                  <strong>2. Pasang &amp; Selaraskan di Apps Script:</strong> Buka Google Sheets &rarr;{' '}
                  <span className="font-mono font-semibold">Extensions &gt; Apps Script</span>, tempel seluruh kode, simpan, lalu jalankan fungsi{' '}
                  <span className="font-mono font-semibold">setupDatabase</span> (otomatis menyelaraskan kolom ke-10 <span className="font-mono">Allowed_Labs</span>, backfill baris lama, dan melengkapi <span className="font-mono">role_permissions</span>).
                </li>
                <li>
                  <strong>3. Deploy Web App Terbaru:</strong> Klik{' '}
                  <span className="font-mono font-semibold">Deploy &gt; Manage deployments</span> (Execute as: <strong>Me</strong>, Who has access: <strong>Anyone</strong>) agar endpoint{' '}
                  <span className="font-mono">sync_push</span> (4 tab penuh), <span className="font-mono">toggle_license_lab</span>, <span className="font-mono">bulk_add_licenses</span>, <span className="font-mono">change_own_password</span>, dan <span className="font-mono">update_user</span> aktif.
                </li>
              </ol>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
              <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                Code.gs ({APP_VERSION}) · AHA MATH LAB Backend
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCodeGsPrefs((p) => ({ ...p, showCode: !p.showCode }))}
                  aria-expanded={codeGsPrefs.showCode}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  {codeGsPrefs.showCode ? (
                    <>
                      <EyeOff className="h-4 w-4" />
                      <span>Sembunyikan Script</span>
                      <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4" />
                      <span>Tampilkan Script</span>
                      <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob([codeGsSource], { type: 'text/plain;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'Code.gs';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  <Download className="h-4 w-4" />
                  <span>Unduh Code.gs</span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(codeGsSource);
                    setCopiedCodeGs(true);
                    setTimeout(() => setCopiedCodeGs(false), 2000);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
                >
                  {copiedCodeGs ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  <span>{copiedCodeGs ? 'Code.gs Tersalin' : 'Salin Code.gs'}</span>
                </button>
              </div>
            </div>

            {codeGsPrefs.showCode ? (
              <pre className="mt-3 max-h-[420px] overflow-auto rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100 dark:border-slate-700/80">
                {codeGsSource}
              </pre>
            ) : (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-400">
                <span>
                  Kode sumber <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">Code.gs</span> sedang disembunyikan. Klik <strong>Salin Code.gs</strong>, <strong>Unduh Code.gs</strong>, atau <strong>Tampilkan Script</strong>.
                </span>
                <button
                  type="button"
                  onClick={() => setCodeGsPrefs((p) => ({ ...p, showCode: true }))}
                  className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline dark:text-blue-400"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Tampilkan</span>
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};
