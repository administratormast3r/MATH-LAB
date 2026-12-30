import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode2,
  FileSpreadsheet,
  Globe,
  HardDrive,
  Link2,
  Loader2,
  Lock,
  Mail,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  Send,
  Server,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { APPSSCRIPT_JSON_MANIFEST, CODE_GS_VERSION, buildCodeGsScript } from '../data/hiddenScripts';
import { formatDateTimeIndo } from '../services/dateFormat';
import { APP_VERSION } from '../data/versionHistory';
import {
  DEFAULT_GAS_URL,
  DEFAULT_ROLE_PERMISSIONS,
  DEFAULT_SPREADSHEET_URL,
  backupGoogleSheetsNow,
  downloadEmptyCsvTemplate,
  downloadEmptyExcelDatabaseTemplate,
  exportFullDatabaseToExcel,
  exportLicensesToCsv,
  fetchSystemHealth,
  isShortlinkUrl,
  resetDemoDatabase,
  resolveShortlinkUrl,
  testGasEmailDelivery,
  type BackupSpreadsheetResult,
  type SystemHealthReport,
} from '../services/licenseApi';
import {
  DEFAULT_EXCEL_ADMIN_PASSWORD,
  loadSiteConfig,
  saveSiteConfig,
  syncAllSettingsToSpreadsheet,
  syncSiteConfigToSpreadsheet,
} from '../services/siteConfig';
import type {
  ActivityLog,
  AppUser,
  LicenseItem,
  LicenseUsageHistoryEntry,
  RolePermissionsMap,
} from '../types/license';

interface DatabaseSettingsViewProps {
  mode: 'gas' | 'demo';
  adminUsername?: string;
  dbConnected?: boolean;
  gasUrl: string;
  spreadsheetUrl: string;
  defaultValidityDays: string;
  licenses: LicenseItem[];
  logs?: ActivityLog[];
  usageHistory?: LicenseUsageHistoryEntry[];
  users?: AppUser[];
  rolePermissions?: RolePermissionsMap;
  canManageDatabase?: boolean;
  onSaveConnection: (payload: { gasUrl: string; spreadsheetUrl: string }) => void;
  onResetDefaults: () => void;
  onSyncDatabase: (gasUrl: string, spreadsheetUrl: string) => Promise<void>;
  onSaveValidityDays: (days: string, spreadsheetUrl: string) => Promise<void>;
  onDemoReset: () => void;
}

