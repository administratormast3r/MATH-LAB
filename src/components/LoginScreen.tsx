import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  FileDown,
  HardDrive,
  KeyRound,
  Link2,
  Loader2,
  Moon,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Sun,
  UploadCloud,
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
  type LabId,
  type PurchasePackageId,
  type UserRole,
  type UserSession,
} from '../types/license';
import { getAccentPalette, useSiteConfig } from '../services/siteConfig';
import { PurchaseFlowView } from './PurchaseFlowView';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginScreenProps {
  onLoginSuccess: (session: UserSession) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

interface CatalogProduct {
  id: LabId;
  index: string;
  name: string;
  subtitle: string;
  summary: string;
  sheets: string[];
}

const SELLABLE_LAB_PRODUCTS: CatalogProduct[] = [
  {
    id: 'GEO_LAB',
    index: '01',
    name: 'GEO LAB',
    subtitle: 'Transformasi Geometri',
    summary: 'Workbook Excel VBA interaktif untuk visualisasi dan perhitungan transformasi titik maupun fungsi.',
    sheets: [
      'Transformasi Titik (Translasi, Refleksi, Dilatasi, Rotasi)',
      'Translasi Fungsi oleh T(a, b)',
      'Refleksi Fungsi (x=h, y=k, O, x=y, x=-y)',
      'Dilatasi Fungsi berpusat O & P(p, q)',
      'Rotasi Fungsi (sudut θ, 90°, 180°, 270°, -90°)',
    ],
  },
  {
    id: 'MATRIX_LAB',
    index: '02',
    name: 'MATRIX LAB',
    subtitle: 'Aljabar Matriks & Sistem Linear',
    summary: 'Otomasi perhitungan matriks 2×2 hingga 3×3 lengkap dengan eliminasi dan metode Cramer.',
    sheets: [
      'Operasi Matriks 3×3 (A+B, A−B, k·A, A×B)',
      'Determinan & Invers Matriks',
      'Sistem Linear Metode Cramer',
      'Transpose, Trace & Pangkat Matriks',
      'Transformasi Matriks',
    ],
  },
  {
    id: 'FUNCTION_LAB',
    index: '03',
    name: 'FUNCTION LAB',
    subtitle: 'Analisis Fungsi & Logaritma',
    summary: 'Lembar kerja otomatis untuk evaluasi domain, komposisi, invers, serta fungsi eksponen dan logaritma.',
    sheets: [
      'Evaluasi & Domain Fungsi',
      'Komposisi Fungsi (f∘g)',
      'Fungsi Invers',
      'Eksponen & Logaritma',
      'Fungsi Piecewise & Nilai Mutlak',
    ],
  },
  {
    id: 'ALGEBRA_LAB',
    index: '04',
    name: 'ALGEBRA LAB',
    subtitle: 'Aljabar, Deret & Program Linear',
    summary: 'Suite praktikum aljabar sekolah menengah untuk persamaan, deret aritmatika/geometri, dan optimasi.',
    sheets: [
      'Persamaan Kuadrat',
      'Pertidaksamaan & Nilai Mutlak',
      'Eksponen & Bentuk Akar',
      'Barisan & Deret',
      'Program Linear & Nilai Optimum',
    ],
  },
  {
    id: 'POLYNOM_LAB',
    index: '05',
    name: 'POLYNOM LAB',
    subtitle: 'Polinomial & Teorema',
    summary: 'Kalkulasi suku banyak cepat menggunakan skema Horner, teorema sisa, faktor, hingga Vieta kubik.',
    sheets: [
      'Operasi Polinomial',
      'Metode Horner & Teorema Sisa',
      'Teorema Faktor',
      'Hubungan Akar Vieta Kubik',
      'Ekspansi Binomial',
    ],
  },
  {
    id: 'CALCULUS_LAB',
    index: '06',
    name: 'CALCULUS LAB',
    subtitle: 'Limit, Turunan & Integral',
    summary: 'Bantu siswa dan guru menganalisis perubahan fungsi, nilai stasioner, luas daerah, dan volume putar.',
    sheets: [
      'Limit Fungsi',
      'Turunan & Garis Singgung',
      'Nilai Stasioner & Ekstrem',
      'Integral Tentu',
      'Volume Benda Putar',
    ],
  },
  {
    id: 'TRIGONO_LAB',
    index: '07',
    name: 'TRIGONO LAB',
    subtitle: 'Trigonometri & Gelombang',
    summary: 'Eksplorasi identitas, sudut rangkap, penyelesaian segitiga, serta pemodelan gelombang dan elevasi.',
    sheets: [
      'Sudut Istimewa & Kuadran',
      'Identitas & Sudut Rangkap',
      'Aturan Sinus & Cosinus',
      'Gelombang Trigonometri',
      'Masalah Sudut Elevasi',
    ],
  },
  {
    id: 'VECTOR_LAB',
    index: '08',
    name: 'VECTOR LAB',
    subtitle: 'Vektor Bidang (R²) & Ruang (R³)',
    summary: 'Hitung operasi vektor, sudut antar vektor, proyeksi, hingga perkalian silang secara otomatis.',
    sheets: [
      'Operasi Vektor R² & R³',
      'Dot Product & Sudut',
      'Proyeksi Vektor Ortogonal',
      'Cross Product (R³)',
      'Vektor Posisi & Kolinear',
    ],
  },
  {
    id: 'STATPROB_LAB',
    index: '09',
    name: 'STATPROB LAB',
    subtitle: 'Statistika & Peluang',
    summary: 'Pengolahan data tunggal maupun berkelompok dilengkapi distribusi binomial dan normal.',
    sheets: [
      'Statistika Data Tunggal',
      'Statistika Data Kelompok',
      'Permutasi & Kombinasi',
      'Peluang Kejadian',
      'Distribusi Binomial & Normal',
    ],
  },
];

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function shouldOpenAdminFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return hash === '#admin' || hash === '#login' || params.get('admin') === '1';
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
  theme,
  onToggleTheme,
}) => {
  const siteConfig = useSiteConfig();
  const accent = getAccentPalette(siteConfig.accentTheme);
  const activePackages = siteConfig.packages;
  const activePaymentMethods = siteConfig.paymentMethods;
  const satuanPkg = activePackages.find((p) => p.id === 'satuan_1') || activePackages[0];

  // Status tampilan toko & modal login tersembunyi
  const [showPurchaseView, setShowPurchaseView] = useState(false);
  const [purchasePreset, setPurchasePreset] = useState<{
    packageId: PurchasePackageId;
    labs?: LabId[];
    subView: 'buy' | 'status';
  }>({ packageId: 'satuan_1', subView: 'buy' });

  const [showAdminLoginModal, setShowAdminLoginModal] = useState<boolean>(() =>
    shouldOpenAdminFromUrl()
  );
  const [showAboutModal, setShowAboutModal] = useState(false);

  // State login admin (hanya muncul di dalam modal tersembunyi)
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Kalkulator estimasi harga tahunan (deklaratif WebMCP)
  const [calcPackageId, setCalcPackageId] = useState<PurchasePackageId>('satuan_1');
  const [calcYears, setCalcYears] = useState<1 | 2 | 3>(1);
  const [calcLabCount, setCalcLabCount] = useState<number>(1);
  const [calcResult, setCalcResult] = useState<string>('');

  // Pengaturan Database & GS tersembunyi di dalam modal login admin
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

  // Buka modal login bila hash berubah ke #admin / #login
  useEffect(() => {
    const handleHashChange = () => {
      if (shouldOpenAdminFromUrl()) {
        setShowAdminLoginModal(true);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Tutup modal login dengan Escape
  useEffect(() => {
    if (!showAdminLoginModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        setShowAdminLoginModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showAdminLoginModal, loading]);

  const openPurchase = (options?: {
    packageId?: PurchasePackageId;
    labs?: LabId[];
    subView?: 'buy' | 'status';
  }) => {
    setPurchasePreset({
      packageId: options?.packageId || 'satuan_1',
      labs: options?.labs,
      subView: options?.subView || 'buy',
    });
    setShowPurchaseView(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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
        setError('Masukkan username dan password lokal untuk melanjutkan.');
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
      setShowAdminLoginModal(false);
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

  return (
    <div className="relative min-h-screen bg-[#F2F7F4] text-slate-900 dark:bg-[#031A12] dark:text-emerald-50">
      {/* Latar Halus Konsisten */}
      <img
        src={siteConfig.backgroundImageUrl || bgImage}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover opacity-20 dark:opacity-30"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[#F2F7F4]/85 dark:bg-[#031A12]/88"
      />

      <div className="relative z-10 flex min-h-screen flex-col">
        {/* Header Publik Bersih (Tanpa Form Login & Tanpa Status Teknis) */}
        <header className="sticky top-0 z-30 border-b border-emerald-950/10 bg-white/95 backdrop-blur-md dark:border-emerald-900/70 dark:bg-[#062117]/95">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setShowPurchaseView(false)}
              className="flex shrink-0 items-center gap-2.5 text-left"
            >
              {siteConfig.logoDataUrl ? (
                <img
                  src={siteConfig.logoDataUrl}
                  alt={siteConfig.brandName}
                  className="h-9 w-9 shrink-0 rounded-lg object-contain"
                />
              ) : (
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-white"
                  style={{ backgroundColor: accent.primary }}
                >
                  <ShieldCheck className="h-5 w-5" />
                </div>
              )}
              <span className="text-base font-bold tracking-tight text-slate-900 sm:text-lg dark:text-white">
                {siteConfig.brandName}
              </span>
            </button>

            {!showPurchaseView && (
              <nav
                aria-label="Navigasi katalog produk"
                className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-emerald-100/80"
              >
                <a href="#katalog" className="transition-colors hover:text-[#064E3B] hover:underline hover:underline-offset-8 dark:hover:text-emerald-300">
                  9 Modul LAB
                </a>
                <a href="#harga" className="transition-colors hover:text-[#064E3B] hover:underline hover:underline-offset-8 dark:hover:text-emerald-300">
                  Paket &amp; Harga
                </a>
                <a href="#cara-beli" className="transition-colors hover:text-[#064E3B] hover:underline hover:underline-offset-8 dark:hover:text-emerald-300">
                  Cara Pesan
                </a>
              </nav>
            )}

            <div className="flex shrink-0 items-center gap-2">
              {!showPurchaseView && (
                <button
                  type="button"
                  onClick={() => openPurchase({ subView: 'status' })}
                  className="hidden min-h-[38px] items-center rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-emerald-50 hover:text-[#064E3B] sm:inline-flex dark:text-emerald-100 dark:hover:bg-emerald-900/50"
                >
                  Cek Pesanan
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (showPurchaseView) {
                    setShowPurchaseView(false);
                  } else {
                    openPurchase({ packageId: 'full_9', subView: 'buy' });
                  }
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap"
                style={{ backgroundColor: accent.primary }}
              >
                <ShoppingBag className="h-4 w-4" />
                <span>{showPurchaseView ? 'Kembali ke Beranda' : 'Beli Lisensi'}</span>
              </button>

              <div className="hidden sm:block">
                <PWAInstallButton />
              </div>

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Ubah tema tampilan"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/60"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </header>

        {showPurchaseView ? (
          <PurchaseFlowView
            key={`${purchasePreset.packageId}-${purchasePreset.subView}-${(purchasePreset.labs || []).join(',')}`}
            dbMode={dbStatus === 'connected' ? 'gas' : 'demo'}
            initialPackageId={purchasePreset.packageId}
            initialLabs={purchasePreset.labs}
            initialSubView={purchasePreset.subView}
            backLabel="Kembali ke Beranda"
            onBackToLogin={() => setShowPurchaseView(false)}
          />
        ) : (
          <main className="flex-1">
            {/* Hero Penjualan Produk */}
            <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pt-12 pb-14 sm:px-6 lg:grid-cols-12 lg:pt-16 lg:pb-20">
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold text-[#064E3B] dark:text-emerald-300">
                  {siteConfig.heroEyebrow}
                </p>
                <h1
                  className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl dark:text-white"
                  style={{ textWrap: 'balance' }}
                >
                  {siteConfig.heroTitle}
                </h1>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-emerald-100/80">
                  {siteConfig.heroDescription}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openPurchase({ packageId: 'full_9', subView: 'buy' })}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: accent.primary }}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>{siteConfig.heroCtaLabel}</span>
                  </button>
                  <a
                    href="#katalog"
                    className="inline-flex min-h-[46px] items-center gap-1.5 px-4 py-3 text-sm font-semibold text-[#064E3B] transition-colors hover:underline dark:text-emerald-300"
                  >
                    <span>Lihat Semua Produk</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </div>

                <dl className="mt-9 grid max-w-xl grid-cols-3 gap-4 border-t border-emerald-950/10 pt-6 dark:border-emerald-900/70">
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-emerald-200/70">Modul Tersedia</dt>
                    <dd className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                      9 Suite
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-emerald-200/70">Sheet Rumus</dt>
                    <dd className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                      45 Sheet
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500 dark:text-emerald-200/70">Slot Lisensi</dt>
                    <dd className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                      2 Perangkat
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-xl dark:border-emerald-800/70 dark:bg-[#062117]">
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#031A12]">
                    <img
                      src={siteConfig.showcaseImageUrl || showcaseImg}
                      alt={`Pratinjau visual suite praktikum matematika ${siteConfig.brandName}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-semibold text-[#064E3B] dark:text-emerald-300">
                      Isi Setiap Pembelian Modul
                    </p>
                    <ul className="mt-2.5 space-y-2 text-xs text-slate-700 dark:text-emerald-100/85">
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#064E3B] dark:text-emerald-400" />
                        <span>File workbook Excel interaktif (.xls / .xlsm) siap dijalankan</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#064E3B] dark:text-emerald-400" />
                        <span>Generator otomatis &amp; proteksi skrip VBA resmi</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#064E3B] dark:text-emerald-400" />
                        <span>Kode lisensi aktif di maksimal 2 perangkat komputer</span>
                      </li>
                    </ul>
                    <p className="mt-4 border-t border-slate-100 pt-3 font-mono text-xs tabular-nums text-slate-600 dark:border-emerald-900/60 dark:text-emerald-200/75">
                      Mulai {formatRupiah(satuanPkg.hargaBulanan)}/modul/bln · ditagih tahunan
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Katalog Lengkap 9 Modul yang Dijual */}
            <section
              id="katalog"
              className="border-t border-emerald-950/10 bg-white/80 py-14 sm:py-16 dark:border-emerald-900/70 dark:bg-[#051F16]/80"
            >
              <div className="mx-auto max-w-6xl px-4 sm:px-6">
                {siteConfig.catalogBannerUrl && (
                  <div className="mb-8 overflow-hidden rounded-2xl border border-slate-200 dark:border-emerald-900/70">
                    <img
                      src={siteConfig.catalogBannerUrl}
                      alt={`Banner katalog ${siteConfig.brandName}`}
                      className="max-h-64 w-full object-cover"
                    />
                  </div>
                )}

                <div className="max-w-2xl">
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                    Katalog 9 Modul Matematika yang Dijual
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-emerald-100/75">
                    Pilih satuan sesuai materi yang diajarkan, atau hemat lebih banyak dengan paket bundling 3, 5, hingga seluruh 9 modul.
                  </p>
                </div>

                <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {SELLABLE_LAB_PRODUCTS.map((product) => (
                    <article
                      key={product.id}
                      className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-[#064E3B]/45 dark:border-emerald-900/70 dark:bg-[#062117] dark:hover:border-emerald-600/70"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          {product.index}. {product.name}
                        </h3>
                        <span className="shrink-0 font-mono text-[11px] font-medium text-slate-500 dark:text-emerald-200/60">
                          5 Sheet
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-semibold text-[#064E3B] dark:text-emerald-300">
                        {product.subtitle}
                      </p>
                      <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-emerald-100/75">
                        {product.summary}
                      </p>

                      <ul className="mt-4 flex-1 space-y-1.5 border-t border-slate-100 pt-3.5 text-xs text-slate-700 dark:border-emerald-900/60 dark:text-emerald-100/85">
                        {product.sheets.map((sheetTitle) => (
                          <li key={sheetTitle} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                            <span>{sheetTitle}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5 dark:border-emerald-900/60">
                        <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-emerald-200/75">
                          {formatRupiah(satuanPkg.hargaBulanan)}/bln · {formatRupiah(satuanPkg.hargaTahunan)}/thn
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            openPurchase({
                              packageId: 'satuan_1',
                              labs: [product.id],
                              subView: 'buy',
                            })
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#064E3B] hover:underline dark:text-emerald-300"
                        >
                          <span>Pesan</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>

            {/* Paket & Harga Tahunan */}
            <section id="harga" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                  Pilihan Paket &amp; Harga
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-emerald-100/75">
                  Harga ditampilkan per bulan agar mudah dibandingkan, dan pembelian dilakukan per tahun (tersedia opsi 1, 2, atau 3 tahun).
                </p>
              </div>

              <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
                {activePackages.map((pkg) => {
                  const isFeatured = pkg.id === 'full_9';
                  const savings =
                    pkg.hargaNormalTahunan && pkg.hargaNormalTahunan > pkg.hargaTahunan
                      ? pkg.hargaNormalTahunan - pkg.hargaTahunan
                      : 0;
                  return (
                    <div
                      key={pkg.id}
                      className={`flex flex-col rounded-xl border p-5 ${
                        isFeatured
                          ? 'border-[#064E3B] bg-[#052B20] text-white dark:border-emerald-400/70 dark:bg-[#052419]'
                          : 'border-slate-200 bg-white text-slate-900 dark:border-emerald-900/70 dark:bg-[#062117] dark:text-emerald-50'
                      }`}
                    >
                      <p
                        className={`text-xs font-medium ${
                          isFeatured
                            ? 'text-emerald-300'
                            : 'text-slate-500 dark:text-emerald-200/70'
                        }`}
                      >
                        {pkg.audience}
                      </p>
                      <h3 className="mt-1.5 text-base font-bold leading-snug">{pkg.nama}</h3>

                      <div className="mt-4">
                        <p className="font-mono text-2xl font-bold tabular-nums">
                          {formatRupiah(pkg.hargaBulanan)}
                          <span
                            className={`text-xs font-normal ${
                              isFeatured
                                ? 'text-emerald-200/80'
                                : 'text-slate-500 dark:text-emerald-200/65'
                            }`}
                          >
                            {' '}
                            / bln{pkg.pricingMode === 'per_module' ? ' per modul' : ''}
                          </span>
                        </p>
                        <p
                          className={`mt-1 font-mono text-xs tabular-nums ${
                            isFeatured
                              ? 'text-emerald-200/85'
                              : 'text-slate-600 dark:text-emerald-100/75'
                          }`}
                        >
                          Ditagih {formatRupiah(pkg.hargaTahunan)} / tahun
                        </p>
                        {savings > 0 && (
                          <p
                            className={`mt-1 font-mono text-[11px] font-semibold tabular-nums ${
                              isFeatured
                                ? 'text-amber-300'
                                : 'text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            Hemat {formatRupiah(savings)} per tahun
                          </p>
                        )}
                      </div>

                      <p
                        className={`mt-4 flex-1 border-t pt-3.5 text-xs leading-relaxed ${
                          isFeatured
                            ? 'border-emerald-800/60 text-emerald-100/85'
                            : 'border-slate-100 text-slate-600 dark:border-emerald-900/60 dark:text-emerald-100/75'
                        }`}
                      >
                        {pkg.fiturUtama}
                      </p>

                      <button
                        type="button"
                        onClick={() => openPurchase({ packageId: pkg.id, subView: 'buy' })}
                        className={`mt-5 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                          isFeatured
                            ? 'bg-emerald-500 text-emerald-950 hover:bg-emerald-400'
                            : 'bg-[#064E3B] text-white hover:bg-[#065F46]'
                        }`}
                      >
                        <span>Pilih Paket</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Kalkulator Estimasi Biaya Tahunan (WebMCP Declarative Form) */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const pkg =
                    activePackages.find((p) => p.id === calcPackageId) || activePackages[0];
                  const labs = Math.min(pkg.maxLabs, Math.max(pkg.minLabs, calcLabCount));
                  const monthly = calculateMonthlyRate(pkg, labs);
                  const total = calculatePurchasePrice(pkg, calcYears, labs);
                  setCalcResult(
                    `${pkg.nama} · ${formatRupiah(monthly)}/bln × ${calcYears * 12} bln = ${formatRupiah(total)}`
                  );
                }}
                {...({
                  toolname: 'calculate_license_price',
                  tooldescription:
                    'Hitung estimasi total biaya lisensi tahunan AHA MATH LAB (nominal per bulan, pembelian wajib per tahun).',
                } as Record<string, string>)}
                className="mt-8 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 text-xs sm:flex-row sm:flex-wrap sm:items-end dark:border-emerald-900/70 dark:bg-[#062117]"
              >
                <div className="min-w-[200px] flex-1">
                  <label
                    htmlFor="calc-package"
                    className="block font-semibold text-slate-700 dark:text-emerald-200"
                  >
                    Simulasi Estimasi Biaya Lisensi
                  </label>
                  <select
                    id="calc-package"
                    name="packageId"
                    value={calcPackageId}
                    onChange={(e) => {
                      const nextId = e.target.value as PurchasePackageId;
                      setCalcPackageId(nextId);
                      const nextPkg = activePackages.find((p) => p.id === nextId);
                      if (nextPkg) {
                        setCalcLabCount(nextPkg.pricingMode === 'per_module' ? 1 : nextPkg.maxLabs);
                      }
                    }}
                    className="mt-1.5 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-[#064E3B] focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                  >
                    {activePackages.map((pkg) => (
                      <option key={pkg.id} value={pkg.id}>
                        {pkg.nama}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-full sm:w-40">
                  <label
                    htmlFor="calc-years"
                    className="block font-semibold text-slate-700 dark:text-emerald-200"
                  >
                    Durasi
                  </label>
                  <select
                    id="calc-years"
                    name="years"
                    value={calcYears}
                    onChange={(e) => setCalcYears(Number(e.target.value) as 1 | 2 | 3)}
                    className="mt-1.5 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-[#064E3B] focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                  >
                    <option value={1}>1 Tahun (12 Bln)</option>
                    <option value={2}>2 Tahun (24 Bln)</option>
                    <option value={3}>3 Tahun (36 Bln)</option>
                  </select>
                </div>
                <div className="w-full sm:w-28">
                  <label
                    htmlFor="calc-labs"
                    className="block font-semibold text-slate-700 dark:text-emerald-200"
                  >
                    Jumlah Modul
                  </label>
                  <input
                    id="calc-labs"
                    name="labCount"
                    type="number"
                    min={1}
                    max={9}
                    value={calcLabCount}
                    onChange={(e) =>
                      setCalcLabCount(Math.max(1, Math.min(9, Number(e.target.value) || 1)))
                    }
                    className="mt-1.5 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-[#064E3B] focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-lg bg-[#064E3B] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46]"
                >
                  Hitung Biaya
                </button>
                {calcResult && (
                  <p className="w-full border-t border-slate-100 pt-2.5 font-mono text-xs font-semibold tabular-nums text-[#064E3B] dark:border-emerald-900/60 dark:text-emerald-300">
                    {calcResult}
                  </p>
                )}
              </form>
            </section>

            {/* Cara Pemesanan & Metode Pembayaran */}
            <section
              id="cara-beli"
              className="border-t border-emerald-950/10 bg-white/80 py-14 sm:py-16 dark:border-emerald-900/70 dark:bg-[#051F16]/80"
            >
              <div className="mx-auto max-w-6xl px-4 sm:px-6">
                <div className="grid gap-10 lg:grid-cols-12">
                  <div className="lg:col-span-8">
                    <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                      Cara Pemesanan &amp; Aktivasi
                    </h2>
                    <div className="mt-6 grid gap-6 sm:grid-cols-2">
                      {siteConfig.orderSteps.map((item, idx) => (
                        <div key={`${item.title}-${idx}`} className="space-y-1.5">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {item.title}
                          </h3>
                          <p className="text-xs leading-relaxed text-slate-600 dark:text-emerald-100/75">
                            {item.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4 dark:border-emerald-900/70 dark:bg-[#062117]">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Metode Pembayaran Resmi
                    </h3>
                    <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-emerald-100/80">
                      {activePaymentMethods.map((method) => (
                        <li
                          key={method.id}
                          className="flex flex-col border-b border-slate-100 pb-2 last:border-b-0 last:pb-0 dark:border-emerald-900/50"
                        >
                          <span className="font-medium text-slate-800 dark:text-emerald-50">
                            {method.id}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-emerald-200/65">
                            {method.nomorTujuan}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-5 space-y-2">
                      <button
                        type="button"
                        onClick={() => openPurchase({ subView: 'buy' })}
                        className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
                      >
                        <ShoppingBag className="h-4 w-4" />
                        <span>Mulai Pesan Sekarang</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openPurchase({ subView: 'status' })}
                        className="inline-flex min-h-[40px] w-full items-center justify-center rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:text-emerald-100 dark:hover:bg-emerald-900/50"
                      >
                        Cek Status Pembayaran
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </main>
        )}

        {/* Footer Publik dengan Akses Admin Tersembunyi / Halus */}
        <footer className="border-t border-emerald-950/10 bg-white/90 py-6 text-xs text-slate-600 dark:border-emerald-900/70 dark:bg-[#041C14] dark:text-emerald-200/70">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
            <p>&copy; 2026 {siteConfig.brandName} · Suite Praktikum Matematika Excel VBA</p>
            <nav aria-label="Informasi dan kebijakan" className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setShowAboutModal(true)}
                className="inline-flex items-center gap-1 hover:text-[#064E3B] hover:underline dark:hover:text-white"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Tentang</span>
              </button>
              <a href="/about" className="hover:text-[#064E3B] hover:underline dark:hover:text-white">
                Profil
              </a>
              <a href="/contact" className="hover:text-[#064E3B] hover:underline dark:hover:text-white">
                Kontak
              </a>
              <a href="/privacy" className="hover:text-[#064E3B] hover:underline dark:hover:text-white">
                Privasi
              </a>
              <a href="/terms" className="hover:text-[#064E3B] hover:underline dark:hover:text-white">
                Ketentuan
              </a>
              <a href="/llms.txt" className="hover:text-[#064E3B] hover:underline dark:hover:text-white">
                llms.txt
              </a>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setShowAdminLoginModal(true);
                }}
                className="text-slate-400 transition-colors hover:text-slate-700 hover:underline dark:text-emerald-300/45 dark:hover:text-emerald-200"
              >
                Masuk Admin
              </button>
            </nav>
          </div>
        </footer>
      </div>

      {/* Modal Login Admin (Tersembunyi dari halaman awal) */}
      {showAdminLoginModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-login-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#031A12]/80 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-50">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <KeyRound className="h-5 w-5 text-[#064E3B] dark:text-emerald-400" />
                <div>
                  <h2 id="admin-login-title" className="text-base font-bold text-slate-900 dark:text-white">
                    Akses Pengelola AHA MATH LAB
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-emerald-200/65">
                    Khusus Super Admin &amp; Admin
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowHiddenSettings((prev) => !prev)}
                  aria-expanded={showHiddenSettings}
                  aria-label="Pengaturan Database dan Google Apps Script"
                  title="Pengaturan Database & GS"
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                    showHiddenSettings
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'border-transparent text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-emerald-300/60 dark:hover:bg-emerald-900/50'
                  }`}
                >
                  <Settings2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowAdminLoginModal(false)}
                  aria-label="Tutup jendela login"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="admin-username"
                  className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
                >
                  Username / Email
                </label>
                <input
                  id="admin-username"
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username atau email"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#064E3B] focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-50 dark:placeholder:text-emerald-200/40"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-3.5 pr-11 text-sm text-slate-900 focus:border-[#064E3B] focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-50 dark:placeholder:text-emerald-200/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                    className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:text-slate-800 dark:text-emerald-300/70"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200"
                >
                  {error}
                </div>
              )}

              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#064E3B] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <KeyRound className="h-4 w-4" />
                  )}
                  <span>{loading ? 'Memverifikasi...' : 'Masuk'}</span>
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleLocalLogin()}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-60 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-100"
                >
                  <HardDrive className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <span>Masuk Lokal</span>
                </button>
              </div>
            </form>

            {showHiddenSettings && (
              <div className="mt-5 max-h-64 space-y-3 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/90 p-3.5 text-xs dark:border-emerald-800 dark:bg-emerald-950/80">
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-emerald-900">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                    <Database className="h-3.5 w-3.5 text-[#064E3B] dark:text-emerald-400" />
                    <span>Pengaturan Database &amp; GS</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void verifyConnection(gasUrlInput, spreadsheetUrlInput)}
                    className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                  >
                    <RefreshCw className={`h-3 w-3 ${dbStatus === 'checking' ? 'animate-spin' : ''}`} />
                    <span>Cek</span>
                  </button>
                </div>

                <p className="text-[11px] text-slate-600 dark:text-emerald-200/75">
                  Status:{' '}
                  <strong>
                    {dbStatus === 'checking' && 'Memeriksa...'}
                    {dbStatus === 'connected' &&
                      (serverPreconnected ? 'Terhubung Otomatis' : 'Terhubung')}
                    {dbStatus === 'error' && 'Tidak Terhubung'}
                    {dbStatus === 'demo' && 'Mode Demo Lokal'}
                  </strong>
                  {dbMessage ? ` — ${dbMessage}` : ''}
                </p>

                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="modal-sheet-url" className="font-semibold text-slate-700 dark:text-emerald-100">
                      Link Spreadsheet
                    </label>
                    {spreadsheetUrlInput.trim() && (
                      <a
                        href={spreadsheetUrlInput.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                      >
                        <span>Buka</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </div>
                  <input
                    id="modal-sheet-url"
                    type="text"
                    value={spreadsheetUrlInput}
                    onChange={(e) => setSpreadsheetUrlInput(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="mt-1 min-h-[36px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-900 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-50"
                  />
                  {isShortlinkUrl(spreadsheetUrlInput.trim()) && (
                    <p className="mt-1 flex items-center gap-1 text-[10px] text-emerald-700 dark:text-emerald-300">
                      <Link2 className="h-3 w-3" />
                      <span>Shortlink terdeteksi.</span>
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="modal-gas-url" className="font-semibold text-slate-700 dark:text-emerald-100">
                    URL Apps Script (/exec)
                  </label>
                  <input
                    id="modal-gas-url"
                    type="text"
                    value={gasUrlInput}
                    onChange={(e) => setGasUrlInput(e.target.value)}
                    placeholder="https://script.google.com/macros/s/.../exec"
                    className="mt-1 min-h-[36px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-900 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-50"
                  />
                </div>

                {settingsFeedback && (
                  <p
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
                      settingsFeedback.type === 'success'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-200'
                        : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200'
                    }`}
                  >
                    {settingsFeedback.text}
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleSaveAndTestConnection()}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#064E3B] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#065F46]"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Simpan &amp; Uji</span>
                  </button>
                  <button
                    type="button"
                    disabled={syncingDb}
                    onClick={() => void handleSyncDatabase()}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100"
                  >
                    <UploadCloud className="h-3 w-3" />
                    <span>{syncingDb ? 'Sinkron...' : 'Sinkron Sheet'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleResetDefaults()}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Default</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleUseDemoMode()}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200"
                  >
                    <HardDrive className="h-3 w-3" />
                    <span>Demo</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Tentang Aplikasi */}
      {showAboutModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#031A12]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="w-full max-w-lg rounded-t-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:rounded-2xl dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-50">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-emerald-900">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Tentang Aplikasi AHA MATH LAB
              </h2>
              <button
                type="button"
                onClick={() => setShowAboutModal(false)}
                aria-label="Tutup modal"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-emerald-300 dark:hover:bg-emerald-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-emerald-100/80">
              <p>
                <strong>AHA MATH LAB ({APP_VERSION})</strong> adalah paket 9 suite praktikum matematika berbasis Excel VBA (<strong>GEO_LAB</strong>, <strong>MATRIX_LAB</strong>, <strong>FUNCTION_LAB</strong>, <strong>ALGEBRA_LAB</strong>, <strong>POLYNOM_LAB</strong>, <strong>CALCULUS_LAB</strong>, <strong>TRIGONO_LAB</strong>, <strong>VECTOR_LAB</strong>, dan <strong>STATPROB_LAB</strong>) yang dilengkapi kontrol aktivasi lisensi hingga 2 perangkat.
              </p>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs dark:border-emerald-800 dark:bg-emerald-950/60">
                <p className="font-bold text-emerald-900 dark:text-emerald-300">
                  Pembuat &amp; Pengembang Aplikasi
                </p>
                <ul className="mt-1.5 space-y-1 text-slate-800 dark:text-emerald-100">
                  <li>&bull; <strong>Dominicus Ponco Wibowo, S.Pd</strong></li>
                  <li>&bull; <strong>Antonius Seno Pratomo, S.Kom</strong></li>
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
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200"
              >
                <FileDown className="h-4 w-4" />
                <span>Download Panduan (PDF)</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAboutModal(false)}
                className="min-h-[44px] flex-1 rounded-lg bg-[#064E3B] py-2.5 text-sm font-semibold text-white hover:bg-[#065F46]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
