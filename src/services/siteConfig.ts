import { useEffect, useState } from 'react';
import {
  PAYMENT_METHODS,
  PURCHASE_PACKAGES,
  type PaymentMethodInfo,
  type PurchasePackage,
} from '../types/license';
import {
  cloneCatalogGroups,
  getDefaultModulePrefixMap,
  MODULE_CATALOG_GROUPS,
  type CatalogGroupNode,
} from '../data/productCatalog';

export type AccentThemeId = 'emerald' | 'teal' | 'forest' | 'slate' | 'indigo';

export interface AccentPalette {
  id: AccentThemeId;
  label: string;
  primary: string;
  primaryHover: string;
  sidebarBg: string;
  sidebarBgDark: string;
  sidebarInner: string;
  accentText: string;
}

export const ACCENT_PALETTES: Record<AccentThemeId, AccentPalette> = {
  emerald: {
    id: 'emerald',
    label: 'Emerald Klasik',
    primary: '#064E3B',
    primaryHover: '#065F46',
    sidebarBg: '#052B20',
    sidebarBgDark: '#041C14',
    sidebarInner: '#031F17',
    accentText: '#064E3B',
  },
  forest: {
    id: 'forest',
    label: 'Hijau Hutan',
    primary: '#14532D',
    primaryHover: '#166534',
    sidebarBg: '#0E2D1A',
    sidebarBgDark: '#091E11',
    sidebarInner: '#071A0E',
    accentText: '#14532D',
  },
  teal: {
    id: 'teal',
    label: 'Teal Modern',
    primary: '#115E59',
    primaryHover: '#0F766E',
    sidebarBg: '#0A2E2C',
    sidebarBgDark: '#07201F',
    sidebarInner: '#051A19',
    accentText: '#115E59',
  },
  slate: {
    id: 'slate',
    label: 'Slate Profesional',
    primary: '#1E293B',
    primaryHover: '#334155',
    sidebarBg: '#0F172A',
    sidebarBgDark: '#090F1D',
    sidebarInner: '#081020',
    accentText: '#1E293B',
  },
  indigo: {
    id: 'indigo',
    label: 'Indigo Akademik',
    primary: '#312E81',
    primaryHover: '#3730A3',
    sidebarBg: '#1E1B4B',
    sidebarBgDark: '#121030',
    sidebarInner: '#131136',
    accentText: '#312E81',
  },
};

const LEGACY_DEFAULT_SHOWCASE_URL =
  '/assets/aistudio/Gemini_Generated_Image_e10f86afcba890e8_0705d0bd.jpeg';

export const DEFAULT_SHOWCASE_IMAGE_URL = '/images/hero-mathlab-emerald.jpg';

export const SHOWCASE_HERO_PRESETS = [
  {
    id: 'emerald-3d',
    label: 'Emerald 3D (Rekomendasi)',
    url: '/images/hero-mathlab-emerald.jpg',
  },
  {
    id: 'studio-laptop',
    label: 'Studio Laptop',
    url: '/images/hero-mathlab-studio.jpg',
  },
  {
    id: 'classic',
    label: 'Foto Sebelumnya',
    url: LEGACY_DEFAULT_SHOWCASE_URL,
  },
] as const;

export interface OrderStepItem {
  title: string;
  description: string;
}

export interface HeroStatItem {
  value: string;
  label: string;
}

export interface InfoPageContent {
  title: string;
  subtitle: string;
  body: string;
}

export interface InfoPagesConfig {
  tentang: InfoPageContent;
  profil: InfoPageContent;
  kontak: InfoPageContent;
  privasi: InfoPageContent;
  ketentuan: InfoPageContent;
}

export interface SiteConfig {
  // Brand & identitas
  brandName: string;
  slogan: string;
  brandSubtitle: string;
  adminEmail: string;
  footerCopyrightText: string;
  logoDataUrl: string;
  backgroundImageUrl: string;
  showcaseImageUrl: string;
  catalogBannerUrl: string;

  // Hero & tampilan utama konsumen
  heroEyebrow: string;
  heroTitle: string;
  heroDescription: string;
  heroCtaLabel: string;
  heroSecondaryCtaLabel: string;
  showHeroStats: boolean;
  heroStats: HeroStatItem[];

