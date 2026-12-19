import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Database,
  DownloadCloud,
  ExternalLink,
  Eye,
  EyeOff,
  FileDown,
  HardDrive,
  KeyRound,
  Loader2,
  Moon,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Link2,
  UploadCloud,
  WifiOff,
  X,
} from 'lucide-react';
import bgImage from '../assets/images/aha_math_bg_1797102624571.jpg';
import showcaseImg from '../assets/images/aha_math_showcase_1797102625590.jpg';
import { APP_VERSION } from '../data/versionHistory';
import {
  bootstrapServerDatabaseConnection,
  checkDatabaseConnection,
  getSavedGasUrl,
  getSavedRolePermissions,
  getSavedSpreadsheetUrl,
  isShortlinkUrl,
  loginAdmin,
  pullDataFromDatabase,
  pushDataToDatabase,
  resetConnectionDefaults,
  resolveShortlinkUrl,
  saveGasUrl,
  saveSpreadsheetUrl,
  syncDatabaseStructure,
} from '../services/licenseApi';
import { exportRoleGuideAndDocsPdf } from '../services/pdfExport';
import {
  calculateMonthlyRate,
  calculatePurchasePrice,
  PURCHASE_PACKAGES,
  type PurchasePackageId,
  type UserRole,
  type UserSession,
} from '../types/license';
import { PurchaseFlowView } from './PurchaseFlowView';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginScreenProps {
  onLoginSuccess: (session: UserSession) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
  theme,
  onToggleTheme,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [showPurchaseView, setShowPurchaseView] = useState(false);

  // Kalkulator estimasi harga tahunan (deklaratif WebMCP)
  const [calcPackageId, setCalcPackageId] = useState<PurchasePackageId>('satuan_1');
  const [calcYears, setCalcYears] = useState<1 | 2 | 3>(1);
  const [calcLabCount, setCalcLabCount] = useState<number>(1);
  const [calcResult, setCalcResult] = useState<string>('');

  // Pengaturan Database & GS tersembunyi di halaman login
  const [showHiddenSettings, setShowHiddenSettings] = useState(false);
  const [gasUrlInput, setGasUrlInput] = useState<string>(() => getSavedGasUrl());
  const [spreadsheetUrlInput, setSpreadsheetUrlInput] = useState<string>(() =>
    getSavedSpreadsheetUrl()
  );
  const [dbStatus, setDbStatus] = useState<'checking' | 'connected' | 'error' | 'demo'>(() =>
    getSavedGasUrl().trim() ? 'checking' : 'demo'
  );
  const [dbMessage, setDbMessage] = useState<string>('');
  const [serverPreconnected, setServerPreconnected] = useState(false);
  const [syncingDb, setSyncingDb] = useState(false);
  const [syncActionBusy, setSyncActionBusy] = useState<'push' | 'pull' | null>(null);
  const [syncNotice, setSyncNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [settingsFeedback, setSettingsFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const verifyConnection = useCallback(async (targetGasUrl: string, targetSheetUrl: string) => {
    setDbStatus('checking');
    const result = await checkDatabaseConnection(targetGasUrl, targetSheetUrl);
    setDbStatus(result.status);
    setDbMessage(result.message);
    setServerPreconnected(result.status === 'connected');
    return result;
  }, []);

  useEffect(() => {
    let mounted = true;
    setDbStatus('checking');
    void bootstrapServerDatabaseConnection().then((boot) => {
      if (!mounted) return;
      setGasUrlInput(boot.gasUrl);
      setSpreadsheetUrlInput(boot.spreadsheetUrl);
      setDbStatus(boot.status);
      setDbMessage(boot.message);
      setServerPreconnected(boot.serverPreconnected);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSaveAndTestConnection = async () => {
    setSettingsFeedback(null);
    let trimmedGas = gasUrlInput.trim();
    let trimmedSheet = spreadsheetUrlInput.trim();

    if (trimmedSheet && isShortlinkUrl(trimmedSheet)) {
      const res = await resolveShortlinkUrl(trimmedSheet);
      if (res.resolvedUrl) {
        trimmedSheet = res.resolvedUrl;
        setSpreadsheetUrlInput(trimmedSheet);
      }
    }

    if (trimmedGas && isShortlinkUrl(trimmedGas)) {
      const res = await resolveShortlinkUrl(trimmedGas);
      if (res.resolvedUrl) {
        trimmedGas = res.resolvedUrl;
        setGasUrlInput(trimmedGas);
      }
    }

    saveGasUrl(trimmedGas);
    saveSpreadsheetUrl(trimmedSheet);
    setSpreadsheetUrlInput(getSavedSpreadsheetUrl());

    const result = await verifyConnection(trimmedGas, getSavedSpreadsheetUrl());
    setSettingsFeedback({
      type: result.status === 'error' ? 'error' : 'success',
      text: result.message,
    });
  };

  const handleResetDefaults = async () => {
    setSettingsFeedback(null);
    const defaults = resetConnectionDefaults();
    setGasUrlInput(defaults.gasUrl);
    setSpreadsheetUrlInput(defaults.spreadsheetUrl);

    const result = await verifyConnection(defaults.gasUrl, defaults.spreadsheetUrl);
    setSettingsFeedback({
      type: result.status === 'error' ? 'error' : 'success',
      text:
        result.status === 'connected'
          ? 'Koneksi dikembalikan ke default AHA MATH LAB dan terhubung otomatis.'
          : result.message,
    });
  };

  const handleSyncDatabase = async () => {
    let trimmedGas = gasUrlInput.trim();
    let trimmedSheet = spreadsheetUrlInput.trim();

    if (!trimmedGas) {
      setSettingsFeedback({
        type: 'error',
        text: 'Isi URL Web App Apps Script terlebih dahulu sebelum sinkronisasi.',
      });
      return;
    }

    setSyncingDb(true);
    setSettingsFeedback(null);
    try {
      if (trimmedSheet && isShortlinkUrl(trimmedSheet)) {
        const resSheet = await resolveShortlinkUrl(trimmedSheet);
        if (resSheet.resolvedUrl) {
          trimmedSheet = resSheet.resolvedUrl;
          setSpreadsheetUrlInput(trimmedSheet);
        }
      }
      if (trimmedGas && isShortlinkUrl(trimmedGas)) {
        const resGas = await resolveShortlinkUrl(trimmedGas);
        if (resGas.resolvedUrl) {
          trimmedGas = resGas.resolvedUrl;
          setGasUrlInput(trimmedGas);
        }
      }

      saveGasUrl(trimmedGas);
      saveSpreadsheetUrl(trimmedSheet);
      const res = await syncDatabaseStructure(trimmedGas, getSavedSpreadsheetUrl());
      setSettingsFeedback({
        type: res.success ? 'success' : 'error',
        text: res.message || 'Struktur database berhasil diselaraskan.',
      });
      await verifyConnection(trimmedGas, getSavedSpreadsheetUrl());
    } catch (err) {
      setSettingsFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyelaraskan struktur database.',
      });
    } finally {
      setSyncingDb(false);
    }
  };

  const isPushingData = syncActionBusy === 'push';

  useEffect(() => {
    if (!isPushingData) return;
    const blockKeyboard = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
    };
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('keydown', blockKeyboard, true);
    window.addEventListener('keyup', blockKeyboard, true);
    window.addEventListener('keypress', blockKeyboard, true);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('keydown', blockKeyboard, true);
      window.removeEventListener('keyup', blockKeyboard, true);
      window.removeEventListener('keypress', blockKeyboard, true);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isPushingData]);

  const handlePushToDatabase = async () => {
    const targetGas = gasUrlInput.trim() || getSavedGasUrl().trim();
    if (!targetGas) {
      setSyncNotice({
        type: 'error',
        text: 'URL Web App Apps Script belum tersedia. Buka ikon pengaturan untuk menghubungkan database.',
      });
      return;
    }

    setSyncActionBusy('push');
    setSyncNotice(null);
    try {
      const res = await pushDataToDatabase(targetGas, spreadsheetUrlInput || getSavedSpreadsheetUrl());
      setDbStatus('connected');
      setServerPreconnected(true);
      setSyncNotice({
        type: 'success',
        text: `${res.message} (${res.syncedAt})`,
      });
    } catch (err) {
      setSyncNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengirim data ke database.',
      });
    } finally {
      setSyncActionBusy(null);
    }
  };

  const handlePullFromDatabase = async () => {
    const targetGas = gasUrlInput.trim() || getSavedGasUrl().trim();
    if (!targetGas) {
      setSyncNotice({
        type: 'error',
        text: 'URL Web App Apps Script belum tersedia. Buka ikon pengaturan untuk menghubungkan database.',
      });
      return;
    }

    setSyncActionBusy('pull');
    setSyncNotice(null);
    try {
      const res = await pullDataFromDatabase(targetGas, spreadsheetUrlInput || getSavedSpreadsheetUrl());
      setDbStatus('connected');
      setServerPreconnected(true);
      setSyncNotice({
        type: 'success',
        text: `${res.message} (${res.syncedAt})`,
      });
    } catch (err) {
      setSyncNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menarik data dari database.',
      });
    } finally {
      setSyncActionBusy(null);
    }
  };

  const handleUseDemoMode = async () => {
    setSettingsFeedback(null);
    saveGasUrl('');
    setGasUrlInput('');
    setServerPreconnected(false);
    const result = await verifyConnection('', getSavedSpreadsheetUrl());
    setSettingsFeedback({
      type: 'success',
      text: result.message,
    });
  };

  const executeLogin = async (targetMode: 'gas' | 'demo', bypassEmptyCheck = false) => {
    setError('');
    const trimmedUser = username.trim();
    const trimmedPass = password.trim();

    if (!trimmedUser || !trimmedPass) {
      if (bypassEmptyCheck && targetMode === 'demo') {
        setError(
          'Masukkan username dan password lokal untuk Masuk Lokal (misal: superadmin / super123 atau admin / admin123).'
        );
        return;
      }
      setError('Username dan password wajib diisi.');
      return;
    }

    const savedGasUrl = targetMode === 'gas' ? getSavedGasUrl().trim() : '';

    setLoading(true);
    try {
      const res = await loginAdmin(targetMode, savedGasUrl, trimmedUser, trimmedPass);
      if (!res.success) {
        setError(res.message || 'Username atau password tidak sesuai.');
        return;
      }
      const finalUsername = res.username || trimmedUser;
      const resolvedRole: UserRole =
        res.role === 'Super Admin' ||
        (!res.role && ['superadmin', 'admin'].includes(finalUsername.toLowerCase()))
          ? 'Super Admin'
          : 'Admin';
      onLoginSuccess({
        username: finalUsername,
        role: resolvedRole,
        mode: targetMode,
        loggedInAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const savedGasUrl = getSavedGasUrl().trim();
    const targetMode: 'gas' | 'demo' = savedGasUrl ? 'gas' : 'demo';
    await executeLogin(targetMode, false);
  };

  const handleLocalLogin = async () => {
    await executeLogin('demo', true);
  };

  const renderConnectionBadge = () => {
    const base =
      'inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold backdrop-blur-md transition-colors whitespace-nowrap shrink-0';

    if (dbStatus === 'checking') {
      return (
        <button
          type="button"
          onClick={() => void verifyConnection(getSavedGasUrl(), getSavedSpreadsheetUrl())}
          title="Memeriksa keterhubungan dengan database Google Sheets"
          className={`${base} border-white/20 bg-white/10 text-white hover:bg-white/20`}
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span className="hidden sm:inline">Cek Database...</span>
        </button>
      );
    }

    if (dbStatus === 'connected') {
      return (
        <button
          type="button"
          onClick={() => void verifyConnection(getSavedGasUrl(), getSavedSpreadsheetUrl())}
          title={dbMessage || 'Aplikasi terhubung dengan database Google Sheets'}
          className={`${base} border-emerald-400/40 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30`}
        >
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
          <span className="hidden sm:inline">Database Terhubung</span>
          <span className="sm:hidden">Terhubung</span>
        </button>
      );
    }

    if (dbStatus === 'error') {
      return (
        <button
          type="button"
          onClick={() => setShowHiddenSettings(true)}
          title={dbMessage || 'Tidak terhubung ke database — klik untuk periksa pengaturan'}
          className={`${base} border-red-400/45 bg-red-500/25 text-red-100 hover:bg-red-500/35`}
        >
          <WifiOff className="h-3.5 w-3.5 text-red-200" />
          <span className="hidden sm:inline">Database Tidak Terhubung</span>
          <span className="sm:hidden">Terputus</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => setShowHiddenSettings(true)}
        title={dbMessage || 'Mode Demo Lokal aktif'}
        className={`${base} border-amber-300/35 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30`}
      >
        <HardDrive className="h-3.5 w-3.5 text-amber-200" />
        <span className="hidden sm:inline">Mode Demo Lokal</span>
        <span className="sm:hidden">Lokal</span>
      </button>
    );
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#031A12] text-slate-900 dark:text-emerald-50">
      <img
        src={bgImage}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[#031A12]/80 backdrop-blur-[2px] dark:bg-[#02120C]/88"
      />

      <div
        aria-hidden={isPushingData}
        className={`relative z-10 flex min-h-screen flex-col ${
          isPushingData ? 'pointer-events-none select-none' : ''
        }`}
      >
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5 text-white">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-800 text-white shadow-sm ring-1 ring-emerald-400/30">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
              AHA MATH LAB
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPurchaseView((prev) => !prev)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                showPurchaseView
                  ? 'border-emerald-300 bg-white text-emerald-950 hover:bg-emerald-50'
                  : 'border-emerald-400/40 bg-emerald-800 text-white hover:bg-emerald-700'
              }`}
            >
              <ShoppingBag className="h-4 w-4" />
              <span>{showPurchaseView ? 'Kembali ke Login' : 'Beli Lisensi'}</span>
            </button>
            {renderConnectionBadge()}
            <button
              type="button"
              disabled={syncActionBusy !== null || dbStatus === 'checking'}
              onClick={() => void handlePushToDatabase()}
              title="Kirim Data lokal ke Database Google Sheets"
              aria-label="Kirim Data ke Database"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20 disabled:opacity-50"
            >
              <UploadCloud
                className={`h-4 w-4 ${syncActionBusy === 'push' ? 'animate-pulse text-emerald-300' : ''}`}
              />
            </button>
            <button
              type="button"
              disabled={syncActionBusy !== null || dbStatus === 'checking'}
              onClick={() => void handlePullFromDatabase()}
              title="Tarik Data terbaru dari Database Google Sheets"
              aria-label="Tarik Data dari Database"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20 disabled:opacity-50"
            >
              <DownloadCloud
                className={`h-4 w-4 ${
                  syncActionBusy === 'pull' ? 'animate-pulse text-emerald-300' : ''
                }`}
              />
            </button>
            <button
              type="button"
              onClick={() => setShowAboutModal(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/20 whitespace-nowrap"
            >
              <BookOpen className="h-4 w-4" />
              <span className="hidden md:inline">Tentang AHA MATH LAB</span>
              <span className="md:hidden">Tentang</span>
            </button>
            <PWAInstallButton />
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Ubah tema tampilan"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white backdrop-blur-md hover:bg-white/20"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {syncNotice && (
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <div
              role="status"
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-semibold backdrop-blur-md ${
                syncNotice.type === 'success'
                  ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-100'
                  : 'border-red-400/45 bg-red-500/25 text-red-100'
              }`}
            >
              <span>{syncNotice.text}</span>
              <button
                type="button"
                onClick={() => setSyncNotice(null)}
                aria-label="Tutup notifikasi sinkronisasi"
                className="rounded p-1 hover:bg-white/15"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {showPurchaseView ? (
          <PurchaseFlowView
            dbMode={dbStatus === 'connected' ? 'gas' : 'demo'}
            onBackToLogin={() => setShowPurchaseView(false)}
          />
        ) : (
        <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-8 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:py-10">
          {/* Panel Showcase Kiri */}
          <section className="overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#052419]/85 text-white shadow-2xl backdrop-blur-xl lg:col-span-5">
            <div className="relative h-48 w-full bg-[#031A12]">
              <img
                src={showcaseImg}
                alt="Visualisasi geometris AHA MATH LAB"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#052419] via-[#052419]/40 to-transparent" />
            </div>

            <div className="p-6 sm:p-7">
              <p className="text-xs font-semibold text-emerald-300">
                Manajemen Lisensi &amp; Aktivasi Perangkat · <span className="font-mono">{APP_VERSION}</span>
              </p>
              <h1
                className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl"
                style={{ textWrap: 'balance' }}
              >
                AHA MATH LAB License Control
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-emerald-100/80">
                Pantau kode lisensi, batasi aktivasi maksimal 2 perangkat per lisensi, kelola pembelian &amp; konfirmasi pembayaran admin, dan cetak sertifikat PDF langsung dari dashboard.
              </p>

              <button
                type="button"
                onClick={() => setShowPurchaseView(true)}
                className="mt-5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-emerald-400/40 bg-emerald-800/80 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Beli Lisensi / Cek Status Pembayaran</span>
              </button>

              <dl className="mt-5 space-y-2.5 border-t border-white/15 pt-4 text-xs">
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-emerald-200/70">Batas Perangkat</dt>
                  <dd className="font-mono font-semibold text-white tabular-nums">
                    2 Slot / Lisensi
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-emerald-200/70">Role Pengguna</dt>
                  <dd className="font-semibold text-white">Super Admin &amp; Admin</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-emerald-200/70">Status Database</dt>
                  <dd
                    className={`font-semibold ${
                      dbStatus === 'connected'
                        ? 'text-emerald-300'
                        : dbStatus === 'error'
                        ? 'text-red-300'
                        : dbStatus === 'demo'
                        ? 'text-amber-300'
                        : 'text-emerald-100'
                    }`}
                  >
                    {dbStatus === 'checking' && 'Memeriksa koneksi...'}
                    {dbStatus === 'connected' && 'Terhubung ke Google Sheets'}
                    {dbStatus === 'error' && 'Tidak terhubung ke Database'}
                    {dbStatus === 'demo' && 'Mode Demo Lokal'}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          {/* Panel Form Login Kanan — Default Hanya Username & Password, Setting DB & GS Disembunyikan */}
          <section className="rounded-2xl border border-emerald-900/15 bg-white/95 p-6 shadow-2xl backdrop-blur-xl transition-colors duration-200 sm:p-8 lg:col-span-7 dark:border-emerald-800/70 dark:bg-[#062117]/95">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <KeyRound className="h-5 w-5 text-emerald-800 dark:text-emerald-400" />
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Masuk Dashboard AHA MATH LAB
                </h2>
              </div>

              {/* Tombol tersembunyi/ringkas untuk membuka Setting Database & GS */}
              <button
                type="button"
                onClick={() => setShowHiddenSettings((prev) => !prev)}
                aria-expanded={showHiddenSettings}
                aria-label="Pengaturan Database dan Google Apps Script"
                title="Pengaturan Database & GS"
                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                  showHiddenSettings
                    ? 'border-emerald-700 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-transparent text-slate-400 hover:border-slate-200 hover:bg-slate-100 hover:text-slate-700 dark:text-emerald-300/60 dark:hover:border-emerald-800 dark:hover:bg-emerald-900/50 dark:hover:text-emerald-200'
                }`}
              >
                <Settings2 className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="username"
                  className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
                >
                  Username / Email
                </label>
                <input
                  id="username"
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username atau email"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-50 dark:placeholder:text-emerald-200/40"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-3.5 pr-11 text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-50 dark:placeholder:text-emerald-200/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                    className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:text-slate-800 dark:text-emerald-300/70 dark:hover:text-emerald-100"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200"
                >
                  {error}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>{loading ? 'Memverifikasi...' : 'Masuk'}</span>
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleLocalLogin()}
                  title="Masuk menggunakan database lokal di browser (tanpa menunggu Google Sheets)"
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-60 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-100 dark:hover:bg-emerald-900/70"
                >
                  <HardDrive className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <span>Masuk Lokal</span>
                </button>
              </div>
            </form>

            {/* Panel Tersembunyi: Setting Database & GS (hanya tampil saat tombol pengaturan ditekan) */}
            {showHiddenSettings && (
              <div className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-slate-50/90 p-4 text-xs transition-all duration-200 dark:border-emerald-800 dark:bg-emerald-950/80">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-emerald-900">
                  <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                    <Database className="h-4 w-4 text-emerald-800 dark:text-emerald-400" />
                    <span>Pengaturan Database &amp; Google Apps Script</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowHiddenSettings(false)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 dark:text-emerald-300/70 dark:hover:bg-emerald-900 dark:hover:text-emerald-100"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Sembunyikan</span>
                  </button>
                </div>

                {/* Status Koneksi Detail */}
                <div
                  className={`flex items-start justify-between gap-3 rounded-lg border px-3 py-2.5 ${
                    dbStatus === 'connected'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200'
                      : dbStatus === 'error'
                      ? 'border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200'
                      : dbStatus === 'demo'
                      ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200'
                      : 'border-slate-200 bg-white text-slate-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100'
                  }`}
                >
                  <div className="space-y-0.5">
                    <p className="font-semibold">
                      Status:{' '}
                      {dbStatus === 'checking' && 'Memeriksa Koneksi...'}
                      {dbStatus === 'connected' &&
                        (serverPreconnected
                          ? 'Server Terhubung Otomatis ke Database'
                          : 'Terhubung ke Database')}
                      {dbStatus === 'error' && 'Tidak Terhubung'}
                      {dbStatus === 'demo' && 'Mode Demo Lokal'}
                    </p>
                    {dbMessage && <p className="text-[11px] opacity-90">{dbMessage}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => void verifyConnection(gasUrlInput, spreadsheetUrlInput)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-current/25 px-2 py-1 text-[11px] font-semibold hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${dbStatus === 'checking' ? 'animate-spin' : ''}`}
                    />
                    <span>Cek</span>
                  </button>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="login-sheet-url"
                      className="block font-semibold text-slate-700 dark:text-emerald-100"
                    >
                      Link Database Google Spreadsheet
                    </label>
                    {spreadsheetUrlInput.trim() && (
                      <a
                        href={spreadsheetUrlInput.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                      >
                        <span>Buka Sheet</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                  <input
                    id="login-sheet-url"
                    type="text"
                    value={spreadsheetUrlInput}
                    onChange={(e) => setSpreadsheetUrlInput(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/... atau https://s.id/..."
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-[11px] text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-50"
                  />
                  {isShortlinkUrl(spreadsheetUrlInput.trim()) && (
                    <p className="mt-1 flex items-center gap-1 text-[10px] text-emerald-700 dark:text-emerald-300">
                      <Link2 className="h-3 w-3" />
                      <span>Shortlink (s.id/bit.ly) terdeteksi. Otomatis diurai saat diuji.</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="login-gas-url"
                    className="block font-semibold text-slate-700 dark:text-emerald-100"
                  >
                    URL Web App Google Apps Script (GS /exec)
                  </label>
                  <input
                    id="login-gas-url"
                    type="text"
                    value={gasUrlInput}
                    onChange={(e) => setGasUrlInput(e.target.value)}
                    placeholder="https://script.google.com/macros/s/.../exec atau https://s.id/..."
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-[11px] text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-50"
                  />
                  {isShortlinkUrl(gasUrlInput.trim()) && (
                    <p className="mt-1 flex items-center gap-1 text-[10px] text-emerald-700 dark:text-emerald-300">
                      <Link2 className="h-3 w-3" />
                      <span>Shortlink Web App terdeteksi. Otomatis diurai ke endpoint /exec.</span>
                    </p>
                  )}
                </div>

                {settingsFeedback && (
                  <div
                    className={`rounded-lg border px-3 py-2 text-[11px] font-medium ${
                      settingsFeedback.type === 'success'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-200'
                        : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200'
                    }`}
                  >
                    {settingsFeedback.text}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleSaveAndTestConnection()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-900 px-3.5 py-2 font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Simpan &amp; Uji Koneksi</span>
                  </button>
                  <button
                    type="button"
                    disabled={syncingDb}
                    onClick={() => void handleSyncDatabase()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100 dark:hover:bg-emerald-900"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncingDb ? 'animate-spin' : ''}`} />
                    <span>{syncingDb ? 'Menyelaraskan...' : 'Sinkronkan Sheet'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleResetDefaults()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold text-slate-700 hover:bg-slate-100 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100 dark:hover:bg-emerald-900"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Default</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleUseDemoMode()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-950/80"
                  >
                    <HardDrive className="h-3.5 w-3.5" />
                    <span>Mode Demo</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        </main>
        )}

        {!showPurchaseView && (
          <section className="mx-auto mt-6 w-full max-w-6xl px-4 sm:px-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const pkg =
                  PURCHASE_PACKAGES.find((p) => p.id === calcPackageId) || PURCHASE_PACKAGES[0];
                const labs = Math.min(pkg.maxLabs, Math.max(pkg.minLabs, calcLabCount));
                const monthly = calculateMonthlyRate(pkg, labs);
                const total = calculatePurchasePrice(pkg, calcYears, labs);
                const fmt = (n: number) =>
                  new Intl.NumberFormat('id-ID', {
                    style: 'currency',
                    currency: 'IDR',
                    maximumFractionDigits: 0,
                  }).format(n);
                setCalcResult(
                  `${pkg.nama} · ${fmt(monthly)}/bln × ${calcYears * 12} bln = ${fmt(total)}`
                );
              }}
              {...({
                toolname: 'calculate_license_price',
                tooldescription:
                  'Hitung estimasi total biaya lisensi tahunan AHA MATH LAB (nominal per bulan, pembelian wajib per tahun).',
              } as Record<string, string>)}
              className="flex flex-col gap-3 rounded-xl border border-emerald-400/20 bg-[#052419]/85 p-4 text-xs text-emerald-50 backdrop-blur-xl sm:flex-row sm:flex-wrap sm:items-end"
            >
              <div className="min-w-[180px] flex-1">
                <label htmlFor="calc-package" className="block font-semibold text-emerald-200">
                  Estimasi Paket Lisensi
                </label>
                <select
                  id="calc-package"
                  name="packageId"
                  value={calcPackageId}
                  onChange={(e) => {
                    const nextId = e.target.value as PurchasePackageId;
                    setCalcPackageId(nextId);
                    const nextPkg = PURCHASE_PACKAGES.find((p) => p.id === nextId);
                    if (nextPkg) {
                      setCalcLabCount(nextPkg.pricingMode === 'per_module' ? 1 : nextPkg.maxLabs);
                    }
                  }}
                  className="mt-1 min-h-[38px] w-full rounded-lg border border-emerald-700/70 bg-[#031A12] px-2.5 py-1.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
                >
                  {PURCHASE_PACKAGES.map((pkg) => (
                    <option key={pkg.id} value={pkg.id}>
                      {pkg.nama}
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-full sm:w-36">
                <label htmlFor="calc-years" className="block font-semibold text-emerald-200">
                  Periode (Tahun)
                </label>
                <select
                  id="calc-years"
                  name="years"
                  value={calcYears}
                  onChange={(e) => setCalcYears(Number(e.target.value) as 1 | 2 | 3)}
                  className="mt-1 min-h-[38px] w-full rounded-lg border border-emerald-700/70 bg-[#031A12] px-2.5 py-1.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
                >
                  <option value={1}>1 Tahun (12 Bln)</option>
                  <option value={2}>2 Tahun (24 Bln)</option>
                  <option value={3}>3 Tahun (36 Bln)</option>
                </select>
              </div>
              <div className="w-full sm:w-28">
                <label htmlFor="calc-labs" className="block font-semibold text-emerald-200">
                  Jumlah Modul
                </label>
                <input
                  id="calc-labs"
                  name="labCount"
                  type="number"
                  min={1}
                  max={9}
                  value={calcLabCount}
                  onChange={(e) => setCalcLabCount(Math.max(1, Math.min(9, Number(e.target.value) || 1)))}
                  className="mt-1 min-h-[38px] w-full rounded-lg border border-emerald-700/70 bg-[#031A12] px-2.5 py-1.5 font-mono text-xs text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="min-h-[38px] rounded-lg bg-emerald-700 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-600"
              >
                Hitung Biaya
              </button>
              {calcResult && (
                <p className="w-full font-mono text-xs font-semibold text-emerald-200">
                  {calcResult}
                </p>
              )}
            </form>
          </section>
        )}

        <footer className="mx-auto mt-6 flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 border-t border-white/15 px-4 pt-4 pb-2 text-xs text-emerald-100/80 sm:px-6">
          <p>&copy; 2026 AHA MATH LAB · Manajemen Lisensi &amp; Aktivasi Perangkat</p>
          <nav aria-label="Informasi dan kebijakan" className="flex flex-wrap items-center gap-4">
            <a href="/about" className="hover:text-white hover:underline">
              Tentang Kami
            </a>
            <a href="/contact" className="hover:text-white hover:underline">
              Kontak
            </a>
            <a href="/privacy" className="hover:text-white hover:underline">
              Kebijakan Privasi
            </a>
            <a href="/terms" className="hover:text-white hover:underline">
              Syarat &amp; Ketentuan
            </a>
            <a href="/llms.txt" className="hover:text-white hover:underline">
              llms.txt
            </a>
          </nav>
        </footer>
      </div>

      {showAboutModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#031A12]/80 p-0 backdrop-blur-sm transition-opacity duration-200 sm:items-center sm:p-4">
          <div className="w-full max-w-lg rounded-t-2xl border border-slate-200 bg-white p-6 shadow-2xl transition-colors duration-200 sm:rounded-2xl dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-50">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-emerald-900">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Tentang Aplikasi AHA MATH LAB
              </h2>
              <button
                type="button"
                onClick={() => setShowAboutModal(false)}
                aria-label="Tutup modal"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 dark:text-emerald-300 dark:hover:bg-emerald-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-emerald-100/80">
              <p>
                <strong>AHA MATH LAB ({APP_VERSION})</strong> adalah aplikasi kontrol aktivasi lisensi berbasis PWA dan Google Sheets untuk 9 suite praktikum matematika berbasis Excel VBA (<strong>GEO_LAB</strong>, <strong>MATRIX_LAB</strong>, <strong>FUNCTION_LAB</strong>, <strong>ALGEBRA_LAB</strong>, <strong>POLYNOM_LAB</strong>, <strong>CALCULUS_LAB</strong>, <strong>TRIGONO_LAB</strong>, <strong>VECTOR_LAB</strong>, dan <strong>STATPROB_LAB</strong>).
              </p>
              <p>
                Mendukung pembelian lisensi langsung oleh pengguna, konfirmasi pembayaran oleh Admin, pembatasan maksimal 2 perangkat aktif, Bulk Generator &amp; Import CSV hingga 50 kode, serta pengaturan hak akses role <strong>Super Admin</strong> &amp; <strong>Admin</strong>.
              </p>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs dark:border-emerald-800 dark:bg-emerald-950/60">
                <p className="font-bold text-emerald-900 dark:text-emerald-300">
                  Pembuat &amp; Pengembang Aplikasi
                </p>
                <ul className="mt-1.5 space-y-1 text-slate-800 dark:text-emerald-100">
                  <li>
                    &bull; <strong>Dominicus Ponco Wibowo, S.Pd</strong>
                  </li>
                  <li>
                    &bull; <strong>Antonius Seno Pratomo, S.Kom</strong>
                  </li>
                </ul>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() =>
                  exportRoleGuideAndDocsPdf(
                    getSavedRolePermissions(),
                    spreadsheetUrlInput,
                    gasUrlInput
                  )
                }
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200 dark:hover:bg-emerald-900"
              >
                <FileDown className="h-4 w-4" />
                <span>Download Panduan (PDF)</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAboutModal(false)}
                className="min-h-[44px] flex-1 rounded-lg bg-emerald-900 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-700"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {isPushingData && (
        <div
          role="dialog"
          aria-modal="true"
          aria-busy="true"
          aria-labelledby="login-pushing-db-title"
          className="fixed inset-0 z-[100] flex cursor-wait select-none items-center justify-center bg-[#031A12]/85 p-4 backdrop-blur-md"
        >
          <div className="w-full max-w-md rounded-2xl border border-emerald-200/80 bg-white p-6 text-center shadow-2xl dark:border-emerald-800 dark:bg-[#062117]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-400">
              <Loader2 className="h-7 w-7 animate-spin" />
            </div>
            <h2
              id="login-pushing-db-title"
              className="mt-4 text-base font-bold text-slate-900 dark:text-white"
            >
              Sedang Mengirim Data ke Database...
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-emerald-100/80">
              Seluruh aksi dan formulir dikunci sementara hingga pengiriman data ke Google Sheets selesai agar integritas database tetap terjaga.
            </p>
            <div className="mt-4 flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-[11px] font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
              <UploadCloud className="h-4 w-4 shrink-0 animate-pulse" />
              <span>Mohon tunggu dan jangan tutup halaman ini</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
