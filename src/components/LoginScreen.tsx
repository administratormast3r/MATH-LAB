import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardList,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileDown,
  FolderTree,
  HardDrive,
  Home,
  KeyRound,
  Layers,
  Link2,
  Loader2,
  Mail,
  MessageCircle,
  Moon,
  Phone,
  Clock,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShoppingBag,
  Sun,
  Tag,
  UploadCloud,
  Users,
  X,
} from 'lucide-react';
import { VisitorChatWidget } from './VisitorChatWidget';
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
  toWhatsappWaMeNumber,
} from '../services/licenseApi';
import { exportRoleGuideAndDocsPdf } from '../services/pdfExport';
import {
  calculateOrderPricingBreakdown,
  type LabId,
  type PurchasePackageId,
  type UserRole,
  type UserSession,
} from '../types/license';
import {
  OFFICIAL_ADMIN_EMAIL,
  OFFICIAL_BANK_BCA,
  OFFICIAL_SLOGAN,
  PRICE_PER_MODULE_PER_YEAR,
  calculateModuleTotalPrice,
  getLiveSellableModules,
} from '../data/productCatalog';
import {
  DEFAULT_SHOWCASE_IMAGE_URL,
  getAccentPalette,
  useSiteConfig,
  type InfoPagesConfig,
} from '../services/siteConfig';
import { recordAndFetchVisitorStats, type VisitorStats } from '../services/visitorCounter';
import { AllModulesDirectoryTab } from './AllModulesDirectoryTab';
import { BrandLogo } from './BrandLogo';
import { BuyerRedownloadPortalView } from './BuyerRedownloadPortalView';
import { ModuleCatalogBrowser } from './ModuleCatalogBrowser';
import { PurchaseFlowView } from './PurchaseFlowView';
import { VisitorGuideTab } from './VisitorGuideTab';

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
  const pricePerYear = siteConfig.packages[0]?.hargaTahunan || PRICE_PER_MODULE_PER_YEAR;
  const enabledPaymentMethods =
    siteConfig.paymentMethods.filter((m) => m.enabled !== false).length > 0
      ? siteConfig.paymentMethods.filter((m) => m.enabled !== false)
      : [
          {
            id: 'Transfer Bank BCA' as const,
            tipe: 'Bank' as const,
            nomorTujuan: OFFICIAL_BANK_BCA.nomorTujuan,
            atasNama: OFFICIAL_BANK_BCA.atasNama,
            instruksi: OFFICIAL_BANK_BCA.instruksi,
            enabled: true,
          },
        ];
  const liveSellableModules = getLiveSellableModules(siteConfig.catalogGroups);
  const adminEmail = siteConfig.adminEmail || OFFICIAL_ADMIN_EMAIL;
  const slogan = siteConfig.slogan || OFFICIAL_SLOGAN;

  // Status tampilan toko & halaman navigasi terpisah dengan Clean URL Routing
  type LandingPageTab = 'home' | 'modules' | 'catalog' | 'pricing' | 'ordering' | 'guide';

  const TAB_TO_PATH: Record<Exclude<LandingPageTab, 'ordering'>, string> = {
    home: '/beranda',
    modules: '/modul',
    catalog: '/katalog',
    pricing: '/harga',
    guide: '/panduan',
  };

  const resolveRouteFromLocation = (): {
    tab: LandingPageTab;
    purchaseOpen: boolean;
    subView: 'buy' | 'renew' | 'status' | 'portal';
    orderQuery?: string;
  } => {
    if (typeof window === 'undefined') {
      return { tab: 'home', purchaseOpen: false, subView: 'buy' };
    }
    const cleanPath = window.location.pathname.replace(/\/+$/, '').toLowerCase();
    const params = new URLSearchParams(window.location.search);
    const hashLower = window.location.hash.toLowerCase();
    const isPortalTab =
      cleanPath === '/unduh' ||
      cleanPath === '/portal' ||
      params.get('tab') === 'unduh' ||
      params.get('tab') === 'portal' ||
      hashLower === '#unduh' ||
      hashLower === '#portal';
    if (isPortalTab) {
      return {
        tab: 'home',
        purchaseOpen: true,
        subView: 'portal',
      };
    }
    const isStatusTab =
      params.get('tab') === 'status' ||
      params.get('status') === '1' ||
      hashLower === '#status' ||
      hashLower === '#cek-pesanan';
    const orderQuery = (params.get('order') || params.get('order_id') || '').trim();
    if (cleanPath === '/pesan' || isStatusTab) {
      return {
        tab: 'home',
        purchaseOpen: true,
        subView: isStatusTab || Boolean(orderQuery) ? 'status' : 'buy',
        orderQuery: orderQuery || undefined,
      };
    }
    if (cleanPath === '/katalog') return { tab: 'catalog', purchaseOpen: false, subView: 'buy' };
    if (cleanPath === '/modul') return { tab: 'modules', purchaseOpen: false, subView: 'buy' };
    if (cleanPath === '/harga') return { tab: 'pricing', purchaseOpen: false, subView: 'buy' };
    if (cleanPath === '/panduan') return { tab: 'guide', purchaseOpen: false, subView: 'buy' };
    return { tab: 'home', purchaseOpen: false, subView: 'buy' };
  };

  const pushCleanRoute = (path: string, replace = false) => {
    if (typeof window === 'undefined') return;
    try {
      const current = `${window.location.pathname}${window.location.search}`;
      if (current === path) return;
      if (replace) {
        window.history.replaceState({}, '', path);
      } else {
        window.history.pushState({}, '', path);
      }
    } catch {
      // abaikan bila lingkungan iframe menolak pushState
    }
  };

  const initialRoute = resolveRouteFromLocation();
  const [landingTab, setLandingTab] = useState<LandingPageTab>(initialRoute.tab);
  const [showPurchaseView, setShowPurchaseView] = useState(initialRoute.purchaseOpen);

  const normalizedLandingTab: LandingPageTab =
    landingTab === 'ordering' ? 'guide' : landingTab;

  const activeLandingTab: LandingPageTab =
    (normalizedLandingTab === 'catalog' && !siteConfig.showCatalogSection) ||
    (normalizedLandingTab === 'pricing' && !siteConfig.showPricingSection)
      ? 'home'
      : normalizedLandingTab;

  const navigateLandingTab = (tab: LandingPageTab) => {
    const safeTab = tab === 'ordering' ? 'guide' : tab;
    setShowPurchaseView(false);
    setLandingTab(safeTab);
    pushCleanRoute(TAB_TO_PATH[safeTab]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closePurchaseView = () => {
    setShowPurchaseView(false);
    pushCleanRoute(TAB_TO_PATH[activeLandingTab]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [purchasePreset, setPurchasePreset] = useState<{
    packageId: PurchasePackageId;
    labs?: LabId[];
    moduleCodes?: string[];
    subView: 'buy' | 'renew' | 'status' | 'portal';
    orderQuery?: string;
  }>({
    packageId: 'satuan_1',
    moduleCodes: ['AHA111'],
    subView: initialRoute.subView,
    orderQuery: initialRoute.orderQuery,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const cleanPath = window.location.pathname.replace(/\/+$/, '').toLowerCase();
    if ((cleanPath === '' || cleanPath === '/') && !window.location.search) {
      pushCleanRoute('/beranda', true);
    }
    const handlePopState = () => {
      const next = resolveRouteFromLocation();
      setLandingTab(next.tab);
      setShowPurchaseView(next.purchaseOpen);
      if (next.purchaseOpen) {
        setPurchasePreset((prev) => ({
          ...prev,
          subView: next.subView,
          orderQuery: next.orderQuery,
        }));
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);
  const [visitorStats, setVisitorStats] = useState<VisitorStats | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatUnreadCount, setChatUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    void recordAndFetchVisitorStats().then((stats) => {
      if (active) setVisitorStats(stats);
    });
    return () => {
      active = false;
    };
  }, []);

  const [showAdminLoginModal, setShowAdminLoginModal] = useState<boolean>(() =>
    shouldOpenAdminFromUrl()
  );
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [activeInfoPage, setActiveInfoPage] = useState<keyof InfoPagesConfig | null>(null);

  // State login admin (hanya muncul di dalam modal tersembunyi)
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Kalkulator estimasi harga tahunan (deklaratif WebMCP) & Cek Kode Promo publik
  const [calcYears, setCalcYears] = useState<number>(1);
  const [calcModuleCount, setCalcModuleCount] = useState<number>(1);
  const [calcResult, setCalcResult] = useState<string>('');
  const [promoCheckInput, setPromoCheckInput] = useState<string>('');
  const [promoCheckSubmitted, setPromoCheckSubmitted] = useState<string>('');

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

  // Tutup modal login/info dengan Escape
  useEffect(() => {
    if (!showAdminLoginModal && !activeInfoPage && !showAboutModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        setShowAdminLoginModal(false);
        setActiveInfoPage(null);
        setShowAboutModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showAdminLoginModal, activeInfoPage, showAboutModal, loading]);

  const openPurchase = (options?: {
    packageId?: PurchasePackageId;
    labs?: LabId[];
    moduleCodes?: string[];
    subView?: 'buy' | 'renew' | 'status' | 'portal';
  }) => {
    const nextSubView = options?.subView || 'buy';
    setPurchasePreset({
      packageId: options?.packageId || 'satuan_1',
      labs: options?.labs,
      moduleCodes: options?.moduleCodes || ['AHA111'],
      subView: nextSubView,
    });
    setShowPurchaseView(true);
    pushCleanRoute(
      nextSubView === 'portal'
        ? '/unduh'
        : nextSubView === 'status'
        ? '/pesan?tab=status'
        : '/pesan'
    );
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
      <div
        aria-hidden="true"
        className="aha-math-pattern pointer-events-none fixed inset-0 z-[1]"
      />

      <div className="relative z-10 flex min-h-screen flex-col">
        {/* Header Publik Bersih Terpadu */}
        <header className="sticky top-0 z-30 border-b border-emerald-950/10 bg-white/95 backdrop-blur-md dark:border-emerald-900/70 dark:bg-[#062117]/95">
          <div className="mx-auto flex min-h-[68px] max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
            <button
              type="button"
              onClick={() => navigateLandingTab('home')}
              className="flex shrink-0 items-center text-left focus:outline-none"
            >
              <BrandLogo
                customLogoUrl={siteConfig.logoDataUrl}
                variant="auto"
                brandName={siteConfig.brandName}
                slogan={slogan}
                showSlogan={true}
                size="sm"
              />
            </button>

            {!showPurchaseView && (
              <nav
                aria-label="Navigasi halaman utama"
                className="hidden min-w-0 items-center md:flex"
              >
                <div
                  role="tablist"
                  aria-label="Pilih halaman"
                  className="inline-flex items-center gap-1 rounded-xl border border-emerald-950/10 bg-slate-100/90 p-1 dark:border-emerald-800/70 dark:bg-[#041D14]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeLandingTab === 'home'}
                    onClick={() => navigateLandingTab('home')}
                    className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 lg:px-3 text-xs font-semibold transition-all whitespace-nowrap ${
                      activeLandingTab === 'home'
                        ? 'text-white shadow-sm'
                        : 'text-slate-600 hover:bg-white/80 hover:text-[#064E3B] dark:text-emerald-100/80 dark:hover:bg-emerald-900/50'
                    }`}
                    style={activeLandingTab === 'home' ? { backgroundColor: accent.primary } : undefined}
                  >
                    <Home className="hidden h-3.5 w-3.5 shrink-0 xl:block" />
                    <span>Beranda</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeLandingTab === 'modules'}
                    title="Informasi Semua Modul (Utama · Induk · Sub-Sub)"
                    onClick={() => navigateLandingTab('modules')}
                    className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 lg:px-3 text-xs font-semibold transition-all whitespace-nowrap ${
                      activeLandingTab === 'modules'
                        ? 'text-white shadow-sm'
                        : 'text-slate-600 hover:bg-white/80 hover:text-[#064E3B] dark:text-emerald-100/80 dark:hover:bg-emerald-900/50'
                    }`}
                    style={activeLandingTab === 'modules' ? { backgroundColor: accent.primary } : undefined}
                  >
                    <FolderTree className="hidden h-3.5 w-3.5 shrink-0 xl:block" />
                    <span>Informasi Semua Modul</span>
                  </button>

                  {siteConfig.showCatalogSection && (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeLandingTab === 'catalog'}
                      onClick={() => navigateLandingTab('catalog')}
                      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 lg:px-3 text-xs font-semibold transition-all whitespace-nowrap ${
                        activeLandingTab === 'catalog'
                          ? 'text-white shadow-sm'
                          : 'text-slate-600 hover:bg-white/80 hover:text-[#064E3B] dark:text-emerald-100/80 dark:hover:bg-emerald-900/50'
                      }`}
                      style={activeLandingTab === 'catalog' ? { backgroundColor: accent.primary } : undefined}
                    >
                      <Layers className="hidden h-3.5 w-3.5 shrink-0 xl:block" />
                      <span>Katalog</span>
                    </button>
                  )}

                  {siteConfig.showPricingSection && (
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeLandingTab === 'pricing'}
                      onClick={() => navigateLandingTab('pricing')}
                      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 lg:px-3 text-xs font-semibold transition-all whitespace-nowrap ${
                        activeLandingTab === 'pricing'
                          ? 'text-white shadow-sm'
                          : 'text-slate-600 hover:bg-white/80 hover:text-[#064E3B] dark:text-emerald-100/80 dark:hover:bg-emerald-900/50'
                      }`}
                      style={activeLandingTab === 'pricing' ? { backgroundColor: accent.primary } : undefined}
                    >
                      <Tag className="hidden h-3.5 w-3.5 shrink-0 xl:block" />
                      <span>Harga</span>
                    </button>
                  )}

                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeLandingTab === 'guide'}
                    onClick={() => navigateLandingTab('guide')}
                    className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 lg:px-3 text-xs font-semibold transition-all whitespace-nowrap ${
                      activeLandingTab === 'guide'
                        ? 'text-white shadow-sm'
                        : 'text-slate-600 hover:bg-white/80 hover:text-[#064E3B] dark:text-emerald-100/80 dark:hover:bg-emerald-900/50'
                    }`}
                    style={activeLandingTab === 'guide' ? { backgroundColor: accent.primary } : undefined}
                  >
                    <BookOpen className="hidden h-3.5 w-3.5 shrink-0 xl:block" />
                    <span>Cara Pesan &amp; Panduan</span>
                  </button>
                </div>
              </nav>
            )}

            <div className="flex shrink-0 items-center gap-2">
              {!showPurchaseView && (
                <>
                  {siteConfig.redownloadPortal?.enabled !== false && (
                    <button
                      type="button"
                      title="Portal pembeli untuk unduh ulang file modul dengan Kode Lisensi & Email"
                      onClick={() => openPurchase({ subView: 'portal' })}
                      className="hidden h-9 items-center gap-1.5 rounded-xl border border-emerald-200/90 bg-emerald-50/80 px-2.5 lg:px-3 text-xs font-semibold text-[#064E3B] transition-colors hover:bg-emerald-100 sm:inline-flex whitespace-nowrap dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-200 dark:hover:bg-emerald-900/60"
                    >
                      <Download className="h-3.5 w-3.5 shrink-0" />
                      <span className="hidden lg:inline">Unduh Ulang</span>
                      <span className="lg:hidden">Unduh</span>
                    </button>
                  )}
                  <button
                    type="button"
                    title="Perpanjang atau cek status pesanan lisensi"
                    onClick={() => openPurchase({ subView: 'status' })}
                    className="hidden h-9 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2.5 lg:px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-[#064E3B] sm:inline-flex whitespace-nowrap dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/60"
                  >
                    <KeyRound className="h-3.5 w-3.5 shrink-0" />
                    <span className="hidden lg:inline">Cek Pesanan</span>
                    <span className="lg:hidden">Cek</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  if (showPurchaseView) {
                    closePurchaseView();
                  } else {
                    openPurchase({ moduleCodes: ['AHA111'], subView: 'buy' });
                  }
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 sm:px-4 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90 whitespace-nowrap"
                style={{ backgroundColor: accent.primary }}
              >
                <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                <span>{showPurchaseView ? 'Kembali ke Beranda' : 'Pesan Lisensi'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Ubah tema tampilan"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-700 transition-colors hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/60"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {!showPurchaseView && (
            <div
              role="tablist"
              aria-label="Navigasi halaman seluler"
              className="flex items-center gap-1.5 overflow-x-auto border-t border-emerald-950/10 bg-slate-50/75 px-3 py-2 md:hidden dark:border-emerald-900/60 dark:bg-[#041D14]/90"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeLandingTab === 'home'}
                onClick={() => navigateLandingTab('home')}
                className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  activeLandingTab === 'home'
                    ? 'text-white shadow-sm'
                    : 'bg-white text-slate-700 hover:text-[#064E3B] dark:bg-[#092C1F] dark:text-emerald-100/85'
                }`}
                style={activeLandingTab === 'home' ? { backgroundColor: accent.primary } : undefined}
              >
                <Home className="h-3.5 w-3.5 shrink-0" />
                <span>Beranda</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeLandingTab === 'modules'}
                onClick={() => navigateLandingTab('modules')}
                className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  activeLandingTab === 'modules'
                    ? 'text-white shadow-sm'
                    : 'bg-white text-slate-700 hover:text-[#064E3B] dark:bg-[#092C1F] dark:text-emerald-100/85'
                }`}
                style={activeLandingTab === 'modules' ? { backgroundColor: accent.primary } : undefined}
              >
                <FolderTree className="h-3.5 w-3.5 shrink-0" />
                <span>Informasi Semua Modul</span>
              </button>
              {siteConfig.showCatalogSection && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeLandingTab === 'catalog'}
                  onClick={() => navigateLandingTab('catalog')}
                  className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    activeLandingTab === 'catalog'
                      ? 'text-white shadow-sm'
                      : 'bg-white text-slate-700 hover:text-[#064E3B] dark:bg-[#092C1F] dark:text-emerald-100/85'
                  }`}
                  style={activeLandingTab === 'catalog' ? { backgroundColor: accent.primary } : undefined}
                >
                  <Layers className="h-3.5 w-3.5 shrink-0" />
                  <span>Katalog</span>
                </button>
              )}
              {siteConfig.showPricingSection && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeLandingTab === 'pricing'}
                  onClick={() => navigateLandingTab('pricing')}
                  className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    activeLandingTab === 'pricing'
                      ? 'text-white shadow-sm'
                      : 'bg-white text-slate-700 hover:text-[#064E3B] dark:bg-[#092C1F] dark:text-emerald-100/85'
                  }`}
                  style={activeLandingTab === 'pricing' ? { backgroundColor: accent.primary } : undefined}
                >
                  <Tag className="h-3.5 w-3.5 shrink-0" />
                  <span>Harga</span>
                </button>
              )}
              <button
                type="button"
                role="tab"
                aria-selected={activeLandingTab === 'guide'}
                onClick={() => navigateLandingTab('guide')}
                className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  activeLandingTab === 'guide'
                    ? 'text-white shadow-sm'
                    : 'bg-white text-slate-700 hover:text-[#064E3B] dark:bg-[#092C1F] dark:text-emerald-100/85'
                }`}
                style={activeLandingTab === 'guide' ? { backgroundColor: accent.primary } : undefined}
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                <span>Cara Pesan &amp; Panduan</span>
              </button>
              <button
                type="button"
                onClick={() => openPurchase({ subView: 'status' })}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 text-[11px] font-semibold text-slate-700 transition-colors hover:text-[#064E3B] whitespace-nowrap dark:bg-[#092C1F] dark:text-emerald-100/85"
              >
                <KeyRound className="h-3.5 w-3.5 shrink-0" />
                <span>Cek Pesanan</span>
              </button>
              {siteConfig.redownloadPortal?.enabled !== false && (
                <button
                  type="button"
                  onClick={() => openPurchase({ subView: 'portal' })}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-emerald-50 px-2.5 text-[11px] font-semibold text-[#064E3B] transition-colors hover:bg-emerald-100 whitespace-nowrap dark:bg-emerald-900/60 dark:text-emerald-100"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" />
                  <span>Unduh Ulang</span>
                </button>
              )}
            </div>
          )}
        </header>

        {showPurchaseView ? (
          purchasePreset.subView === 'portal' ? (
            <main className="flex flex-1 items-start justify-center py-6 sm:py-10">
              <BuyerRedownloadPortalView
                dbMode={dbStatus === 'connected' ? 'gas' : 'demo'}
                backLabel="Kembali ke Beranda"
                onBack={closePurchaseView}
                onOpenRenew={() => openPurchase({ subView: 'renew' })}
              />
            </main>
          ) : (
            <PurchaseFlowView
              key={`${purchasePreset.packageId}-${purchasePreset.subView}-${(purchasePreset.moduleCodes || []).join(',')}-${purchasePreset.orderQuery || ''}`}
              dbMode={dbStatus === 'connected' ? 'gas' : 'demo'}
              initialPackageId={purchasePreset.packageId}
              initialLabs={purchasePreset.labs}
              initialModuleCodes={purchasePreset.moduleCodes}
              initialSubView={purchasePreset.subView}
              initialOrderQuery={purchasePreset.orderQuery}
              backLabel="Kembali ke Beranda"
              onBackToLogin={closePurchaseView}
            />
          )
        ) : activeLandingTab === 'modules' ? (
          <AllModulesDirectoryTab
            groups={siteConfig.catalogGroups}
            accentColor={accent.primary}
            availableBadgeText={siteConfig.catalogAvailableBadge}
            comingSoonText={siteConfig.catalogComingSoonText}
            onOrderModule={(mod, labs) =>
              openPurchase({
                packageId: 'satuan_1',
                labs,
                moduleCodes: [mod.code],
                subView: 'buy',
              })
            }
            onBackHome={() => navigateLandingTab('home')}
          />
        ) : activeLandingTab === 'catalog' && siteConfig.showCatalogSection ? (
          <main className="flex-1">
            <section className="py-10 sm:py-14">
              <div className="mx-auto max-w-6xl px-4 sm:px-6">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <button
                      type="button"
                      onClick={() => navigateLandingTab('home')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#064E3B] hover:underline dark:text-emerald-300"
                    >
                      <Home className="h-3.5 w-3.5" />
                      <span>Kembali ke Beranda</span>
                    </button>
                    <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                      {siteConfig.catalogTitle || 'Katalog Modul yang Tersedia'}
                    </h1>
                    <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-emerald-100/75">
                      {siteConfig.catalogSubtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateLandingTab('modules')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-950/15 bg-white px-3.5 text-xs font-semibold text-[#064E3B] transition-colors hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-200 dark:hover:bg-emerald-900/50"
                  >
                    <FolderTree className="h-3.5 w-3.5" />
                    <span>Buka Direktori Semua Modul</span>
                  </button>
                </div>

                {siteConfig.catalogBannerUrl && (
                  <div className="mb-8 overflow-hidden rounded-2xl border border-slate-200 dark:border-emerald-900/70">
                    <img
                      src={siteConfig.catalogBannerUrl}
                      alt={`Banner katalog ${siteConfig.brandName}`}
                      className="max-h-64 w-full object-cover"
                    />
                  </div>
                )}

                <ModuleCatalogBrowser
                  groups={siteConfig.catalogGroups}
                  accentColor={accent.primary}
                  availableBadgeText={siteConfig.catalogAvailableBadge}
                  comingSoonText={siteConfig.catalogComingSoonText}
                  orderButtonLabel={siteConfig.catalogOrderButtonLabel}
                  onOrderModule={(mod, labs) =>
                    openPurchase({
                      packageId: 'satuan_1',
                      labs,
                      moduleCodes: [mod.code],
                      subView: 'buy',
                    })
                  }
                />
              </div>
            </section>
          </main>
        ) : activeLandingTab === 'pricing' && siteConfig.showPricingSection ? (
          <main className="flex-1">
            <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div className="max-w-2xl">
                  <button
                    type="button"
                    onClick={() => navigateLandingTab('home')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#064E3B] hover:underline dark:text-emerald-300"
                  >
                    <Home className="h-3.5 w-3.5" />
                    <span>Kembali ke Beranda</span>
                  </button>
                  <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                    {siteConfig.pricingTitle || 'Harga Lisensi Sederhana & Transparan'}
                  </h1>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-emerald-100/75">
                    {siteConfig.pricingSubtitle}
                  </p>
                </div>
                {siteConfig.showOrderingSection && (
                  <button
                    type="button"
                    onClick={() => navigateLandingTab('ordering')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-950/15 bg-white px-3.5 text-xs font-semibold text-[#064E3B] transition-colors hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-200 dark:hover:bg-emerald-900/50"
                  >
                    <ClipboardList className="h-3.5 w-3.5" />
                    <span>Lihat Cara Pesan</span>
                  </button>
                )}
              </div>

              <div className="mt-8 grid gap-6 lg:grid-cols-12">
                <div className="flex flex-col justify-between rounded-2xl border border-[#064E3B] bg-[#052B20] p-6 text-white shadow-xl lg:col-span-5 dark:border-emerald-500/70 dark:bg-[#052419]">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                      {siteConfig.pricingCardLabel || 'Daftar Harga Per Modul Induk'}
                    </p>
                    <div className="mt-4 space-y-2.5">
                      {liveSellableModules.length > 0 ? (
                        liveSellableModules.map((mod) => (
                          <div
                            key={mod.code}
                            className="flex items-center justify-between gap-3 rounded-xl border border-emerald-700/60 bg-[#07382A] px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-white">{mod.name}</p>
                              <p className="truncate text-[10px] text-emerald-200/80">
                                {mod.groupName} · {mod.categoryName}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="font-mono text-sm font-extrabold tabular-nums text-emerald-300">
                                {formatRupiah(mod.pricePerYear || pricePerYear)}
                              </p>
                              <p className="text-[10px] text-emerald-200/75">/ tahun</p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div>
                          <p className="font-mono text-4xl font-extrabold tabular-nums">
                            {formatRupiah(pricePerYear)}
                          </p>
                          <p className="mt-1 text-xs text-emerald-200/85">
                            per modul / per tahun (bebas pilih berapa tahun aktivasi)
                          </p>
                        </div>
                      )}
                    </div>
                    <ul className="mt-5 space-y-2 border-t border-emerald-800/70 pt-4 text-xs text-emerald-100/90">
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <span>{siteConfig.deliveryNoticeText}</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <span>Aktif hingga 2 perangkat komputer secara bersamaan</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <span>Konfirmasi pesanan &amp; lisensi dikirim ke email Anda dari {adminEmail}</span>
                      </li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => openPurchase({ moduleCodes: liveSellableModules[0] ? [liveSellableModules[0].code] : ['AHA111'], subView: 'buy' })}
                    className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-emerald-950 transition-colors hover:bg-emerald-400"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>Pesan Sekarang</span>
                  </button>
                </div>

                {/* Kalkulator Estimasi Biaya Tahunan (WebMCP Declarative Form) */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const baseTotal = Math.max(1, calcModuleCount) * pricePerYear * Math.max(1, calcYears);
                    const pricing = calculateOrderPricingBreakdown({
                      baseSubtotal: baseTotal,
                      moduleCount: calcModuleCount,
                      bundleTiers: siteConfig.bundleTiers,
                      promoCodes: siteConfig.promoCodes,
                      enteredPromoCode: promoCheckSubmitted,
                    });
                    setCalcResult(
                      `${calcModuleCount} modul × ${formatRupiah(pricePerYear)} × ${calcYears} tahun = ${formatRupiah(pricing.finalTotal)}${
                        pricing.bundleDiscount > 0 || pricing.promoDiscount > 0
                          ? ` (hemat ${formatRupiah(pricing.bundleDiscount + pricing.promoDiscount)})`
                          : ''
                      }`
                    );
                  }}
                  {...({
                    toolname: 'calculate_license_price',
                    tooldescription: `Hitung estimasi total biaya lisensi tahunan AHA MATH LAB (${formatRupiah(pricePerYear)} per modul per tahun, bebas pilih durasi tahun).`,
                  } as Record<string, string>)}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 text-xs lg:col-span-7 dark:border-emerald-900/70 dark:bg-[#062117]"
                >
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Simulasi Biaya Lisensi Tahunan
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-emerald-100/75">
                      Atur jumlah modul, durasi tahun, dan cek kode promo Anda untuk estimasi otomatis termasuk diskon paket bundling.
                    </p>

                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="calc-modules"
                          className="block font-semibold text-slate-700 dark:text-emerald-200"
                        >
                          Jumlah Modul
                        </label>
                        <input
                          id="calc-modules"
                          name="moduleCount"
                          type="number"
                          min={1}
                          max={20}
                          value={calcModuleCount}
                          onChange={(e) =>
                            setCalcModuleCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))
                          }
                          className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#064E3B] focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="calc-years"
                          className="block font-semibold text-slate-700 dark:text-emerald-200"
                        >
                          Durasi Aktivasi (Tahun)
                        </label>
                        <input
                          id="calc-years"
                          name="years"
                          type="number"
                          min={1}
                          max={20}
                          value={calcYears}
                          onChange={(e) =>
                            setCalcYears(Math.max(1, Math.min(20, Number(e.target.value) || 1)))
                          }
                          className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#064E3B] focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                        />
                      </div>
                    </div>

                    {/* Cek Kode Promo Interaktif */}
                    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-emerald-800/70 dark:bg-[#031A12]">
                      <label
                        htmlFor="pricing-promo-check"
                        className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-emerald-300"
                      >
                        <Tag className="h-3.5 w-3.5" />
                        <span>Cek Kode Promo</span>
                      </label>
                      <div className="mt-2 flex gap-2">
                        <input
                          id="pricing-promo-check"
                          type="text"
                          value={promoCheckInput}
                          onChange={(e) => setPromoCheckInput(e.target.value.toUpperCase())}
                          placeholder="Masukkan kode promo (mis. AHASEKOLAH15)"
                          className="min-h-[38px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-400 focus:border-[#064E3B] focus:outline-none dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setPromoCheckSubmitted(promoCheckInput.trim().toUpperCase())}
                          className="min-h-[38px] shrink-0 rounded-lg bg-[#064E3B] px-3.5 text-xs font-semibold text-white hover:bg-[#065F46]"
                        >
                          Cek Kode
                        </button>
                        {promoCheckSubmitted && (
                          <button
                            type="button"
                            onClick={() => {
                              setPromoCheckInput('');
                              setPromoCheckSubmitted('');
                            }}
                            className="min-h-[38px] shrink-0 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-emerald-800 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                      {(() => {
                        if (!promoCheckSubmitted) return null;
                        const check = calculateOrderPricingBreakdown({
                          baseSubtotal: Math.max(1, calcModuleCount) * pricePerYear * Math.max(1, calcYears),
                          moduleCount: calcModuleCount,
                          bundleTiers: siteConfig.bundleTiers,
                          promoCodes: siteConfig.promoCodes,
                          enteredPromoCode: promoCheckSubmitted,
                        });
                        if (check.promoError) {
                          return (
                            <p className="mt-2 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                              {check.promoError}
                            </p>
                          );
                        }
                        if (check.promoDiscount > 0) {
                          return (
                            <p className="mt-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                              Kode <strong>{check.appliedPromoCode}</strong> valid ({check.appliedPromoLabel}) — potongan {formatRupiah(check.promoDiscount)}.
                            </p>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  </div>

                  {(() => {
                    const livePricing = calculateOrderPricingBreakdown({
                      baseSubtotal: Math.max(1, calcModuleCount) * pricePerYear * Math.max(1, calcYears),
                      moduleCount: calcModuleCount,
                      bundleTiers: siteConfig.bundleTiers,
                      promoCodes: siteConfig.promoCodes,
                      enteredPromoCode: promoCheckSubmitted,
                    });
                    return (
                      <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-emerald-900/60">
                        <div className="space-y-1 text-[11px]">
                          <div className="flex items-center justify-between text-slate-500 dark:text-emerald-200/70">
                            <span>Subtotal ({calcModuleCount} modul × {calcYears} thn)</span>
                            <span className="font-mono tabular-nums">{formatRupiah(livePricing.subtotal)}</span>
                          </div>
                          {livePricing.bundleDiscount > 0 && (
                            <div className="flex items-center justify-between font-semibold text-emerald-700 dark:text-emerald-300">
                              <span>{livePricing.appliedBundleLabel}</span>
                              <span className="font-mono tabular-nums">-{formatRupiah(livePricing.bundleDiscount)}</span>
                            </div>
                          )}
                          {livePricing.promoDiscount > 0 && (
                            <div className="flex items-center justify-between font-semibold text-emerald-700 dark:text-emerald-300">
                              <span>Promo {livePricing.appliedPromoCode}</span>
                              <span className="font-mono tabular-nums">-{formatRupiah(livePricing.promoDiscount)}</span>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-600 dark:text-emerald-200/80">
                            Estimasi Total Tagihan:
                          </span>
                          <span className="font-mono text-xl font-extrabold tabular-nums text-[#064E3B] dark:text-emerald-300">
                            {formatRupiah(livePricing.finalTotal)}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="submit"
                            className="min-h-[40px] rounded-lg border border-[#064E3B] px-4 py-2 text-xs font-semibold text-[#064E3B] hover:bg-emerald-50 dark:border-emerald-500 dark:text-emerald-300 dark:hover:bg-emerald-900/40"
                          >
                            Hitung Ulang
                          </button>
                          <button
                            type="button"
                            onClick={() => openPurchase({ moduleCodes: ['AHA111'], subView: 'buy' })}
                            className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
                          >
                            <span>Lanjut ke Formulir Pesanan</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {calcResult && (
                          <p className="font-mono text-[11px] font-semibold tabular-nums text-[#064E3B] dark:text-emerald-300">
                            {calcResult}
                          </p>
                        )}
                        {siteConfig.pricingNote && (
                          <p className="text-[11px] text-slate-500 dark:text-emerald-200/65">
                            {siteConfig.pricingNote}
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </form>
              </div>

              {/* Informasi Paket Bundling Otomatis */}
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {(siteConfig.bundleTiers || []).filter((t) => t.enabled).map((tier) => (
                  <div
                    key={tier.id}
                    className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-white p-5 dark:border-emerald-800/70 dark:bg-[#062117]"
                  >
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        Paket Bundling Otomatis
                      </p>
                      <h3 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                        {tier.label}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-emerald-100/80">
                        Pesan minimal <strong>{tier.minModules} modul</strong> sekaligus dalam satu transaksi untuk mendapatkan diskon otomatis <strong>{tier.discountPercent}%</strong> tanpa kode promo.
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-emerald-900/60">
                      <span className="font-mono text-lg font-extrabold tabular-nums text-[#064E3B] dark:text-emerald-300">
                        -{tier.discountPercent}%
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCalcModuleCount(tier.minModules);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="text-xs font-semibold text-[#064E3B] hover:underline dark:text-emerald-300"
                      >
                        Simulasikan ({tier.minModules} modul)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </main>
        ) : activeLandingTab === 'guide' ? (
          <VisitorGuideTab
            brandName={siteConfig.brandName}
            adminEmail={adminEmail}
            accentColor={accent.primary}
            orderingTitle={siteConfig.orderingTitle}
            orderingSubtitle={siteConfig.orderingSubtitle}
            orderSteps={siteConfig.orderSteps}
            enabledPaymentMethods={enabledPaymentMethods}
            showPricingSection={siteConfig.showPricingSection}
            onBackHome={() => navigateLandingTab('home')}
            onOpenPurchase={() => openPurchase({ moduleCodes: ['AHA111'], subView: 'buy' })}
            onOpenStatus={() => openPurchase({ subView: 'status' })}
            onOpenPricing={() => navigateLandingTab('pricing')}
            onOpenModules={() => navigateLandingTab('modules')}
            onOpenChat={() => setChatOpen(true)}
          />
        ) : (
          <main className="flex-1">
            {/* Hero Halaman Beranda */}
            <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pt-10 pb-10 sm:px-6 lg:grid-cols-12 lg:pt-14 lg:pb-12">
              <div className="lg:col-span-7">
                <div className="mb-4">
                  <BrandLogo
                    customLogoUrl={siteConfig.logoDataUrl}
                    variant="auto"
                    brandName={siteConfig.brandName}
                    slogan={slogan}
                    showSlogan={false}
                    size="xl"
                  />
                  <p className="mt-1.5 text-sm font-bold italic tracking-wide text-[#065F46] sm:text-base dark:text-emerald-300">
                    {slogan}
                  </p>
                </div>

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
                    onClick={() => openPurchase({ moduleCodes: ['AHA111'], subView: 'buy' })}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: accent.primary }}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    <span>{siteConfig.heroCtaLabel}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateLandingTab('modules')}
                    className="inline-flex min-h-[46px] items-center gap-1.5 px-4 py-3 text-sm font-semibold text-[#064E3B] transition-colors hover:underline dark:text-emerald-300"
                  >
                    <span>Lihat Semua Modul &amp; Sub-Sub</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                {siteConfig.showHeroStats && (
                  <dl className="mt-9 grid max-w-xl grid-cols-3 gap-4 border-t border-emerald-950/10 pt-6 dark:border-emerald-900/70">
                    {(siteConfig.heroStats.length > 0
                      ? siteConfig.heroStats
                      : [
                          { value: '4 LAB', label: 'Kategori Utama' },
                          { value: `${liveSellableModules.length} Modul`, label: 'Siap Dipesan' },
                          { value: '2 Perangkat', label: 'Slot Lisensi' },
                        ]
                    ).map((st, idx) => (
                      <div key={`${st.label}-${idx}`}>
                        <dt className="text-xs text-slate-500 dark:text-emerald-200/70">{st.label}</dt>
                        <dd className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                          {st.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}

                <div
                  aria-label="Statistik pengunjung website"
                  className="mt-5 flex max-w-xl flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-emerald-950/10 bg-white/80 px-4 py-2.5 text-xs text-slate-700 backdrop-blur-sm dark:border-emerald-800/70 dark:bg-[#062117]/80 dark:text-emerald-100/90"
                >
                  <div className="flex items-center gap-1.5 font-semibold text-[#064E3B] dark:text-emerald-300">
                    <Users className="h-3.5 w-3.5 shrink-0" />
                    <span>Pengunjung Website</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] tabular-nums">
                    <span>
                      Total:{' '}
                      <strong className="text-slate-900 dark:text-white">
                        {visitorStats ? visitorStats.totalVisits.toLocaleString('id-ID') : '—'}
                      </strong>
                    </span>
                    <span className="text-slate-300 dark:text-emerald-800" aria-hidden="true">|</span>
                    <span>
                      Hari Ini:{' '}
                      <strong className="text-emerald-800 dark:text-emerald-300">
                        {visitorStats ? visitorStats.todayVisits.toLocaleString('id-ID') : '—'}
                      </strong>
                    </span>
                    <span className="text-slate-300 dark:text-emerald-800" aria-hidden="true">|</span>
                    <span>
                      Unik:{' '}
                      <strong className="text-slate-900 dark:text-white">
                        {visitorStats ? visitorStats.uniqueVisitors.toLocaleString('id-ID') : '—'}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-emerald-950/10 bg-white shadow-xl dark:border-emerald-800/70 dark:bg-[#062117]">
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#031A12]">
                    <img
                      src={siteConfig.showcaseImageUrl || DEFAULT_SHOWCASE_IMAGE_URL || showcaseImg}
                      alt={`Pratinjau media pembelajaran matematika interaktif ${siteConfig.brandName}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-semibold text-[#064E3B] dark:text-emerald-300">
                      Keunggulan Setiap Modul Interaktif
                    </p>
                    <ul className="mt-2.5 space-y-2 text-xs text-slate-700 dark:text-emerald-100/85">
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#064E3B] dark:text-emerald-400" />
                        <span>Eksplorasi langsung: ubah input, amati perubahan grafik &amp; temukan konsepnya</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#064E3B] dark:text-emerald-400" />
                        <span>Kode lisensi khusus beserta file modul yang dipesan dikirim langsung ke email</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#064E3B] dark:text-emerald-400" />
                        <span>Aktivasi tahunan fleksibel untuk hingga 2 perangkat komputer aktif</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>

            {/* Navigasi Cepat Antar Halaman */}
            <section className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <button
                  type="button"
                  onClick={() => navigateLandingTab('modules')}
                  className="group flex flex-col justify-between rounded-2xl border border-emerald-950/10 bg-white/85 p-5 text-left transition-all hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-md dark:border-emerald-800/70 dark:bg-[#062117]/85"
                >
                  <div>
                    <div
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: accent.primary }}
                    >
                      <FolderTree className="h-4 w-4" />
                    </div>
                    <h2 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                      Informasi Semua Modul
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-emerald-100/75">
                      Struktur lengkap Modul Utama, Modul Induk, dan Sub-Sub Modul.
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#064E3B] group-hover:underline dark:text-emerald-300">
                    <span>Buka Halaman</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>

                {siteConfig.showCatalogSection && (
                  <button
                    type="button"
                    onClick={() => navigateLandingTab('catalog')}
                    className="group flex flex-col justify-between rounded-2xl border border-emerald-950/10 bg-white/85 p-5 text-left transition-all hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-md dark:border-emerald-800/70 dark:bg-[#062117]/85"
                  >
                    <div>
                      <div
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white"
                        style={{ backgroundColor: accent.primary }}
                      >
                        <Layers className="h-4 w-4" />
                      </div>
                      <h2 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                        Katalog Modul
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-emerald-100/75">
                        Jelajahi modul yang tersedia dan pilih langsung untuk dipesan.
                      </p>
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#064E3B] group-hover:underline dark:text-emerald-300">
                      <span>Buka Katalog</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                )}

                {siteConfig.showPricingSection && (
                  <button
                    type="button"
                    onClick={() => navigateLandingTab('pricing')}
                    className="group flex flex-col justify-between rounded-2xl border border-emerald-950/10 bg-white/85 p-5 text-left transition-all hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-md dark:border-emerald-800/70 dark:bg-[#062117]/85"
                  >
                    <div>
                      <div
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white"
                        style={{ backgroundColor: accent.primary }}
                      >
                        <Tag className="h-4 w-4" />
                      </div>
                      <h2 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                        Harga &amp; Simulasi
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-emerald-100/75">
                        Rincian harga lisensi tahunan dan kalkulator simulasi biaya.
                      </p>
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#064E3B] group-hover:underline dark:text-emerald-300">
                      <span>Cek Harga</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => navigateLandingTab('guide')}
                  className="group flex flex-col justify-between rounded-2xl border border-emerald-950/10 bg-white/85 p-5 text-left transition-all hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-md dark:border-emerald-800/70 dark:bg-[#062117]/85"
                >
                  <div>
                    <div
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: accent.primary }}
                    >
                      <BookOpen className="h-4 w-4" />
                    </div>
                    <h2 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                      Cara Pesan &amp; Panduan
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-emerald-100/75">
                      Langkah pemesanan, rekening resmi, buka blokir Excel, aturan 1 hari, dan FAQ.
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#064E3B] group-hover:underline dark:text-emerald-300">
                    <span>Buka Halaman</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              </div>
            </section>
          </main>
        )}

        {/* Footer Publik dengan Akses Admin Tersembunyi / Halus */}
        <footer className="border-t border-emerald-950/10 bg-white/90 py-6 text-xs text-slate-600 dark:border-emerald-900/70 dark:bg-[#041C14] dark:text-emerald-200/70">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
            <p>{siteConfig.footerCopyrightText || `© 2026 ${siteConfig.brandName} · ${slogan} ·`}</p>
            <nav aria-label="Informasi dan kebijakan" className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setActiveInfoPage('tentang')}
                className="inline-flex items-center gap-1 hover:text-[#064E3B] hover:underline dark:hover:text-white"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Tentang</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveInfoPage('profil')}
                className="hover:text-[#064E3B] hover:underline dark:hover:text-white"
              >
                Profil
              </button>
              <button
                type="button"
                onClick={() => setActiveInfoPage('kontak')}
                className="hover:text-[#064E3B] hover:underline dark:hover:text-white"
              >
                Kontak
              </button>
              <button
                type="button"
                onClick={() => setActiveInfoPage('privasi')}
                className="hover:text-[#064E3B] hover:underline dark:hover:text-white"
              >
                Privasi
              </button>
              <button
                type="button"
                onClick={() => setActiveInfoPage('ketentuan')}
                className="hover:text-[#064E3B] hover:underline dark:hover:text-white"
              >
                Ketentuan
              </button>
              <button
                type="button"
                onClick={() => setChatOpen(true)}
                className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>Chat Admin</span>
                {chatUnreadCount > 0 && (
                  <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-extrabold text-slate-950">
                    {chatUnreadCount}
                  </span>
                )}
              </button>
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
                <strong>AHA MATH LAB ({APP_VERSION})</strong> — <em>{slogan}</em>. Media Pembelajaran Matematika Interaktif dengan katalog 4 judul utama (<strong>GEO LAB</strong>, <strong>MATRIX LAB</strong>, <strong>STAT LAB</strong>, dan <strong>QUIZ LAB</strong>), pengiriman kode lisensi beserta file modul ke email pembeli setelah konfirmasi admin, dan dukungan resmi di <strong>{adminEmail}</strong>.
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

      {/* Modal Aktif Profil / Kontak / Privasi / Ketentuan (Dapat diedit Admin) */}
      {activeInfoPage && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#031A12]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <div className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-50">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-emerald-900">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {siteConfig.infoPages[activeInfoPage].title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-emerald-200/70">
                  {siteConfig.infoPages[activeInfoPage].subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveInfoPage(null)}
                aria-label="Tutup jendela informasi"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-emerald-300 dark:hover:bg-emerald-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              <div className="mb-4 flex flex-wrap gap-1.5 border-b border-slate-100 pb-3 dark:border-emerald-900/60">
                {(
                  [
                    { key: 'tentang', label: 'Tentang' },
                    { key: 'profil', label: 'Profil' },
                    { key: 'kontak', label: 'Kontak' },
                    { key: 'privasi', label: 'Privasi' },
                    { key: 'ketentuan', label: 'Ketentuan' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setActiveInfoPage(item.key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      activeInfoPage === item.key
                        ? 'text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-emerald-950 dark:text-emerald-200 dark:hover:bg-emerald-900'
                    }`}
                    style={
                      activeInfoPage === item.key ? { backgroundColor: accent.primary } : undefined
                    }
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {activeInfoPage === 'kontak' && (
                <div className="mb-4 grid gap-2.5 sm:grid-cols-2">
                  {siteConfig.contactInfo?.phone && (
                    <a
                      href={`tel:${siteConfig.contactInfo.phone.replace(/[^+\d]/g, '')}`}
                      className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs transition-colors hover:bg-emerald-100/70 dark:border-emerald-800 dark:bg-[#031A12] dark:hover:bg-[#092C1F]"
                    >
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-emerald-300">
                          Telepon
                        </p>
                        <p className="mt-0.5 break-all font-semibold text-slate-900 dark:text-white">
                          {siteConfig.contactInfo.phone}
                        </p>
                      </div>
                    </a>
                  )}
                  {siteConfig.contactInfo?.whatsapp && (() => {
                    const waLinkPhone = toWhatsappWaMeNumber(siteConfig.contactInfo.whatsapp);
                    const waDisplay = waLinkPhone ? `+${waLinkPhone}` : siteConfig.contactInfo.whatsapp;
                    return (
                      <a
                        href={`https://wa.me/${waLinkPhone || siteConfig.contactInfo.whatsapp.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs transition-colors hover:bg-emerald-100/70 dark:border-emerald-800 dark:bg-[#031A12] dark:hover:bg-[#092C1F]"
                      >
                        <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-emerald-300">
                            WhatsApp
                          </p>
                          <p className="mt-0.5 break-all font-semibold text-slate-900 dark:text-white">
                            {waDisplay}
                          </p>
                        </div>
                      </a>
                    );
                  })()}
                  {siteConfig.contactInfo?.email && (
                    <a
                      href={`mailto:${siteConfig.contactInfo.email}`}
                      className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs transition-colors hover:bg-emerald-100/70 dark:border-emerald-800 dark:bg-[#031A12] dark:hover:bg-[#092C1F]"
                    >
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-emerald-300">
                          Email Resmi
                        </p>
                        <p className="mt-0.5 break-all font-semibold text-slate-900 dark:text-white">
                          {siteConfig.contactInfo.email}
                        </p>
                      </div>
                    </a>
                  )}
                  {siteConfig.contactInfo?.operatingHours && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs dark:border-emerald-800 dark:bg-[#031A12]">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-emerald-300">
                          Jam Operasional
                        </p>
                        <p className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                          {siteConfig.contactInfo.operatingHours}
                        </p>
                      </div>
                    </div>
                  )}
                  {(siteConfig.contactInfo?.extraItems || [])
                    .filter((it) => it.label.trim() && it.value.trim())
                    .map((it, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-emerald-800/80 dark:bg-[#031A12]"
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-emerald-300">
                            {it.label}
                          </p>
                          <p className="mt-0.5 break-all font-semibold text-slate-900 dark:text-white">
                            {it.value}
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              )}

              <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-emerald-100/85">
                {siteConfig.infoPages[activeInfoPage].body}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-6 py-3.5 dark:border-emerald-900">
              {activeInfoPage === 'tentang' && (
                <button
                  type="button"
                  onClick={() =>
                    exportRoleGuideAndDocsPdf(
                      getSavedRolePermissions(),
                      spreadsheetUrlInput,
                      gasUrlInput
                    )
                  }
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  <span>Download Panduan (PDF)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveInfoPage(null)}
                className="min-h-[38px] rounded-lg px-5 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                style={{ backgroundColor: accent.primary }}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Widget Floating Chat Pengunjung ke Admin AHA-MathLab */}
      <VisitorChatWidget
        accentPrimary={accent.primary}
        open={chatOpen}
        onOpenChange={setChatOpen}
        onUnreadCountChange={setChatUnreadCount}
      />
    </div>
  );
};