  // Pengaturan katalog konsumen
  showCatalogSection: boolean;
  catalogTitle: string;
  catalogSubtitle: string;
  catalogAvailableBadge: string;
  catalogComingSoonText: string;
  catalogOrderButtonLabel: string;

  // Pengaturan harga & tahun
  showPricingSection: boolean;
  pricingTitle: string;
  pricingSubtitle: string;
  pricingCardLabel: string;
  pricingNote: string;
  yearOptions: number[];

  // Cara pesan & pembayaran
  showOrderingSection: boolean;
  orderingTitle: string;
  orderingSubtitle: string;
  deliveryNoticeText: string;
  orderSteps: OrderStepItem[];
  paymentMethods: PaymentMethodInfo[];
  packages: PurchasePackage[];

  // Katalog modul & sub-sub yang dapat diatur admin
  catalogGroups: CatalogGroupNode[];

  // Halaman info footer (Tentang, Profil, Kontak, Privasi, Ketentuan)
  infoPages: InfoPagesConfig;

  // Pengaturan khusus Admin (TIDAK ditampilkan ke konsumen/publik)
  modulePrefixes: Record<string, string>;
  defaultModuleFileBaseUrl: string;
  excelAdminPassword: string;

  // Tema & Dashboard Admin
  accentTheme: AccentThemeId;
  dashboardShowChart: boolean;
  dashboardShowPackageStats: boolean;
  dashboardShowQuickActions: boolean;
  dashboardShowRecentOrders: boolean;
  dashboardShowActivationTrend: boolean;
  dashboardShowHeaderSearch: boolean;
}

export const DEFAULT_EXCEL_ADMIN_PASSWORD = 'admin123456';

const STORAGE_KEY = 'aha_math_lab_site_config_v2';
const SIDEBAR_HIDDEN_KEY = 'aha_math_lab_sidebar_hidden';
const UPDATE_EVENT = 'aha_site_config_updated';

export const DEFAULT_DELIVERY_NOTICE =
  'Setelah pembayaran dikonfirmasi admin, kode lisensi (untuk maks. 2 perangkat) beserta file modul yang dipesan akan dikirimkan ke email Anda.';

export const DEFAULT_ORDER_STEPS: OrderStepItem[] = [
  {
    title: '01. Pilih Modul & Durasi Tahun',
    description:
      'Pilih modul yang tersedia dari katalog (GEO LAB → Function Lab → Transformasi Fungsi atau Rotasi Fungsi) beserta masa aktif lisensi per tahun.',
  },
  {
    title: '02. Isi Data & Terima Email Pesanan',
    description:
      'Lengkapi nama, email aktif, nomor WhatsApp, dan instansi. Rincian pesanan otomatis dikirim ke email Anda dari admin@aha-mathlab.com.',
  },
  {
    title: '03. Transfer Bank BCA & Upload Bukti Bayar',
    description:
      'Pembayaran hanya melalui BANK BCA : 7640 7979 11 a/n Dominiscus Ponco Wibowo. Unggah bukti bayar untuk verifikasi cepat.',
  },
  {
    title: '04. Terima Kode Lisensi & File Modul',
    description: DEFAULT_DELIVERY_NOTICE,
  },
];