const VALIDITY_PRESETS = [
  { label: '1 Tahun (365 Hari)', value: '365' },
  { label: '2 Tahun (730 Hari)', value: '730' },
  { label: '3 Tahun (1095 Hari)', value: '1095' },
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

const BATCH_LAUNCHER_CODE = `@echo off
chcp 65001 >nul
title AHA MATH LAB - Server Lokal Port 9510 Launcher
cls
echo ============================================================================
echo   AHA MATH LAB - Launcher Server Lokal Mandiri Port 9510
echo ============================================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Node.js tidak ditemukan di komputer ini!
  echo Silakan unduh dan install Node.js versi LTS dari https://nodejs.org
  echo.
  pause
  exit /b 1
)

echo [1/3] Memeriksa bundle aplikasi produksi...
if not exist "dist\\index.html" (
  echo Berkas dist\\index.html belum ada. Menjalankan proses build terlebih dahulu...
  call npm run build
  if %errorlevel% neq 0 (
    echo [ERROR] Build gagal. Periksa koneksi atau error di atas.
    pause
    exit /b 1
  )
) else (
  echo Berkas dist\\index.html sudah siap.
)

echo.
echo [2/3] Membuka browser ke http://localhost:9510 dan http://127.0.0.1:9510...
start "" "http://localhost:9510"
start "" "http://127.0.0.1:9510"

echo.
echo [3/3] Memulai server lokal mandiri pada port 9510...
echo Jangan tutup jendela Command Prompt ini selama aplikasi sedang digunakan!
echo.
set PORT=9510
node local-server.mjs
pause
`;

export const DatabaseSettingsView: React.FC<DatabaseSettingsViewProps> = ({
  mode,
  adminUsername = 'superadmin',
  dbConnected = false,
  gasUrl,
  spreadsheetUrl,
  defaultValidityDays,
  licenses,
  logs = [],
  usageHistory = [],
  users = [],
  rolePermissions = DEFAULT_ROLE_PERMISSIONS,
  canManageDatabase = true,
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
  const [resolvingSheet, setResolvingSheet] = useState(false);
  const [resolvingGas, setResolvingGas] = useState(false);
  const [savingValidity, setSavingValidity] = useState(false);
  const [copiedCodeGs, setCopiedCodeGs] = useState(false);
  const [codeGsPrefs, setCodeGsPrefs] = useState<DbCodeGsPrefs>(() => readDbCodeGsPrefs());

  // Status Diagnostik Port 9510 Lokal
  const [portTesting, setPortTesting] = useState(false);
  const [portResult, setPortResult] = useState<{
    tested: boolean;
    online: boolean;
    target: string;
    message: string;
  } | null>(null);

  // Uji Pengiriman Email (MailApp / GmailApp di Code.gs v1.8.0)
  const [testEmailTarget, setTestEmailTarget] = useState('admin@aha-mathlab.com');
  const [testingEmail, setTestingEmail] = useState(false);
  const [emailTestResult, setEmailTestResult] = useState<{
    tested: boolean;
    success: boolean;
    message: string;
    remainingQuota?: number;
  } | null>(null);
  const [copiedManifest, setCopiedManifest] = useState(false);
  const [showMailAuthGuide, setShowMailAuthGuide] = useState(false);
  const [excelAdminPassword, setExcelAdminPassword] = useState(
    () => loadSiteConfig().excelAdminPassword || DEFAULT_EXCEL_ADMIN_PASSWORD
  );
  const [showExcelAdminPassword, setShowExcelAdminPassword] = useState(false);
  const [excelPwdFeedback, setExcelPwdFeedback] = useState('');
  const [savingAllSettings, setSavingAllSettings] = useState(false);
  const [saveAllFeedback, setSaveAllFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  // Panel Kesehatan Sistem, Sinkronisasi Versi Code.gs & Backup Manual Google Sheets (v1.8.0)
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthReport, setHealthReport] = useState<SystemHealthReport | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupResult, setBackupResult] = useState<BackupSpreadsheetResult | null>(null);

  const handleRunHealthCheck = async () => {
    setHealthLoading(true);
    try {
      const report = await fetchSystemHealth(
        mode,
        urlInput.trim() || gasUrl,
        sheetInput.trim() || spreadsheetUrl || DEFAULT_SPREADSHEET_URL
      );
      setHealthReport(report);
    } finally {
      setHealthLoading(false);
    }
  };

  const handleManualBackupNow = async () => {
    setBackupBusy(true);
    setBackupResult(null);
    try {
      const res = await backupGoogleSheetsNow(
        mode,
        urlInput.trim() || gasUrl,
        sheetInput.trim() || spreadsheetUrl || DEFAULT_SPREADSHEET_URL,
        adminUsername
      );
      setBackupResult(res);
      if (res.success && healthReport) {
        setHealthReport((prev) =>
          prev
            ? {
                ...prev,
                lastBackupAt: res.backupAt || prev.lastBackupAt,
                lastBackupName: res.backupName || prev.lastBackupName,
                lastBackupUrl: res.backupUrl || prev.lastBackupUrl,
                lastBackupBy: adminUsername,
              }
            : prev
        );
      }
    } finally {
      setBackupBusy(false);
    }
  };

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

  const handleResolveSheetUrl = async () => {
    if (!sheetInput.trim()) return;
    setResolvingSheet(true);
    try {
      const res = await resolveShortlinkUrl(sheetInput.trim());
      if (res.resolvedUrl && res.resolvedUrl !== sheetInput.trim()) {
        setSheetInput(res.resolvedUrl);
      }
    } finally {
      setResolvingSheet(false);
    }
  };

  const handleResolveGasUrl = async () => {
    if (!urlInput.trim()) return;
    setResolvingGas(true);
    try {
      const res = await resolveShortlinkUrl(urlInput.trim());
      if (res.resolvedUrl && res.resolvedUrl !== urlInput.trim()) {
        setUrlInput(res.resolvedUrl);
      }
    } finally {
      setResolvingGas(false);
    }
  };

  const handleSaveUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    let finalSheet = sheetInput.trim() || DEFAULT_SPREADSHEET_URL;
    let finalGas = urlInput.trim();

    if (isShortlinkUrl(finalSheet)) {
      setResolvingSheet(true);
      try {
        const res = await resolveShortlinkUrl(finalSheet);
        if (res.resolvedUrl) {
          finalSheet = res.resolvedUrl;
          setSheetInput(finalSheet);
        }
      } finally {
        setResolvingSheet(false);
      }
    }

    if (finalGas && isShortlinkUrl(finalGas)) {
      setResolvingGas(true);
      try {
        const res = await resolveShortlinkUrl(finalGas);
        if (res.resolvedUrl) {
          finalGas = res.resolvedUrl;
          setUrlInput(finalGas);
        }
      } finally {
        setResolvingGas(false);
      }
    }

    onSaveConnection({
      gasUrl: finalGas,
      spreadsheetUrl: finalSheet,
    });
  };

  const handleSync = async () => {
    if (!urlInput.trim()) return;
    setSyncing(true);
    try {
      let finalGas = urlInput.trim();
      let finalSheet = sheetInput.trim() || DEFAULT_SPREADSHEET_URL;

      if (isShortlinkUrl(finalSheet)) {
        const res = await resolveShortlinkUrl(finalSheet);
        if (res.resolvedUrl) {
          finalSheet = res.resolvedUrl;
          setSheetInput(finalSheet);
        }
      }
      if (isShortlinkUrl(finalGas)) {
        const res = await resolveShortlinkUrl(finalGas);
        if (res.resolvedUrl) {
          finalGas = res.resolvedUrl;
          setUrlInput(finalGas);
        }
      }

      await onSyncDatabase(finalGas, finalSheet);
    } finally {
      setSyncing(false);
    }
  };

  const handleTestPort9510 = async () => {
    setPortTesting(true);
    setPortResult(null);

    // Coba periksa endpoint internal atau localhost:9510
    const testTargets = [
      'http://127.0.0.1:9510/api/health',
      'http://localhost:9510/api/health',
      '/api/health',
    ];

    let foundSuccess = false;
    let successfulTarget = '';

    for (const target of testTargets) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000);
        const res = await fetch(target, {
          signal: controller.signal,
          mode: 'cors',
          cache: 'no-store',
        });
        clearTimeout(timeoutId);
        if (res.ok) {
          foundSuccess = true;
          successfulTarget = target.replace('/api/health', '');
          break;
        }
      } catch {
        // Coba target berikutnya
      }
    }

    setPortTesting(false);
    if (foundSuccess) {
      setPortResult({
        tested: true,
        online: true,
        target: successfulTarget || 'http://localhost:9510',
        message: 'Server lokal port 9510 aktif dan merespons dengan normal.',
      });
    } else {
      setPortResult({
        tested: true,
        online: false,
        target: 'http://localhost:9510',
        message:
          'Server port 9510 belum terdeteksi berjalan di background. Jalankan file Jalankan_Server_Lokal_Port_9510.bat atau ketik "npm run dev:local" di terminal.',
      });
    }
  };

  const downloadBatchLauncher = () => {
    const blob = new Blob([BATCH_LAUNCHER_CODE], { type: 'application/bat;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Jalankan_Server_Lokal_Port_9510.bat';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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

  const handleTestEmailDelivery = async () => {
    setTestingEmail(true);
    setEmailTestResult(null);
    try {
      const targetUrl = urlInput.trim() || gasUrl;
      const res = await testGasEmailDelivery(targetUrl, testEmailTarget.trim() || 'admin@aha-mathlab.com');
      setEmailTestResult({
        tested: true,
        success: res.success,
        message: res.message,
        remainingQuota: res.remainingQuota,
      });
    } finally {
      setTestingEmail(false);
    }
  };

  const safeSheetHref = sheetInput.trim().startsWith('https://')
    ? sheetInput.trim()
    : DEFAULT_SPREADSHEET_URL;

  const isSheetShortlink = isShortlinkUrl(sheetInput.trim());
  const isGasShortlink = isShortlinkUrl(urlInput.trim());

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Panel Kesehatan Sistem, Sinkronisasi Versi Code.gs & Backup Manual Google Sheets (v1.8.0) */}
      <section className="rounded-xl border border-emerald-200/90 bg-white/95 p-6 backdrop-blur-md transition-colors duration-200 lg:col-span-2 dark:border-emerald-800/80 dark:bg-[#062117]/95">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-emerald-100 pb-4 dark:border-emerald-900/70">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Kesehatan Sistem &amp; Backup Manual</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-600 dark:text-slate-300">
                Target {APP_VERSION} / Code.gs v{CODE_GS_VERSION}
              </span>
            </div>
            <h2 className="mt-1 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Activity className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
              <span>Cek Kesehatan Sistem, Sinkronisasi Versi Code.gs &amp; Backup Google Sheets</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Pantau keselarasan versi <span className="font-mono">Code.gs</span> live dengan aplikasi, kelengkapan 10 tab Google Sheets, status penyimpanan file modul di Server Resmi, serta buat salinan cadangan Google Sheets secara manual kapan saja.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={healthLoading}
              onClick={() => void handleRunHealthCheck()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/60 whitespace-nowrap"
            >
              {healthLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-emerald-700" />
              ) : (
                <RefreshCw className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              )}
              <span>{healthLoading ? 'Memeriksa...' : 'Periksa Kesehatan Sistem'}</span>
            </button>

            <button
              type="button"
              disabled={backupBusy || !canManageDatabase || mode !== 'gas' || !(urlInput.trim() || gasUrl.trim())}
              onClick={() => void handleManualBackupNow()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
            >
              {backupBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CloudUpload className="h-4 w-4" />
              )}
              <span>{backupBusy ? 'Membuat Backup...' : 'Backup Sekarang'}</span>
            </button>
          </div>
        </div>

        {backupResult && (
          <div
            className={`mt-4 flex flex-wrap items-start justify-between gap-3 rounded-xl border p-4 text-xs ${
              backupResult.success
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-100'
                : 'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {backupResult.success ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              )}
              <div>
                <p className="font-bold">{backupResult.message}</p>
                {backupResult.backupName && (
                  <p className="mt-0.5 font-mono text-[11px] opacity-90">
                    {backupResult.backupName}
                    {backupResult.backupAt ? ` · ${formatDateTimeIndo(backupResult.backupAt)}` : ''}
                  </p>
                )}
              </div>
            </div>
            {backupResult.backupUrl && (
              <a
                href={backupResult.backupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#064E3B] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#065F46] whitespace-nowrap"
              >
                <span>Buka Backup di Drive</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}

        {healthReport ? (
          <div className="mt-4 space-y-4">
            <div
              className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium ${
                healthReport.mode === 'demo'
                  ? 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200'
                  : healthReport.gasReachable && healthReport.versionSynced && healthReport.allTabsOk
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100'
                  : 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100'
              }`}
            >
              {healthReport.gasReachable && healthReport.versionSynced && healthReport.allTabsOk ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              )}
              <div>
                <p className="font-bold">{healthReport.message}</p>
                <p className="mt-0.5 text-[11px] opacity-80">
                  Terakhir diperiksa: {formatDateTimeIndo(healthReport.checkedAt)}
                  {healthReport.spreadsheetName ? ` · Spreadsheet: ${healthReport.spreadsheetName}` : ''}
                </p>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-4">
              <div className="rounded-xl border border-emerald-200/80 bg-[#F2F7F4] p-3.5 dark:border-emerald-800/70 dark:bg-[#031A12]">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-emerald-200/70">
                  Sinkronisasi Versi Code.gs
                </p>
                <p className="mt-1 font-mono text-sm font-bold text-slate-900 dark:text-white">
                  {healthReport.liveCodeGsVersion ? `v${healthReport.liveCodeGsVersion}` : 'Belum Terdeteksi'}
                </p>
                <p
                  className={`mt-1 text-[11px] font-semibold ${
                    healthReport.versionSynced
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {healthReport.versionSynced
                    ? `Sinkron dengan ${APP_VERSION}`
                    : `Target: Code.gs v${CODE_GS_VERSION}`}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-200/80 bg-[#F2F7F4] p-3.5 dark:border-emerald-800/70 dark:bg-[#031A12]">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-emerald-200/70">
                  Struktur 10 Tab Sheets
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {healthReport.tabs.length > 0
                    ? `${healthReport.tabs.filter((t) => t.ok).length}/${healthReport.tabs.length} Tab Siap`
                    : healthReport.endpointUpToDate
                    ? 'Tidak Tersedia'
                    : 'Perlu Update Code.gs'}
                </p>
                <p className="mt-1 text-[11px] text-slate-600 dark:text-emerald-200/75">
                  {healthReport.allTabsOk
                    ? `Seluruh kolom sesuai ${APP_VERSION}`
                    : 'Jalankan setupDatabase bila ada tab kurang'}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-200/80 bg-[#F2F7F4] p-3.5 dark:border-emerald-800/70 dark:bg-[#031A12]">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-emerald-200/70">
                  Email (MailApp) &amp; Drive
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {healthReport.mailAuthorized === undefined
                    ? '-'
                    : healthReport.mailAuthorized
                    ? `Aktif (Sisa ${healthReport.mailRemainingQuota ?? '?'})`
                    : 'Perlu Izin'}
                </p>
                <p className="mt-1 text-[11px] text-slate-600 dark:text-emerald-200/75">
                  Drive:{' '}
                  {healthReport.driveOk === undefined
                    ? '-'
                    : healthReport.driveOk
                    ? 'Terhubung'
                    : 'Periksa Izin Drive'}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-200/80 bg-[#F2F7F4] p-3.5 dark:border-emerald-800/70 dark:bg-[#031A12]">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-emerald-200/70">
                  Server Resmi &amp; File Modul
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {healthReport.server.online ? 'Aktif' : 'Tidak Terdeteksi'}
                </p>
                <p className="mt-1 text-[11px] text-slate-600 dark:text-emerald-200/75">
                  {healthReport.server.storage
                    ? `${healthReport.server.storage.persistentFileCount} file permanen · ${
                        healthReport.server.storage.inSync ? 'Sinkron' : 'Perlu Sinkron'
                      }`
                    : healthReport.server.online
                    ? `Token: ${healthReport.server.tokenConfigured ? 'Siap' : 'Belum Diatur'}`
                    : 'Mode statis / hosting PHP'}
                </p>
              </div>
            </div>

            {healthReport.tabs.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-emerald-900/70">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] font-semibold text-slate-600 dark:bg-[#031A12] dark:text-emerald-200">
                    <tr>
                      <th className="px-3.5 py-2">Nama Tab</th>
                      <th className="px-3.5 py-2">Baris Data</th>
                      <th className="px-3.5 py-2">Kolom (Aktual / Target)</th>
                      <th className="px-3.5 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-emerald-900/50">
                    {healthReport.tabs.map((tab) => (
                      <tr key={tab.name} className="bg-white dark:bg-[#062117]">
                        <td className="px-3.5 py-2 font-mono font-semibold text-slate-800 dark:text-emerald-100">
                          {tab.name}
                        </td>
                        <td className="px-3.5 py-2 tabular-nums text-slate-600 dark:text-slate-300">
                          {tab.rows}
                        </td>
                        <td className="px-3.5 py-2 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {tab.cols} / {tab.expectedCols}
                        </td>
                        <td className="px-3.5 py-2 font-semibold">
                          {tab.ok ? (
                            <span className="text-emerald-700 dark:text-emerald-300">Siap</span>
                          ) : (
                            <span className="text-amber-700 dark:text-amber-300">
                              {tab.exists ? 'Kolom Kurang' : 'Belum Ada'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-[11px] text-slate-600 dark:border-emerald-900/70 dark:bg-[#031A12] dark:text-emerald-200/80">
              <span>
                <strong>Backup Drive Terakhir (Manual):</strong>{' '}
                {healthReport.lastBackupAt
                  ? `${formatDateTimeIndo(healthReport.lastBackupAt)}${healthReport.lastBackupBy ? ` oleh ${healthReport.lastBackupBy}` : ''}${
                      healthReport.lastBackupName ? ` — ${healthReport.lastBackupName}` : ''
                    }`
                  : 'Belum ada catatan backup manual. Klik "Backup Sekarang" untuk membuat salinan pertama.'}
              </span>
              {healthReport.lastBackupUrl &&
                /^https:\/\/(?:docs|drive)\.google\.com\//i.test(healthReport.lastBackupUrl) && (
                  <a
                    href={healthReport.lastBackupUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                  >
                    <span>Buka Backup</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-emerald-300 bg-[#F2F7F4] px-4 py-3 text-xs text-slate-600 dark:border-emerald-800 dark:bg-[#031A12] dark:text-slate-300">
            <span>
              Klik <strong>Periksa Kesehatan Sistem</strong> untuk mengecek sinkronisasi versi <span className="font-mono">Code.gs v{CODE_GS_VERSION}</span>, struktur 10 tab, kuota email, dan status Server Resmi. Klik <strong>Backup Sekarang</strong> untuk mencadangkan Google Sheets ke Google Drive secara manual.
            </span>
          </div>
        )}
      </section>

      {/* Pengaturan Koneksi Database Google Sheets */}
      <section className="rounded-xl border border-emerald-200/90 bg-white/95 p-6 backdrop-blur-md transition-colors duration-200 dark:border-emerald-800/80 dark:bg-[#062117]/95">
        <div className="flex items-center gap-2.5">
          <Database className="h-5 w-5 text-emerald-800 dark:text-emerald-400" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Pengaturan Database Google Sheets
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Atur link file Google Spreadsheet utama, URL Web App Apps Script, sinkronkan tab sheet, atau unduh template kosong. Mendukung pemendek link (s.id, bit.ly, dll.).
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
          {!canManageDatabase && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-200">
              Mode baca saja: Super Admin menonaktifkan izin ubah koneksi database untuk role Anda.
            </div>
          )}
          <fieldset disabled={!canManageDatabase} className="space-y-4 disabled:opacity-75">
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="db-spreadsheet-url"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Link Database Google Spreadsheet
              </label>
              <div className="flex items-center gap-2">
                {isSheetShortlink && (
                  <button
                    type="button"
                    onClick={handleResolveSheetUrl}
                    disabled={resolvingSheet}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                  >
                    <Link2 className="h-3 w-3" />
                    <span>{resolvingSheet ? 'Mengurai...' : 'Urai Shortlink'}</span>
                  </button>
                )}
                <a
                  href={safeSheetHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                >
                  <span>Buka Sheets</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
            <input
              id="db-spreadsheet-url"
              type="text"
              value={sheetInput}
              onChange={(e) => setSheetInput(e.target.value)}
              placeholder="Contoh: https://s.id/ahamath-db atau docs.google.com/spreadsheets/d/..."
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-emerald-200 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            {isSheetShortlink && (
              <div className="mt-1.5 flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200">
                <Link2 className="h-3 w-3 text-emerald-700 dark:text-emerald-400" />
                <span>Terdeteksi tautan pemendek link (s.id/bit.ly). Sistem otomatis mengurai ke URL Google Spreadsheet resmi saat disimpan.</span>
              </div>
            )}
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Link spreadsheet target yang digunakan oleh <span className="font-mono">Code.gs</span> untuk menyimpan lisensi dan log.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="db-gas-url"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                URL Web App Google Apps Script (/exec)
              </label>
              {isGasShortlink && (
                <button
                  type="button"
                  onClick={handleResolveGasUrl}
                  disabled={resolvingGas}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                >
                  <Link2 className="h-3 w-3" />
                  <span>{resolvingGas ? 'Mengurai...' : 'Urai Shortlink'}</span>
                </button>
              )}
            </div>
            <input
              id="db-gas-url"
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Contoh: https://s.id/ahamath-gas atau script.google.com/macros/s/.../exec"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-emerald-200 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            {isGasShortlink && (
              <div className="mt-1.5 flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200">
                <Link2 className="h-3 w-3 text-emerald-700 dark:text-emerald-400" />
                <span>Terdeteksi shortlink Apps Script. Otomatis diurai ke endpoint /exec tujuan untuk mencegah error 302 redirect.</span>
              </div>
            )}
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Bawaan aplikasi sudah langsung terhubung ke server AHA MATH LAB. Kosongkan URL ini jika ingin beralih ke Mode Demo Lokal.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="submit"
              className="min-h-[44px] rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] whitespace-nowrap"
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
              disabled={!urlInput.trim() || savingAllSettings || !canManageDatabase}
              onClick={async () => {
                setSavingAllSettings(true);
                setSaveAllFeedback(null);
                try {
                  const finalSheet = sheetInput.trim() || DEFAULT_SPREADSHEET_URL;
                  const finalGas = urlInput.trim();
                  const curCfg = loadSiteConfig();
                  const nextCfg = {
                    ...curCfg,
                    excelAdminPassword: excelAdminPassword.trim() || curCfg.excelAdminPassword || DEFAULT_EXCEL_ADMIN_PASSWORD,
                  };
                  onSaveConnection({ gasUrl: finalGas, spreadsheetUrl: finalSheet });
                  const res = await syncAllSettingsToSpreadsheet({
                    gasUrl: finalGas,
                    spreadsheetUrl: finalSheet,
                    defaultValidityDays: validityInput,
                    rolePermissions,
                    siteConfig: nextCfg,
                  });
                  setSaveAllFeedback({ ok: res.synced, text: res.message });
                } catch (err) {
                  setSaveAllFeedback({
                    ok: false,
                    text: err instanceof Error ? err.message : 'Gagal menyimpan semua pengaturan ke Google Spreadsheet.',
                  });
                } finally {
                  setSavingAllSettings(false);
                }
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-50 whitespace-nowrap"
            >
              {savingAllSettings ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CloudUpload className="h-4 w-4" />
              )}
              <span>
                {savingAllSettings
                  ? 'Menyimpan Semua Pengaturan...'
                  : 'Simpan Semua Pengaturan ke Google Spreadsheet'}
              </span>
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
          {saveAllFeedback && (
            <div
              className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium leading-relaxed ${
                saveAllFeedback.ok
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-100'
                  : 'border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-100'
              }`}
            >
              {saveAllFeedback.text}
            </div>
          )}
          </fieldset>
        </form>

        <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
          <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
            Unduh Template Database &amp; Cadangan Excel / CSV
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Format <span className="font-mono font-semibold">.xlsx</span> sudah memuat <strong>10 tab</strong> database terbaru ({APP_VERSION} · <span className="font-mono">Code.gs v{CODE_GS_VERSION}</span>) yang sinkron penuh: <strong>Lisensi</strong> (16 kolom termasuk <span className="font-mono">Max_Slots</span>, <span className="font-mono">Extra_Slots_Json</span>, <span className="font-mono">Email_Klien</span>, <span className="font-mono">No_WhatsApp</span>, <span className="font-mono">Last_Reminder_At</span>), <strong>Pembelian</strong> (30 kolom), <strong>Log_Aktivitas</strong>, <strong>Histori_Penggunaan</strong> (9 kolom status Sudah/Belum Digunakan &amp; hasil validasi prefix), <strong>Admin</strong>, <strong>Pengaturan</strong> (kunci <span className="font-mono">{APP_VERSION}</span>, <span className="font-mono">script_version: {CODE_GS_VERSION}</span>, kunci harian 1 hari kalender, &amp; statistik pengunjung), <strong>Referensi_Kode_Modul</strong> (9 kol dinamis), <strong>Prefix_Lisensi</strong> (rahasia khusus Admin), <strong>Metode_Pembayaran</strong>, serta <strong>Chat_Pesan</strong> (12 kol).
          </p>

          <div className="mt-3 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={downloadEmptyExcelDatabaseTemplate}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-950 transition-colors hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200 dark:hover:bg-emerald-900/60 whitespace-nowrap"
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
                  usageHistory,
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
      <section className="rounded-xl border border-emerald-200/90 bg-white/95 p-6 backdrop-blur-md transition-colors duration-200 dark:border-emerald-800/80 dark:bg-[#062117]/95">
        <div className="flex items-center gap-2.5">
          <CalendarClock className="h-5 w-5 text-emerald-800 dark:text-emerald-400" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Pengaturan Lama Masa Berlaku Lisensi
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Siklus masa berlaku lisensi AHA MATH LAB adalah tahunan (minimal 365 hari / 1 Tahun, atau Selamanya).
        </p>

        <form onSubmit={handleSaveValidity} className="mt-5 space-y-4">
          <fieldset disabled={!canManageDatabase} className="space-y-4 disabled:opacity-75">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {VALIDITY_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setValidityInput(preset.value)}
                className={`min-h-[44px] rounded-lg border px-3.5 py-2 text-left text-xs font-semibold transition-colors duration-200 ${
                  validityInput === preset.value
                    ? 'border-emerald-700 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-900/60 dark:text-emerald-100'
                    : 'border-emerald-200 bg-white text-slate-700 hover:bg-emerald-50/50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-slate-200 dark:hover:bg-emerald-900/60'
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
              Atau Masukkan Jumlah Hari Kustom (Minimal 365 Hari / Kosong = Selamanya)
            </label>
            <input
              id="custom-validity-days"
              type="number"
              min={365}
              step={365}
              max={3650}
              value={validityInput}
              onChange={(e) => setValidityInput(e.target.value)}
              placeholder="Contoh: 365 (1 Tahun) atau 730 (2 Tahun)"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-emerald-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          <button
            type="submit"
            disabled={savingValidity}
            className="min-h-[44px] rounded-lg bg-[#064E3B] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60"
          >
            {savingValidity ? 'Menyimpan...' : 'Simpan Pengaturan Masa Berlaku'}
          </button>
          </fieldset>
        </form>

        <div className="mt-6 border-t border-emerald-200/80 pt-5 dark:border-emerald-800/70">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-emerald-800 dark:text-emerald-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Password Admin di Excel VBA (Default: {DEFAULT_EXCEL_ADMIN_PASSWORD})
              </h3>
            </div>
            <button
              type="button"
              onClick={async () => {
                setExcelAdminPassword(DEFAULT_EXCEL_ADMIN_PASSWORD);
                const cur = loadSiteConfig();
                const nextCfg = { ...cur, excelAdminPassword: DEFAULT_EXCEL_ADMIN_PASSWORD };
                saveSiteConfig(nextCfg);
                if (mode === 'gas') {
                  const cloud = await syncSiteConfigToSpreadsheet(nextCfg);
                  setExcelPwdFeedback(
                    cloud.synced
                      ? `Password Admin Excel direset ke default (${DEFAULT_EXCEL_ADMIN_PASSWORD}) dan tersimpan di database.`
                      : `Password direset ke default lokal (${DEFAULT_EXCEL_ADMIN_PASSWORD}). ${cloud.message}`
                  );
                } else {
                  setExcelPwdFeedback(
                    `Password Admin Excel direset ke default (${DEFAULT_EXCEL_ADMIN_PASSWORD}).`
                  );
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-200"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset Default</span>
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Digunakan untuk membuka proteksi worksheet dan masuk ke Mode Edit Admin pada file Excel (<code>.xlsm</code> dan <strong>Generator Excel VBA</strong>).
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <input
                type={showExcelAdminPassword ? 'text' : 'password'}
                value={excelAdminPassword}
                onChange={(e) => {
                  setExcelAdminPassword(e.target.value);
                  setExcelPwdFeedback('');
                }}
                placeholder={DEFAULT_EXCEL_ADMIN_PASSWORD}
                className="min-h-[42px] w-full rounded-lg border border-emerald-200 bg-white py-2 pl-3.5 pr-10 font-mono text-xs font-bold text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
              />
              <button
                type="button"
                onClick={() => setShowExcelAdminPassword((v) => !v)}
                aria-label={
                  showExcelAdminPassword ? 'Sembunyikan password admin Excel' : 'Lihat password admin Excel'
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-800 dark:text-emerald-300 dark:hover:text-white"
              >
                {showExcelAdminPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <button
              type="button"
              onClick={async () => {
                const clean = excelAdminPassword.trim() || DEFAULT_EXCEL_ADMIN_PASSWORD;
                const cur = loadSiteConfig();
                const nextCfg = { ...cur, excelAdminPassword: clean };
                const res = saveSiteConfig(nextCfg);
                if (res.ok) {
                  setExcelAdminPassword(clean);
                  if (mode === 'gas') {
                    const cloud = await syncSiteConfigToSpreadsheet(nextCfg);
                    setExcelPwdFeedback(
                      cloud.synced
                        ? `Password Admin Excel tersimpan (${clean}) & disinkronkan ke database.`
                        : `Tersimpan lokal (${clean}). ${cloud.message}`
                    );
                  } else {
                    setExcelPwdFeedback(`Password Admin Excel tersimpan (${clean}).`);
                  }
                } else {
                  setExcelPwdFeedback(res.error || 'Gagal menyimpan password Admin Excel.');
                }
              }}
              className="min-h-[42px] rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] whitespace-nowrap"
            >
              Simpan Password Excel
            </button>
          </div>
          {excelPwdFeedback && (
            <p className="mt-2 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
              {excelPwdFeedback}
            </p>
          )}
        </div>
      </section>

      {/* Pengujian & Panduan Akses Server Lokal Port 9510 */}
      <section className="rounded-xl border border-emerald-200/90 bg-white/95 p-6 backdrop-blur-md transition-colors duration-200 lg:col-span-2 dark:border-emerald-800/80 dark:bg-[#062117]/95">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-emerald-100 pb-4 dark:border-emerald-900/70">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <Server className="h-3.5 w-3.5" />
              <span>Server Lokal Mandiri · Port 9510</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-600 dark:text-slate-300">Dual-Stack (localhost &amp; 127.0.0.1)</span>
            </div>
            <h2 className="mt-1 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Globe className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <span>Status &amp; Solusi Akses Server Lokal Port 9510</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Solusi lengkap jika Anda tidak bisa membuka alamat lokal di browser, termasuk launcher batch 1-klik untuk Windows.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={portTesting}
              onClick={handleTestPort9510}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              {portTesting ? <Loader2 className="h-4 w-4 animate-spin text-emerald-600" /> : <RefreshCw className="h-4 w-4 text-emerald-600" />}
              <span>{portTesting ? 'Memeriksa Port 9510...' : 'Uji Koneksi Port 9510'}</span>
            </button>

            <button
              type="button"
              onClick={downloadBatchLauncher}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shadow-sm"
            >
              <Download className="h-4 w-4" />
              <span>Unduh Launcher .bat (Windows)</span>
            </button>
          </div>
        </div>

        {portResult && (
          <div
            className={`mt-4 flex items-start gap-3 rounded-xl border p-4 text-xs ${
              portResult.online
                ? 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
            }`}
          >
            {portResult.online ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            )}
            <div>
              <p className="font-bold">{portResult.online ? 'Server Lokal Port 9510 Berhasil Terdeteksi' : 'Pemberitahuan Diagnostik Server Lokal'}</p>
              <p className="mt-0.5 opacity-90">{portResult.message}</p>
              {portResult.online && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <a
                    href="http://localhost:9510"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded bg-white px-2 py-1 font-mono font-bold text-emerald-800 shadow-sm hover:underline dark:bg-slate-900 dark:text-emerald-300"
                  >
                    <span>http://localhost:9510</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href="http://127.0.0.1:9510"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded bg-white px-2 py-1 font-mono font-bold text-emerald-800 shadow-sm hover:underline dark:bg-slate-900 dark:text-emerald-300"
                  >
                    <span>http://127.0.0.1:9510</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-emerald-200/80 bg-[#F2F7F4] p-4 dark:border-emerald-800/70 dark:bg-[#031A12]">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-900 dark:bg-emerald-900 dark:text-emerald-200">1</span>
              <span className="text-xs">Masalah IPv6 Windows</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Di beberapa instalasi Windows, browser memetakan <span className="font-mono">localhost</span> ke alamat IPv6 <span className="font-mono">::1</span>. Jika tidak bisa dibuka, buka langsung alamat IP angka:
            </p>
            <div className="mt-2.5 rounded-lg border border-emerald-200 bg-white p-2 font-mono text-[11px] font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-300">
              http://127.0.0.1:9510
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">2</span>
              <span className="text-xs">Launcher 1-Klik (.bat)</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Cukup unduh <span className="font-mono font-semibold">Jalankan_Server_Lokal_Port_9510.bat</span>, letakkan di folder aplikasi, lalu klik dua kali. File batch otomatis melakukan pemeriksaan Node.js, build, dan menjalankan port 9510.
            </p>
            <button
              type="button"
              onClick={downloadBatchLauncher}
              className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Unduh File .bat</span>
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-purple-100 text-[11px] font-bold text-purple-800 dark:bg-purple-900 dark:text-purple-200">3</span>
              <span className="text-xs">Perintah Terminal Manual</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Jika menggunakan terminal (Command Prompt, PowerShell, VS Code):
            </p>
            <div className="mt-2 space-y-1.5 font-mono text-[11px]">
              <div className="rounded bg-slate-900 px-2 py-1 text-slate-200">npm run build</div>
              <div className="rounded bg-slate-900 px-2 py-1 text-emerald-400">node local-server.mjs</div>
            </div>
          </div>
        </div>
      </section>

      {/* Google Apps Script Backend (Code.gs) Dipindahkan ke Halaman Database */}
      <section className="rounded-xl border border-emerald-200/90 bg-white/95 p-6 backdrop-blur-md transition-colors duration-200 lg:col-span-2 dark:border-emerald-800/80 dark:bg-[#062117]/95">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-emerald-100 pb-4 dark:border-emerald-900/70">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <Lock className="h-3.5 w-3.5" />
              <span>Backend Database · Google Apps Script</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-600 dark:text-slate-300">
                Code.gs v{CODE_GS_VERSION} (App {APP_VERSION})
              </span>
            </div>
            <h2 className="mt-1 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <FileCode2 className="h-5 w-5 text-emerald-800 dark:text-emerald-400" />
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
              Panel <span className="font-mono font-semibold">Code.gs v{CODE_GS_VERSION} ({APP_VERSION})</span> sedang disembunyikan (minimized).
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
            <div className="mt-4 rounded-xl border border-emerald-200/80 bg-[#F2F7F4] p-4 text-xs leading-relaxed text-slate-700 dark:border-emerald-800/80 dark:bg-[#031A12] dark:text-slate-300">
              <ol className="space-y-1.5">
                <li>
                  <strong>1. Link Database Tertanam Otomatis:</strong>{' '}
                  <span className="font-mono">Code.gs v{CODE_GS_VERSION}</span> (App {APP_VERSION}) sudah menyertakan URL &amp; ID Google Spreadsheet database Anda (
                  <span className="font-mono break-all text-emerald-800 dark:text-emerald-300">
                    {activeSheetForScript}
                  </span>
                  ).
                </li>
                <li>
                  <strong>2. Pasang &amp; Selaraskan di Apps Script:</strong> Buka Google Sheets &rarr;{' '}
                  <span className="font-mono font-semibold">Extensions &gt; Apps Script</span>, tempel seluruh kode <strong>Code.gs v{CODE_GS_VERSION}</strong>, simpan, lalu jalankan fungsi{' '}
                  <span className="font-mono font-semibold">setupDatabase</span> (otomatis membentuk <strong>10 tab</strong> termasuk tab baru <span className="font-mono">Histori_Penggunaan</span> 9 kol, <span className="font-mono">Lisensi</span> 16 kol, <span className="font-mono">Pembelian</span> 30 kol, <span className="font-mono">Referensi_Kode_Modul</span> 9 kol, <span className="font-mono">Prefix_Lisensi</span>, <span className="font-mono">Metode_Pembayaran</span>, <span className="font-mono">Chat_Pesan</span> 12 kol, validasi prefix + aturan 1 hari kalender, serta opsi jalankan <span className="font-mono font-semibold">installExpiryReminderTrigger</span>).
                </li>
                <li>
                  <strong>3. Izinkan MailApp &amp; Deploy Web App Terbaru:</strong> Jalankan fungsi <span className="font-mono font-semibold">setupDatabase</span> (atau <span className="font-mono font-semibold">testEmailSetup</span>) di Apps Script Editor agar dialog izin pengiriman email (<span className="font-mono">MailApp</span>) disetujui. Setelah itu klik{' '}
                  <span className="font-mono font-semibold">Deploy &gt; Manage deployments &gt; Edit &gt; New version</span> (Execute as: <strong>Me</strong>, Who has access: <strong>Anyone</strong>) agar bukti pesanan, bukti bayar ke <span className="font-mono">admin@aha-mathlab.com</span> &amp; <span className="font-mono">poncow@aha-mathlab.com</span>, validasi pesanan, pengingat email H-14, dan lampiran Excel VBA (.xlsm) terkirim otomatis.
                </li>
              </ol>

              {/* Panel Uji Pengiriman Email */}
              <div className="mt-4 rounded-xl border border-emerald-300/70 bg-white/90 p-3.5 dark:border-emerald-800 dark:bg-[#062117]">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                  <Mail className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  <span>Uji Pengiriman Email Langsung (Endpoint test_email · Code.gs v{CODE_GS_VERSION})</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                  Verifikasi bahwa Web App Google Apps Script Anda sudah memiliki izin <span className="font-mono">MailApp/GmailApp</span> dan dapat mengirim email ke pembeli &amp; admin.
                </p>
                <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="email"
                    value={testEmailTarget}
                    onChange={(e) => setTestEmailTarget(e.target.value)}
                    placeholder="Email tujuan uji (mis. admin@aha-mathlab.com)"
                    className="min-h-[40px] flex-1 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-slate-100"
                  />
                  <button
                    type="button"
                    disabled={testingEmail || (!urlInput.trim() && !gasUrl.trim())}
                    onClick={() => void handleTestEmailDelivery()}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                  >
                    {testingEmail ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>{testingEmail ? 'Mengirim Email Uji...' : 'Tes Kirim Email'}</span>
                  </button>
                </div>
                {emailTestResult && (
                  <div
                    className={`mt-2.5 flex items-start gap-2 rounded-lg border px-3 py-2 text-[11px] ${
                      emailTestResult.success
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                        : 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                    }`}
                  >
                    {emailTestResult.success ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    )}
                    <div>
                      <p className="font-semibold">{emailTestResult.message}</p>
                      {!emailTestResult.success && (
                        <p className="mt-0.5 opacity-85">
                          Ikuti panduan otorisasi <span className="font-mono font-semibold">script.send_mail</span> di bawah ini lalu klik <strong>Tes Kirim Email</strong> lagi.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div className="mt-3 border-t border-emerald-200/70 pt-2.5 dark:border-emerald-800/70">
                  <button
                    type="button"
                    onClick={() => setShowMailAuthGuide((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-900 hover:underline dark:text-emerald-300"
                  >
                    {showMailAuthGuide ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    <span>Panduan Mengatasi Error Izin script.send_mail &amp; Manifest appsscript.json</span>
                  </button>

                  {(showMailAuthGuide || (emailTestResult && !emailTestResult.success)) && (
                    <div className="mt-2.5 space-y-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-[11px] leading-relaxed text-slate-800 dark:border-amber-800/70 dark:bg-amber-950/35 dark:text-slate-200">
                      <p className="font-bold text-amber-950 dark:text-amber-200">
                        Wajib dilakukan jika muncul error <span className="font-mono">Required permissions: script.send_mail</span>:
                      </p>
                      <ol className="list-decimal space-y-1 pl-4">
                        <li>
                          Buka Google Spreadsheet &rarr; <span className="font-mono font-semibold">Extensions &gt; Apps Script</span>, lalu pastikan kode <strong>Code.gs v{CODE_GS_VERSION}</strong> sudah ditempel dan disimpan (<span className="font-mono">Ctrl+S</span>).
                        </li>
                        <li>
                          Klik ikon roda gigi <strong>Project Settings</strong> &rarr; centang <strong>Show &quot;appsscript.json&quot; manifest file in editor</strong>, buka file <span className="font-mono font-semibold">appsscript.json</span> dan ganti isinya dengan manifest di bawah (agar scope <span className="font-mono">script.send_mail</span> &amp; <span className="font-mono">USER_DEPLOYING</span> aktif).
                        </li>
                        <li>
                          Kembali ke <span className="font-mono font-semibold">Code.gs</span>, pada dropdown fungsi di toolbar atas pilih <span className="font-mono font-semibold">otorisasiEmail</span> (atau <span className="font-mono font-semibold">setupDatabase</span>) lalu klik <strong>Run</strong> &rarr; <strong>Review permissions</strong> &rarr; pilih akun Google &rarr; <strong>Advanced</strong> &rarr; <strong>Go to ...</strong> &rarr; <strong>centang izin kirim email</strong> &rarr; <strong>Allow</strong>.
                        </li>
                        <li>
                          Klik <strong>Deploy &gt; Manage deployments &gt; ikon Edit (pensil) &gt; Version: <code>New version</code></strong> &rarr; pastikan <strong>Execute as: Me</strong> &amp; <strong>Who has access: Anyone</strong> &rarr; klik <strong>Deploy</strong>.
                        </li>
                      </ol>

                      <div className="rounded-lg border border-slate-300 bg-[#031A12] p-2.5 text-emerald-50 dark:border-emerald-800">
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-bold text-emerald-300">
                            appsscript.json (Manifest OAuth &amp; Web App)
                          </span>
                          <button
                            type="button"
                            onClick={async () => {
                              await navigator.clipboard.writeText(APPSSCRIPT_JSON_MANIFEST);
                              setCopiedManifest(true);
                              setTimeout(() => setCopiedManifest(false), 2000);
                            }}
                            className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-emerald-600"
                          >
                            {copiedManifest ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                            <span>{copiedManifest ? 'appsscript.json Tersalin' : 'Salin appsscript.json'}</span>
                          </button>
                        </div>
                        <pre className="max-h-40 overflow-auto font-mono text-[10px] leading-snug text-emerald-100">
                          {APPSSCRIPT_JSON_MANIFEST}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
              <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                Code.gs v{CODE_GS_VERSION} (App {APP_VERSION}) · AHA MATH LAB Backend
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
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] whitespace-nowrap"
                >
                  {copiedCodeGs ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  <span>{copiedCodeGs ? 'Code.gs Tersalin' : 'Salin Code.gs'}</span>
                </button>
              </div>
            </div>

            {codeGsPrefs.showCode ? (
              <pre className="mt-3 max-h-[420px] overflow-auto rounded-xl border border-emerald-200 bg-[#031A12] p-4 font-mono text-xs leading-relaxed text-emerald-50 dark:border-emerald-800/80">
                {codeGsSource}
              </pre>
            ) : (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-emerald-300 bg-[#F2F7F4] px-4 py-3 text-xs text-slate-600 dark:border-emerald-800 dark:bg-[#031A12] dark:text-slate-300">
                <span>
                  Kode sumber <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">Code.gs</span> sedang disembunyikan. Klik <strong>Salin Code.gs</strong>, <strong>Unduh Code.gs</strong>, atau <strong>Tampilkan Script</strong>.
                </span>
                <button
                  type="button"
                  onClick={() => setCodeGsPrefs((p) => ({ ...p, showCode: true }))}
                  className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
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