export const DEFAULT_INFO_PAGES: InfoPagesConfig = {
  tentang: {
    title: 'Tentang AHA MATH LAB',
    subtitle: 'Where Math Comes Alive · Platform Pembelajaran & Manajemen Lisensi',
    body: [
      'AHA MATH LAB adalah Media Pembelajaran Matematika Interaktif berbasis Excel VBA yang menghadirkan pengalaman belajar visual: pengguna memasukkan data, mencoba berbagai kemungkinan, mengamati perubahan grafik secara langsung, dan menemukan sendiri konsep matematikanya.',
      'Platform web ini berfungsi ganda sebagai etalase resmi pemesanan modul bagi guru, siswa, sekolah, dan tim MGMP, sekaligus konsol manajemen lisensi, verifikasi pembayaran, arsip sheet modul, serta administrasi hak akses bagi pengelola.',
      'Versi Aplikasi Saat Ini: v2.3.0 (terintegrasi dengan Google Apps Script Code.gs v2.3.0 dan database Google Sheets 8 tab).',
      'Tim Pengembang:\n• Dominicus Ponco Wibowo, S.Pd\n• Antonius Seno Pratomo, S.Kom',
    ].join('\n\n'),
  },
  profil: {
    title: 'Profil AHA MATH LAB',
    subtitle: 'Where Math Comes Alive',
    body: [
      'AHA MATH LAB adalah Media Pembelajaran Matematika Interaktif berbasis Excel VBA yang dirancang untuk guru, siswa, laboratorium sekolah, dan tim MGMP.',
      'Kami tidak hanya menghadirkan alat hitung matematika, tetapi pengalaman belajar yang hidup: pengguna memasukkan data, mencoba berbagai kemungkinan, mengamati setiap perubahan secara langsung, dan menemukan sendiri konsep matematikanya.',
      'Katalog utama kami mencakup 4 laboratorium: GEO LAB, MATRIX LAB, STAT LAB, dan QUIZ LAB. Saat ini modul Function Lab (Transformasi Fungsi dan Rotasi Fungsi) telah tersedia untuk digunakan, sementara modul lainnya sedang dalam proses pengembangan.',
      'Tim Pengembang:\n• Dominicus Ponco Wibowo, S.Pd\n• Antonius Seno Pratomo, S.Kom',
    ].join('\n\n'),
  },
  kontak: {
    title: 'Kontak & Dukungan Resmi',
    subtitle: 'Layanan Pelanggan & Bantuan Aktivasi AHA MATH LAB',
    body: [
      'Untuk pertanyaan seputar pemesanan lisensi modul, konfirmasi pembayaran, pengiriman file modul .xlsm, maupun bantuan aktivasi perangkat, silakan hubungi saluran resmi kami:',
      '• Telepon / WhatsApp Resmi: +62 812-3456-7890 (Chat WA: https://wa.me/6281234567890)\n• Email Resmi Admin: admin@aha-mathlab.com\n• Jam Operasional Layanan: Senin s.d. Sabtu, Pukul 08.00 - 17.00 WIB\n• Alamat Kantor: Jl. Pendidikan Matematika No. 45, Komplek Lab Sains, Jakarta Pusat',
      '• Rekening Pembayaran Resmi (Tunggal):\n  BANK BCA 7640 7979 11\n  a/n Dominiscus Ponco Wibowo',
      'Tim Pengelola:\n• Dominicus Ponco Wibowo, S.Pd\n• Antonius Seno Pratomo, S.Kom',
    ].join('\n\n'),
  },
  privasi: {
    title: 'Kebijakan Privasi',
    subtitle: 'Perlindungan Data Pembeli & Aktivasi Lisensi',
    body: [
      'AHA MATH LAB hanya mengumpulkan dan menyimpan data yang diperlukan untuk memproses pemesanan, memverifikasi pembayaran, mengirimkan email konfirmasi melalui admin@aha-mathlab.com, serta menerbitkan kode lisensi beserta file modul yang dipesan.',
      'Data yang diproses meliputi nama pembeli, alamat email, nomor WhatsApp, instansi/sekolah, bukti transfer Bank BCA, serta identitas perangkat aktif (maksimal 2 perangkat per kode lisensi) untuk menjaga keamanan penggunaan.',
      'Data disimpan secara aman pada basis data Google Sheets milik pengelola. Kami tidak menjual atau membagikan data pribadi Anda kepada pihak ketiga. Permintaan perubahan atau penghapusan data dapat diajukan melalui admin@aha-mathlab.com.',
    ].join('\n\n'),
  },
  ketentuan: {
    title: 'Syarat & Ketentuan',
    subtitle: 'Ketentuan Pembelian & Penggunaan Lisensi',
    body: [
      '1. Harga Lisensi: Rp 100.000 per modul per tahun dengan pilihan jumlah tahun aktivasi sesuai kebutuhan.',
      '2. Metode Pembayaran Tunggal: Transfer hanya melalui BANK BCA 7640 7979 11 a/n Dominiscus Ponco Wibowo.',
      '3. Konfirmasi & Pengiriman: Setelah melakukan transfer, pembeli wajib mengunggah bukti bayar. Setelah pembayaran dikonfirmasi admin, kode lisensi (untuk maks. 2 perangkat) beserta file modul yang dipesan akan dikirimkan ke email Anda.',
      '4. Batas Perangkat: Setiap kode lisensi berlaku maksimal untuk 2 perangkat aktif secara bersamaan. Perpindahan perangkat dapat dibantu oleh admin melalui email resmi admin@aha-mathlab.com.',
      '5. Larangan Distribusi Ulang: File modul dan kode lisensi bersifat resmi untuk pembeli/instansi terdaftar dan tidak diperkenankan untuk diperjualbelikan atau didistribusikan ulang tanpa izin tertulis.',
    ].join('\n\n'),
  },
};

export function getDefaultSiteConfig(): SiteConfig {
  return {
    brandName: 'AHA MATH LAB',
    slogan: 'Where Math Comes Alive',
    brandSubtitle: 'Where Math Comes Alive',
    adminEmail: 'admin@aha-mathlab.com',
    footerCopyrightText: '© 2026 AHA MATH LAB · Where Math Comes Alive ·',
    logoDataUrl: '',
    backgroundImageUrl: '',
    showcaseImageUrl: DEFAULT_SHOWCASE_IMAGE_URL,
    catalogBannerUrl: '',
    heroEyebrow: 'GEO LAB · MATRIX LAB · STAT LAB · QUIZ LAB',
    heroTitle: 'Media Pembelajaran Matematika Interaktif',
    heroDescription:
      'AHA MATH LAB tidak hanya menghadirkan alat hitung matematika, tetapi pengalaman belajar yang hidup dan interaktif: masukkan data, coba berbagai kemungkinan, amati setiap perubahan secara langsung, dan temukan sendiri konsep matematikanya.',
    heroCtaLabel: 'Pesan Lisensi Sekarang',
    heroSecondaryCtaLabel: 'Jelajahi Katalog',
    showHeroStats: true,
    heroStats: [
      { value: '4 Lab', label: 'Katalog Utama' },
      { value: 'Interaktif', label: 'Eksplorasi Visual' },
      { value: '2 Perangkat', label: 'Kuota Aktivasi' },
    ],
    showCatalogSection: true,
    catalogTitle: 'Katalog Modul yang Tersedia',
    catalogSubtitle:
      'Jelajahi koleksi modul pembelajaran interaktif kami — mulai dari eksplorasi transformasi hingga simulasi konsep matematika yang hidup di kelas.',
    catalogAvailableBadge: 'Siap Dipesan',
    catalogComingSoonText: 'Dalam Proses Pengembangan',
    catalogOrderButtonLabel: 'Pesan Modul Ini',
    showPricingSection: true,
    pricingTitle: 'Harga Lisensi Sederhana & Transparan',
    pricingSubtitle:
      'Satu skema harga yang jelas untuk setiap modul pilihan Anda dengan fleksibilitas durasi aktivasi tahunan.',
    pricingCardLabel: 'Lisensi Per Modul',
    pricingNote: 'Termasuk kode lisensi (maks. 2 perangkat aktif) dan file modul yang dipesan dikirim ke email setelah konfirmasi admin.',
    yearOptions: [1, 2, 3, 4, 5],
    showOrderingSection: true,
    orderingTitle: 'Cara Pemesanan & Pembayaran Resmi',
    orderingSubtitle:
      'Empat langkah mudah mulai dari memilih modul hingga menerima kode lisensi dan file modul di email Anda.',
    deliveryNoticeText: DEFAULT_DELIVERY_NOTICE,
    orderSteps: DEFAULT_ORDER_STEPS.map((s) => ({ ...s })),
    paymentMethods: PAYMENT_METHODS.map((m) => ({ ...m })),
    packages: PURCHASE_PACKAGES.map((pkg) => ({ ...pkg })),
    catalogGroups: cloneCatalogGroups(MODULE_CATALOG_GROUPS),
    infoPages: {
      tentang: { ...DEFAULT_INFO_PAGES.tentang },
      profil: { ...DEFAULT_INFO_PAGES.profil },
      kontak: { ...DEFAULT_INFO_PAGES.kontak },
      privasi: { ...DEFAULT_INFO_PAGES.privasi },
      ketentuan: { ...DEFAULT_INFO_PAGES.ketentuan },
    },
    modulePrefixes: getDefaultModulePrefixMap(),
    defaultModuleFileBaseUrl: '',
    excelAdminPassword: DEFAULT_EXCEL_ADMIN_PASSWORD,
    accentTheme: 'emerald',
    dashboardShowChart: true,
    dashboardShowPackageStats: true,
    dashboardShowQuickActions: true,
    dashboardShowRecentOrders: true,
    dashboardShowActivationTrend: true,
    dashboardShowHeaderSearch: true,
  };
}

function sanitizeSteps(steps?: OrderStepItem[]): OrderStepItem[] {
  const defaults = DEFAULT_ORDER_STEPS.map((s) => ({ ...s }));
  if (!Array.isArray(steps) || steps.length === 0) return defaults;
  return steps.map((s, idx) => {
    const title = String(s?.title || defaults[idx]?.title || '').replace(/berprefix modul/gi, '& File Modul');
    let description = String(s?.description || defaults[idx]?.description || '');
    if (/AHA111-XXXX-XXXX/i.test(description)) {
      description = DEFAULT_DELIVERY_NOTICE;
    }
    return { title, description };
  });
}

export function loadSiteConfig(): SiteConfig {
  const defaults = getDefaultSiteConfig();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SiteConfig>;

    const mergedPrefixes: Record<string, string> = {
      ...defaults.modulePrefixes,
      ...(parsed.modulePrefixes && typeof parsed.modulePrefixes === 'object' ? parsed.modulePrefixes : {}),
    };

    const rawCopyright = String(parsed.footerCopyrightText || '').trim();
    const cleanedCopyright =
      rawCopyright && !rawCopyright.includes('admin@aha-mathlab.com')
        ? rawCopyright
        : defaults.footerCopyrightText;

    const mergedInfo: InfoPagesConfig = {
      tentang: { ...defaults.infoPages.tentang, ...(parsed.infoPages?.tentang || {}) },
      profil: { ...defaults.infoPages.profil, ...(parsed.infoPages?.profil || {}) },
      kontak: { ...defaults.infoPages.kontak, ...(parsed.infoPages?.kontak || {}) },
      privasi: { ...defaults.infoPages.privasi, ...(parsed.infoPages?.privasi || {}) },
      ketentuan: { ...defaults.infoPages.ketentuan, ...(parsed.infoPages?.ketentuan || {}) },
    };

    const validYears =
      Array.isArray(parsed.yearOptions) && parsed.yearOptions.length > 0
        ? Array.from(
            new Set(
              parsed.yearOptions
                .map((y) => Math.max(1, Math.min(20, Math.floor(Number(y) || 0))))
                .filter((y) => y > 0)
            )
          ).sort((a, b) => a - b)
        : defaults.yearOptions;

    return {
      ...defaults,
      ...parsed,
      footerCopyrightText: cleanedCopyright,
      showcaseImageUrl:
        parsed.showcaseImageUrl &&
        parsed.showcaseImageUrl.trim() &&
        parsed.showcaseImageUrl.trim() !== LEGACY_DEFAULT_SHOWCASE_URL
          ? parsed.showcaseImageUrl
          : DEFAULT_SHOWCASE_IMAGE_URL,
      deliveryNoticeText:
        parsed.deliveryNoticeText && !/AHA111-XXXX-XXXX/i.test(parsed.deliveryNoticeText)
          ? parsed.deliveryNoticeText
          : defaults.deliveryNoticeText,
      accentTheme:
        parsed.accentTheme && parsed.accentTheme in ACCENT_PALETTES
          ? parsed.accentTheme
          : defaults.accentTheme,
      packages:
        Array.isArray(parsed.packages) && parsed.packages.length > 0
          ? parsed.packages.map((p, idx) => ({
              ...(defaults.packages[idx] || defaults.packages[0]),
              ...p,
              fiturUtama:
                p.fiturUtama && !/AHA111-XXXX-XXXX/i.test(p.fiturUtama)
                  ? p.fiturUtama
                  : defaults.packages[idx]?.fiturUtama || defaults.packages[0].fiturUtama,
            }))
          : defaults.packages,
      orderSteps: sanitizeSteps(parsed.orderSteps),
      paymentMethods:
        Array.isArray(parsed.paymentMethods) && parsed.paymentMethods.length > 0
          ? (() => {
              const saved = parsed.paymentMethods.map((m) => {
                const preset = defaults.paymentMethods.find((d) => d.id === m.id);
                return {
                  tipe: m.tipe || preset?.tipe || 'Bank',
                  enabled: typeof m.enabled === 'boolean' ? m.enabled : true,
                  id: String(m.id || preset?.id || 'Transfer Bank BCA'),
                  nomorTujuan: String(m.nomorTujuan ?? preset?.nomorTujuan ?? ''),
                  atasNama: String(m.atasNama ?? preset?.atasNama ?? ''),
                  instruksi: String(m.instruksi ?? preset?.instruksi ?? ''),
                };
              });
              // Tambahkan preset baru (default nonaktif) yang belum ada di data lama
              for (const preset of defaults.paymentMethods) {
                if (!saved.some((s) => s.id.toLowerCase() === preset.id.toLowerCase())) {
                  saved.push({
                    id: preset.id,
                    tipe: preset.tipe || 'Bank',
                    nomorTujuan: preset.nomorTujuan,
                    atasNama: preset.atasNama,
                    instruksi: preset.instruksi,
                    enabled: false,
                  });
                }
              }
              return saved;
            })()
          : defaults.paymentMethods,
      catalogGroups:
        Array.isArray(parsed.catalogGroups) && parsed.catalogGroups.length > 0
          ? cloneCatalogGroups(parsed.catalogGroups)
          : defaults.catalogGroups,
      heroStats:
        Array.isArray(parsed.heroStats) && parsed.heroStats.length > 0
          ? parsed.heroStats
          : defaults.heroStats,
      yearOptions: validYears.length > 0 ? validYears : defaults.yearOptions,
      infoPages: mergedInfo,
      modulePrefixes: mergedPrefixes,
      excelAdminPassword:
        String(parsed.excelAdminPassword || '').trim() || DEFAULT_EXCEL_ADMIN_PASSWORD,
    };
  } catch {
    return defaults;
  }
}

export function getConfiguredExcelAdminPassword(): string {
  return loadSiteConfig().excelAdminPassword || DEFAULT_EXCEL_ADMIN_PASSWORD;
}

export function saveSiteConfig(config: SiteConfig): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Ukuran penyimpanan browser penuh. Gunakan gambar dengan resolusi lebih kecil.';
    return {
      ok: false,
      error: `Gagal menyimpan pengaturan: ${message}. Coba perkecil ukuran logo/gambar.`,
    };
  }
}

export function resetSiteConfig(): SiteConfig {
  const defaults = getDefaultSiteConfig();
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
  } catch {
    // Abaikan jika localStorage diblokir
  }
  return defaults;
}

export function useSiteConfig(): SiteConfig {
  const [config, setConfig] = useState<SiteConfig>(() => loadSiteConfig());

  useEffect(() => {
    const sync = () => setConfig(loadSiteConfig());
    window.addEventListener(UPDATE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(UPDATE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return config;
}

export function getSavedSidebarHidden(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_HIDDEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveSidebarHidden(hidden: boolean): void {
  try {
    window.localStorage.setItem(SIDEBAR_HIDDEN_KEY, hidden ? '1' : '0');
  } catch {
    // Abaikan error penyimpanan
  }
}

export function getAccentPalette(id: AccentThemeId): AccentPalette {
  return ACCENT_PALETTES[id] || ACCENT_PALETTES.emerald;
}

export async function compressImageFileToDataUrl(
  file: File,
  options?: { maxDimension?: number; quality?: number; preserveAlpha?: boolean }
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('File yang dipilih harus berupa gambar (PNG, JPG, WEBP, atau SVG).');
  }

  if (file.type === 'image/svg+xml') {
    if (file.size > 150 * 1024) {
      throw new Error('Ukuran SVG maksimal 150 KB.');
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Gagal membaca file SVG.'));
      reader.readAsDataURL(file);
    });
  }

  const maxDim = options?.maxDimension ?? 1200;
  const quality = options?.quality ?? 0.78;
  const preserveAlpha = options?.preserveAlpha ?? false;

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const ratio = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const targetW = Math.max(1, Math.round(img.width * ratio));
      const targetH = Math.max(1, Math.round(img.height * ratio));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const mime = preserveAlpha || file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
      const out = canvas.toDataURL(mime, quality);
      if (out.length > 1_600_000) {
        reject(
          new Error('Ukuran gambar terlalu besar setelah dikompresi. Gunakan file di bawah 1 MB.')
        );
        return;
      }
      resolve(out);
    };
    img.onerror = () => reject(new Error('Format gambar tidak didukung oleh browser.'));
    img.src = rawDataUrl;
  });
}
