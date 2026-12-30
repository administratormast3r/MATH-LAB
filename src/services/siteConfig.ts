import { useEffect, useState } from 'react';
import {
  DEFAULT_BUNDLE_TIERS,
  DEFAULT_EXTRA_SLOT_PRICE,
  DEFAULT_PROMO_CODES,
  PAYMENT_METHODS,
  PURCHASE_PACKAGES,
  type BundleTierConfig,
  type PaymentMethodInfo,
  type PromoCodeConfig,
  type PurchasePackage,
} from '../types/license';
import {
  cloneCatalogGroups,
  getDefaultModulePrefixMap,
  MODULE_CATALOG_GROUPS,
  type CatalogGroupNode,
} from '../data/productCatalog';
import {
  enqueueSyncTask,
  listPendingSyncTasks,
  removeSnapshot,
  removeSyncTask,
  setLocalSyncState,
  setSyncMeta,
  writeSnapshot,
} from './localIndexedDb';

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

export interface ContactExtraItem {
  label: string;
  value: string;
}

export interface ContactInfoConfig {
  phone: string;
  whatsapp: string;
  email: string;
  operatingHours: string;
  extraItems: ContactExtraItem[];
}

export interface InfoPagesConfig {
  tentang: InfoPageContent;
  profil: InfoPageContent;
  kontak: InfoPageContent;
  privasi: InfoPageContent;
  ketentuan: InfoPageContent;
}

export type WhatsappProviderMode = 'fonnte' | 'wablas' | 'custom_webhook' | 'manual_link';

export interface ExpiryReminderConfig {
  enabled: boolean;
  daysBefore: number;
  dailyHour: number;
  autoEmailEnabled: boolean;
  autoWhatsappEnabled: boolean;
  waProviderMode: WhatsappProviderMode;
  waWebhookUrl: string;
  waApiToken: string;
  waCustomAuthHeader: string;
  emailSubject: string;
  emailTemplate: string;
  waTemplate: string;
  portalUrl: string;
  lastAutoRunAt?: string;
  lastAutoSummary?: string;
}

export interface ChatSettingsConfig {
  autoGreetingEnabled: boolean;
  autoGreetingMessage: string;
  thankYouClosingMessage: string;
  adminDisplayName: string;
  enableEndChatButton: boolean;
}

export interface RedownloadPortalConfig {
  enabled: boolean;
  autoDownloadAfterVerify: boolean;
  allowExpiredDownload: boolean;
  showArchiveLinks: boolean;
  showRenewShortcut: boolean;
  rateLimitEnabled: boolean;
  maxFailedAttempts: number;
  lockoutMinutes: number;
  logRedownloads: boolean;
  portalTitle: string;
  portalSubtitle: string;
  buyerNotice: string;
  disabledMessage: string;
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
  extraSlotPrice: number;
  bundleTiers: BundleTierConfig[];
  promoCodes: PromoCodeConfig[];

  // Katalog modul & sub-sub yang dapat diatur admin
  catalogGroups: CatalogGroupNode[];

  // Halaman info footer (Tentang, Profil, Kontak, Privasi, Ketentuan)
  infoPages: InfoPagesConfig;
  contactInfo: ContactInfoConfig;

  // Pengaturan khusus Admin (TIDAK ditampilkan ke konsumen/publik)
  // Format pasti: AHA + [Digit Modul Utama] + [Digit Modul Induk] + [Digit Sub Modul] -> AHA111-XXXX-XXXX
  groupPrefixes: Record<string, string>;
  moduleSegmentPrefixes: Record<string, string>;
  modulePrefixes: Record<string, string>;
  subTopicPrefixes: Record<string, string>;
  defaultModuleFileBaseUrl: string;
  defaultHostingerBaseUrl: string;
  defaultExcelDeliveryMode: 'attach' | 'drive' | 'hostinger';
  defaultExcelDeliveryModes: ('attach' | 'drive' | 'hostinger')[];
  hostingerUploadEndpointUrl: string;
  hostingerUploadSecret: string;
  excelAdminPassword: string;

  // Pengaturan pengingat otomatis masa aktif lisensi (WhatsApp & Email)
  expiryReminder: ExpiryReminderConfig;

  // Pengaturan Chat Pengunjung <-> Admin
  chatSettings: ChatSettingsConfig;

  // Pengaturan Portal Pembeli: Unduh Ulang Modul (/unduh)
  redownloadPortal: RedownloadPortalConfig;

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

export const DEFAULT_CHAT_SETTINGS: ChatSettingsConfig = {
  autoGreetingEnabled: true,
  autoGreetingMessage:
    'Halo {nama}! Selamat datang di AHA MATH LAB. Saya Mas AHA (admin) siap membantu informasi modul Excel VBA, paket bundel, kode promo, atau aktivasi lisensi. Ada yang bisa dibantu?',
  thankYouClosingMessage:
    'Terima kasih telah menghubungi AHA MATH LAB! Percakapan ini kami akhiri sekarang. Jika membutuhkan bantuan lagi, silakan klik "Mulai Chat Baru".',
  adminDisplayName: 'Mas AHA (admin)',
  enableEndChatButton: true,
};

export const DEFAULT_REDOWNLOAD_PORTAL: RedownloadPortalConfig = {
  enabled: true,
  autoDownloadAfterVerify: true,
  allowExpiredDownload: true,
  showArchiveLinks: true,
  showRenewShortcut: true,
  rateLimitEnabled: true,
  maxFailedAttempts: 5,
  lockoutMinutes: 15,
  logRedownloads: true,
  portalTitle: 'Unduh Ulang File Modul Excel (.xlsm)',
  portalSubtitle:
    'Kehilangan email atau berganti perangkat? Verifikasi Kode Lisensi dan Email pembeli Anda — file Excel VBA resmi akan langsung diunduh otomatis setelah verifikasi berhasil.',
  buyerNotice: '',
  disabledMessage:
    'Portal Unduh Ulang Modul sedang dinonaktifkan sementara untuk pemeliharaan. Silakan hubungi admin resmi bila Anda membutuhkan file modul.',
};

export const DEFAULT_EXPIRY_REMINDER: ExpiryReminderConfig = {
  enabled: true,
  daysBefore: 14,
  dailyHour: 8,
  autoEmailEnabled: true,
  autoWhatsappEnabled: false,
  waProviderMode: 'fonnte',
  waWebhookUrl: 'https://api.fonnte.com/send',
  waApiToken: '',
  waCustomAuthHeader: 'Authorization',
  emailSubject: '[AHA MATH LAB] Pengingat Perpanjangan Lisensi {kode} (Exp {expired})',
  emailTemplate:
    'Halo {nama}, masa aktif lisensi modul interaktif Anda ({kode} - {modul}) {status_masa}. Silakan lakukan perpanjangan mandiri melalui menu Perpanjang Masa Aktif di portal {portal_url} agar akses Excel VBA tetap aktif tanpa gangguan.',
  waTemplate:
    'Halo {nama}, kami dari *AHA MATH LAB* menginformasikan bahwa lisensi Anda ({kode} · {modul}) {status_masa}. Anda dapat memperpanjang masa aktif secara mandiri lewat menu *Perpanjang Masa Aktif* di portal {portal_url}. Terima kasih.',
  portalUrl: 'https://aha-mathlab.com',
  lastAutoRunAt: '',
  lastAutoSummary: '',
};

export const DEFAULT_CONTACT_INFO: ContactInfoConfig = {
  phone: '+62 812-3456-7890',
  whatsapp: '6281234567890',
  email: 'admin@aha-mathlab.com',
  operatingHours: 'Senin s.d. Sabtu, 08.00 – 17.00 WIB',
  extraItems: [
    { label: 'Email Notifikasi Admin', value: 'poncow@aha-mathlab.com' },
  ],
};

export function cleanAhaDigitSegment(raw: string | undefined | null, fallback = '1'): string {
  const cleaned = String(raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3);
  return cleaned || fallback;
}

export function composeAhaLicensePrefix(
  groupSeg?: string | null,
  moduleSeg?: string | null,
  subSeg?: string | null
): string {
  const g = cleanAhaDigitSegment(groupSeg, '1');
  const m = cleanAhaDigitSegment(moduleSeg, '1');
  const s = cleanAhaDigitSegment(subSeg, '1');
  return `AHA${g}${m}${s}`;
}

export function getDefaultGroupPrefixMap(
  groups: CatalogGroupNode[] = MODULE_CATALOG_GROUPS
): Record<string, string> {
  const map: Record<string, string> = {};
  groups.forEach((g, idx) => {
    map[g.id] = cleanAhaDigitSegment(g.code, String(idx + 1));
  });
  return map;
}

export function getDefaultModuleSegmentMap(
  groups: CatalogGroupNode[] = MODULE_CATALOG_GROUPS
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const g of groups) {
    for (const c of g.categories) {
      c.modules.forEach((m, mi) => {
        const match = String(m.code || '').match(/^AHA\d\d([A-Z0-9])$/i);
        map[m.code] = match ? match[1].toUpperCase() : String(mi + 1);
      });
    }
  }
  return map;
}

export function buildSubTopicPrefixKey(modCode: string, subIndex: number): string {
  return `${String(modCode || '').trim().toUpperCase()}::${String(subIndex + 1).padStart(2, '0')}`;
}

export function getDefaultSubTopicPrefixMap(
  groups: CatalogGroupNode[] = MODULE_CATALOG_GROUPS
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const g of groups) {
    for (const c of g.categories) {
      for (const m of c.modules) {
        (m.contents || []).forEach((_, idx) => {
          map[buildSubTopicPrefixKey(m.code, idx)] = String(idx + 1);
        });
      }
    }
  }
  return map;
}

/**
 * Bangun peta modulePrefixes terpadu (AHA + ModulUtama + ModulInduk + SubModul Pertama, mis. AHA111)
 * agar seluruh modal lisensi, pesanan, dan Excel VBA otomatis mengikuti 3 segmen angka.
 */
export function buildSyncedModulePrefixes(
  groups: CatalogGroupNode[],
  groupPrefixes: Record<string, string>,
  moduleSegmentPrefixes: Record<string, string>,
  subTopicPrefixes: Record<string, string>
): Record<string, string> {
  const synced: Record<string, string> = {};
  groups.forEach((g, gi) => {
    const gSeg = cleanAhaDigitSegment(groupPrefixes[g.id] ?? g.code, String(gi + 1));
    g.categories.forEach((c) => {
      c.modules.forEach((m, mi) => {
        const fallbackModMatch = String(m.code || '').match(/^AHA\d\d([A-Z0-9])$/i);
        const defaultModSeg = fallbackModMatch ? fallbackModMatch[1].toUpperCase() : String(mi + 1);
        const mSeg = cleanAhaDigitSegment(moduleSegmentPrefixes[m.code] ?? defaultModSeg, defaultModSeg);
        const firstSubKey = buildSubTopicPrefixKey(m.code, 0);
        const sSeg = cleanAhaDigitSegment(subTopicPrefixes[firstSubKey] ?? '1', '1');
        synced[m.code] = composeAhaLicensePrefix(gSeg, mSeg, sSeg);
      });
    });
  });
  return synced;
}

const STORAGE_KEY = 'aha_math_lab_site_config_v2';
const SIDEBAR_HIDDEN_KEY = 'aha_math_lab_sidebar_hidden';
const UPDATE_EVENT = 'aha_site_config_updated';

export const DEFAULT_DELIVERY_NOTICE =
  'Setelah pembayaran dikonfirmasi admin, kode lisensi (untuk maks. 2 perangkat) beserta file modul yang dipesan akan dikirimkan ke email Anda.';

export const DEFAULT_ORDER_STEPS: OrderStepItem[] = [
  {
    title: '01. Pilih Modul & Durasi Tahun',
    description:
      'Pilih modul yang tersedia dari katalog (GEO LAB → Function Lab → Pencerminan / Refleksi Fungsi atau Rotasi Fungsi) beserta masa aktif lisensi per tahun.',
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
      'Versi Aplikasi Saat Ini: v1.8.0 (terintegrasi dengan Google Apps Script Code.gs v1.8.0 dan database Google Sheets 10 tab).',
      'Tim Pengembang:\n• Dominicus Ponco Wibowo, S.Pd\n• Antonius Seno Pratomo, S.Kom',
    ].join('\n\n'),
  },
  profil: {
    title: 'Profil AHA MATH LAB',
    subtitle: 'Where Math Comes Alive',
    body: [
      'AHA MATH LAB adalah Media Pembelajaran Matematika Interaktif berbasis Excel VBA yang dirancang untuk guru, siswa, laboratorium sekolah, dan tim MGMP.',
      'Kami tidak hanya menghadirkan alat hitung matematika, tetapi pengalaman belajar yang hidup: pengguna memasukkan data, mencoba berbagai kemungkinan, mengamati setiap perubahan secara langsung, dan menemukan sendiri konsep matematikanya.',
      'Katalog utama kami mencakup 4 laboratorium: GEO LAB, MATRIX LAB, STAT LAB, dan QUIZ LAB. Saat ini modul Function Lab (Pencerminan / Refleksi Fungsi dan Rotasi Fungsi) telah tersedia untuk digunakan, sementara modul lainnya sedang dalam proses pengembangan.',
      'Tim Pengembang:\n• Dominicus Ponco Wibowo, S.Pd\n• Antonius Seno Pratomo, S.Kom',
    ].join('\n\n'),
  },
  kontak: {
    title: 'Kontak & Dukungan Resmi',
    subtitle: 'Layanan Pelanggan & Bantuan Aktivasi AHA MATH LAB',
    body: [
      'Untuk pertanyaan seputar pemesanan lisensi modul, konfirmasi pembayaran, pengiriman file modul .xlsm, maupun bantuan aktivasi perangkat, silakan hubungi saluran resmi kami:',
      '• Telepon / WhatsApp Resmi: +62 812-3456-7890 (Chat WA: https://wa.me/6281234567890)\n• Email Resmi Admin: admin@aha-mathlab.com\n• Jam Operasional Layanan: Senin s.d. Sabtu, Pukul 08.00 - 17.00 WIB',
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
    extraSlotPrice: DEFAULT_EXTRA_SLOT_PRICE,
    bundleTiers: DEFAULT_BUNDLE_TIERS.map((b) => ({ ...b })),
    promoCodes: DEFAULT_PROMO_CODES.map((p) => ({ ...p })),
    catalogGroups: cloneCatalogGroups(MODULE_CATALOG_GROUPS),
    infoPages: {
      tentang: { ...DEFAULT_INFO_PAGES.tentang },
      profil: { ...DEFAULT_INFO_PAGES.profil },
      kontak: { ...DEFAULT_INFO_PAGES.kontak },
      privasi: { ...DEFAULT_INFO_PAGES.privasi },
      ketentuan: { ...DEFAULT_INFO_PAGES.ketentuan },
    },
    contactInfo: {
      ...DEFAULT_CONTACT_INFO,
      extraItems: DEFAULT_CONTACT_INFO.extraItems.map((item) => ({ ...item })),
    },
    groupPrefixes: getDefaultGroupPrefixMap(),
    moduleSegmentPrefixes: getDefaultModuleSegmentMap(),
    modulePrefixes: getDefaultModulePrefixMap(),
    subTopicPrefixes: getDefaultSubTopicPrefixMap(),
    defaultModuleFileBaseUrl: '',
    defaultHostingerBaseUrl: '',
    defaultExcelDeliveryMode: 'attach',
    defaultExcelDeliveryModes: ['attach'],
    hostingerUploadEndpointUrl: '',
    hostingerUploadSecret: '',
    excelAdminPassword: DEFAULT_EXCEL_ADMIN_PASSWORD,
    expiryReminder: { ...DEFAULT_EXPIRY_REMINDER },
    chatSettings: { ...DEFAULT_CHAT_SETTINGS },
    redownloadPortal: { ...DEFAULT_REDOWNLOAD_PORTAL },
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

    const activeGroups =
      Array.isArray(parsed.catalogGroups) && parsed.catalogGroups.length > 0
        ? cloneCatalogGroups(parsed.catalogGroups)
        : defaults.catalogGroups;

    const defaultGroupSegs = getDefaultGroupPrefixMap(activeGroups);
    const mergedGroupPrefixes: Record<string, string> = { ...defaultGroupSegs };
    if (parsed.groupPrefixes && typeof parsed.groupPrefixes === 'object') {
      for (const g of activeGroups) {
        const rawG = String(parsed.groupPrefixes[g.id] ?? '').trim().toUpperCase();
        const legacyAbbr = g.shortTitle.toUpperCase().replace(/[^A-Z0-9]+/g, '').slice(0, 6);
        // Normalisasi nilai lama berbasis huruf (mis. "GEOLAB") menjadi segmen angka default ("1")
        if (rawG && rawG !== legacyAbbr && rawG.length <= 3) {
          mergedGroupPrefixes[g.id] = cleanAhaDigitSegment(rawG, defaultGroupSegs[g.id] || '1');
        }
      }
    }

    const defaultModSegs = getDefaultModuleSegmentMap(activeGroups);
    const mergedModuleSegmentPrefixes: Record<string, string> = { ...defaultModSegs };
    if (parsed.moduleSegmentPrefixes && typeof parsed.moduleSegmentPrefixes === 'object') {
      for (const [k, v] of Object.entries(parsed.moduleSegmentPrefixes)) {
        const cleaned = cleanAhaDigitSegment(v, defaultModSegs[k] || '1');
        if (cleaned) mergedModuleSegmentPrefixes[k] = cleaned;
      }
    } else if (parsed.modulePrefixes && typeof parsed.modulePrefixes === 'object') {
      // Migrasi segmen digit modul jika sebelumnya tersimpan di modulePrefixes sebagai AHAxyz
      for (const [k, v] of Object.entries(parsed.modulePrefixes)) {
        const rawVal = String(v || '').trim().toUpperCase();
        if (/^[A-Z0-9]{1,3}$/.test(rawVal) && rawVal !== k) {
          mergedModuleSegmentPrefixes[k] = rawVal;
        }
      }
    }

    const defaultSubSegs = getDefaultSubTopicPrefixMap(activeGroups);
    const mergedSubTopicPrefixes: Record<string, string> = { ...defaultSubSegs };
    if (parsed.subTopicPrefixes && typeof parsed.subTopicPrefixes === 'object') {
      for (const [k, v] of Object.entries(parsed.subTopicPrefixes)) {
        const rawSub = String(v ?? '').trim().toUpperCase();
        // Normalisasi "01" lama -> "1"
        const stripped = /^0\d$/.test(rawSub) ? String(Number(rawSub)) : rawSub;
        if (stripped) {
          mergedSubTopicPrefixes[k] = cleanAhaDigitSegment(stripped, defaultSubSegs[k] || '1');
        }
      }
    }

    const mergedPrefixes: Record<string, string> = {
      ...defaults.modulePrefixes,
      ...buildSyncedModulePrefixes(
        activeGroups,
        mergedGroupPrefixes,
        mergedModuleSegmentPrefixes,
        mergedSubTopicPrefixes
      ),
    };

    const mergedContactInfo: ContactInfoConfig = {
      phone:
        typeof parsed.contactInfo?.phone === 'string'
          ? parsed.contactInfo.phone
          : defaults.contactInfo.phone,
      whatsapp:
        typeof parsed.contactInfo?.whatsapp === 'string'
          ? parsed.contactInfo.whatsapp
          : defaults.contactInfo.whatsapp,
      email:
        typeof parsed.contactInfo?.email === 'string'
          ? parsed.contactInfo.email
          : defaults.contactInfo.email,
      operatingHours:
        typeof parsed.contactInfo?.operatingHours === 'string'
          ? parsed.contactInfo.operatingHours
          : defaults.contactInfo.operatingHours,
      extraItems: Array.isArray(parsed.contactInfo?.extraItems)
        ? parsed.contactInfo.extraItems.map((it) => ({
            label: String(it?.label || ''),
            value: String(it?.value || ''),
          }))
        : defaults.contactInfo.extraItems.map((it) => ({ ...it })),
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
      catalogGroups: activeGroups,
      extraSlotPrice:
        typeof parsed.extraSlotPrice === 'number' && parsed.extraSlotPrice >= 0
          ? parsed.extraSlotPrice
          : defaults.extraSlotPrice,
      bundleTiers:
        Array.isArray(parsed.bundleTiers) && parsed.bundleTiers.length > 0
          ? parsed.bundleTiers.map((b, idx) => ({
              id: String(b?.id || `bundle_${idx + 1}`),
              label: String(b?.label || 'Paket Bundel'),
              minModules: Math.max(2, Number(b?.minModules) || 2),
              discountPercent: Math.max(0, Math.min(80, Number(b?.discountPercent) || 0)),
              enabled: typeof b?.enabled === 'boolean' ? b.enabled : true,
            }))
          : defaults.bundleTiers,
      promoCodes:
        Array.isArray(parsed.promoCodes) && parsed.promoCodes.length > 0
          ? parsed.promoCodes.map((p) => ({
              code: String(p?.code || '').trim().toUpperCase(),
              label: String(p?.label || 'Kode Promo'),
              discountType: p?.discountType === 'fixed' ? 'fixed' : 'percent',
              discountValue: Math.max(0, Number(p?.discountValue) || 0),
              minModules: Math.max(1, Number(p?.minModules) || 1),
              enabled: typeof p?.enabled === 'boolean' ? p.enabled : true,
              expiresAt: p?.expiresAt ? String(p.expiresAt) : undefined,
            }))
          : defaults.promoCodes,
      heroStats:
        Array.isArray(parsed.heroStats) && parsed.heroStats.length > 0
          ? parsed.heroStats
          : defaults.heroStats,
      yearOptions: validYears.length > 0 ? validYears : defaults.yearOptions,
      infoPages: mergedInfo,
      contactInfo: mergedContactInfo,
      groupPrefixes: mergedGroupPrefixes,
      moduleSegmentPrefixes: mergedModuleSegmentPrefixes,
      modulePrefixes: mergedPrefixes,
      subTopicPrefixes: mergedSubTopicPrefixes,
      defaultModuleFileBaseUrl: String(parsed.defaultModuleFileBaseUrl || '').trim(),
      defaultHostingerBaseUrl: String(parsed.defaultHostingerBaseUrl || '').trim(),
      defaultExcelDeliveryMode:
        parsed.defaultExcelDeliveryMode === 'drive' || parsed.defaultExcelDeliveryMode === 'hostinger'
          ? parsed.defaultExcelDeliveryMode
          : 'attach',
      defaultExcelDeliveryModes: (() => {
        const rawModes = Array.isArray(parsed.defaultExcelDeliveryModes)
          ? parsed.defaultExcelDeliveryModes.filter(
              (m): m is 'attach' | 'drive' | 'hostinger' =>
                m === 'attach' || m === 'drive' || m === 'hostinger'
            )
          : [];
        if (rawModes.length > 0) return Array.from(new Set(rawModes));
        const fallback =
          parsed.defaultExcelDeliveryMode === 'drive' || parsed.defaultExcelDeliveryMode === 'hostinger'
            ? parsed.defaultExcelDeliveryMode
            : 'attach';
        return [fallback];
      })(),
      hostingerUploadEndpointUrl: String(parsed.hostingerUploadEndpointUrl || '').trim(),
      hostingerUploadSecret: String(parsed.hostingerUploadSecret || '').trim(),
      excelAdminPassword:
        String(parsed.excelAdminPassword || '').trim() || DEFAULT_EXCEL_ADMIN_PASSWORD,
      expiryReminder: {
        ...DEFAULT_EXPIRY_REMINDER,
        ...(parsed.expiryReminder || {}),
        daysBefore: Math.max(
          1,
          Math.min(90, Math.round(Number(parsed.expiryReminder?.daysBefore ?? DEFAULT_EXPIRY_REMINDER.daysBefore) || 14))
        ),
        dailyHour: Math.max(
          0,
          Math.min(23, Math.round(Number(parsed.expiryReminder?.dailyHour ?? DEFAULT_EXPIRY_REMINDER.dailyHour) || 8))
        ),
        enabled:
          typeof parsed.expiryReminder?.enabled === 'boolean'
            ? parsed.expiryReminder.enabled
            : DEFAULT_EXPIRY_REMINDER.enabled,
        autoEmailEnabled:
          typeof parsed.expiryReminder?.autoEmailEnabled === 'boolean'
            ? parsed.expiryReminder.autoEmailEnabled
            : DEFAULT_EXPIRY_REMINDER.autoEmailEnabled,
        autoWhatsappEnabled:
          typeof parsed.expiryReminder?.autoWhatsappEnabled === 'boolean'
            ? parsed.expiryReminder.autoWhatsappEnabled
            : DEFAULT_EXPIRY_REMINDER.autoWhatsappEnabled,
        waProviderMode:
          parsed.expiryReminder?.waProviderMode === 'wablas' ||
          parsed.expiryReminder?.waProviderMode === 'custom_webhook' ||
          parsed.expiryReminder?.waProviderMode === 'manual_link'
            ? parsed.expiryReminder.waProviderMode
            : 'fonnte',
      },
      chatSettings: {
        autoGreetingEnabled:
          typeof parsed.chatSettings?.autoGreetingEnabled === 'boolean'
            ? parsed.chatSettings.autoGreetingEnabled
            : DEFAULT_CHAT_SETTINGS.autoGreetingEnabled,
        autoGreetingMessage:
          typeof parsed.chatSettings?.autoGreetingMessage === 'string' &&
          parsed.chatSettings.autoGreetingMessage.trim()
            ? parsed.chatSettings.autoGreetingMessage
            : DEFAULT_CHAT_SETTINGS.autoGreetingMessage,
        thankYouClosingMessage:
          typeof parsed.chatSettings?.thankYouClosingMessage === 'string' &&
          parsed.chatSettings.thankYouClosingMessage.trim()
            ? parsed.chatSettings.thankYouClosingMessage
            : DEFAULT_CHAT_SETTINGS.thankYouClosingMessage,
        adminDisplayName:
          typeof parsed.chatSettings?.adminDisplayName === 'string' &&
          parsed.chatSettings.adminDisplayName.trim() &&
          !/^admin aha-mathlab$/i.test(parsed.chatSettings.adminDisplayName.trim())
            ? parsed.chatSettings.adminDisplayName.trim()
            : DEFAULT_CHAT_SETTINGS.adminDisplayName,
        enableEndChatButton:
          typeof parsed.chatSettings?.enableEndChatButton === 'boolean'
            ? parsed.chatSettings.enableEndChatButton
            : DEFAULT_CHAT_SETTINGS.enableEndChatButton,
      },
      redownloadPortal: {
        enabled:
          typeof parsed.redownloadPortal?.enabled === 'boolean'
            ? parsed.redownloadPortal.enabled
            : DEFAULT_REDOWNLOAD_PORTAL.enabled,
        autoDownloadAfterVerify:
          typeof parsed.redownloadPortal?.autoDownloadAfterVerify === 'boolean'
            ? parsed.redownloadPortal.autoDownloadAfterVerify
            : DEFAULT_REDOWNLOAD_PORTAL.autoDownloadAfterVerify,
        allowExpiredDownload:
          typeof parsed.redownloadPortal?.allowExpiredDownload === 'boolean'
            ? parsed.redownloadPortal.allowExpiredDownload
            : DEFAULT_REDOWNLOAD_PORTAL.allowExpiredDownload,
        showArchiveLinks:
          typeof parsed.redownloadPortal?.showArchiveLinks === 'boolean'
            ? parsed.redownloadPortal.showArchiveLinks
            : DEFAULT_REDOWNLOAD_PORTAL.showArchiveLinks,
        showRenewShortcut:
          typeof parsed.redownloadPortal?.showRenewShortcut === 'boolean'
            ? parsed.redownloadPortal.showRenewShortcut
            : DEFAULT_REDOWNLOAD_PORTAL.showRenewShortcut,
        rateLimitEnabled:
          typeof parsed.redownloadPortal?.rateLimitEnabled === 'boolean'
            ? parsed.redownloadPortal.rateLimitEnabled
            : DEFAULT_REDOWNLOAD_PORTAL.rateLimitEnabled,
        maxFailedAttempts: Math.max(
          2,
          Math.min(
            20,
            Math.round(
              Number(
                parsed.redownloadPortal?.maxFailedAttempts ??
                  DEFAULT_REDOWNLOAD_PORTAL.maxFailedAttempts
              ) || DEFAULT_REDOWNLOAD_PORTAL.maxFailedAttempts
            )
          )
        ),
        lockoutMinutes: Math.max(
          1,
          Math.min(
            120,
            Math.round(
              Number(
                parsed.redownloadPortal?.lockoutMinutes ??
                  DEFAULT_REDOWNLOAD_PORTAL.lockoutMinutes
              ) || DEFAULT_REDOWNLOAD_PORTAL.lockoutMinutes
            )
          )
        ),
        logRedownloads:
          typeof parsed.redownloadPortal?.logRedownloads === 'boolean'
            ? parsed.redownloadPortal.logRedownloads
            : DEFAULT_REDOWNLOAD_PORTAL.logRedownloads,
        portalTitle:
          typeof parsed.redownloadPortal?.portalTitle === 'string' &&
          parsed.redownloadPortal.portalTitle.trim()
            ? parsed.redownloadPortal.portalTitle.trim()
            : DEFAULT_REDOWNLOAD_PORTAL.portalTitle,
        portalSubtitle:
          typeof parsed.redownloadPortal?.portalSubtitle === 'string' &&
          parsed.redownloadPortal.portalSubtitle.trim()
            ? parsed.redownloadPortal.portalSubtitle.trim()
            : DEFAULT_REDOWNLOAD_PORTAL.portalSubtitle,
        buyerNotice:
          typeof parsed.redownloadPortal?.buyerNotice === 'string'
            ? parsed.redownloadPortal.buyerNotice.trim()
            : DEFAULT_REDOWNLOAD_PORTAL.buyerNotice,
        disabledMessage:
          typeof parsed.redownloadPortal?.disabledMessage === 'string' &&
          parsed.redownloadPortal.disabledMessage.trim()
            ? parsed.redownloadPortal.disabledMessage.trim()
            : DEFAULT_REDOWNLOAD_PORTAL.disabledMessage,
      },
    };
  } catch {
    return defaults;
  }
}

export function getConfiguredExcelAdminPassword(): string {
  return loadSiteConfig().excelAdminPassword || DEFAULT_EXCEL_ADMIN_PASSWORD;
}

const DEFAULT_GAS_WEBAPP_FALLBACK =
  'https://script.google.com/macros/s/AKfycbw38a7cO133fQDKfRxf6fMr0kM1bhAPk0f5GNss66sP2iPRvlsOllH5mv-ECCKdQ14xNA/exec';

function getActiveGasEndpoint(): string {
  if (typeof window === 'undefined') return DEFAULT_GAS_WEBAPP_FALLBACK;
  try {
    return window.localStorage.getItem('aha_gas_webapp_url')?.trim() || DEFAULT_GAS_WEBAPP_FALLBACK;
  } catch {
    return DEFAULT_GAS_WEBAPP_FALLBACK;
  }
}

const DEFAULT_SPREADSHEET_FALLBACK = 'https://s.id/db-mathlab';

function getActiveSpreadsheetUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_SPREADSHEET_FALLBACK;
  try {
    return window.localStorage.getItem('aha_spreadsheet_url')?.trim() || DEFAULT_SPREADSHEET_FALLBACK;
  } catch {
    return DEFAULT_SPREADSHEET_FALLBACK;
  }
}

async function resolveSpreadsheetUrlForPost(rawUrl: string): Promise<string> {
  const clean = (rawUrl || '').trim();
  if (!clean) return '';
  if (!clean.includes('docs.google.com/spreadsheets') && !clean.includes('/d/')) {
    try {
      const r = await fetch(`/api/resolve-url?url=${encodeURIComponent(clean)}`, { cache: 'no-store' });
      if (r.ok) {
        const j = (await r.json()) as { resolvedUrl?: string };
        if (j?.resolvedUrl) return j.resolvedUrl;
      }
    } catch {
      // Gunakan URL asli bila resolve gagal
    }
  }
  return clean;
}

function formatSettingsSyncNow(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

export async function syncSiteConfigToSpreadsheet(
  config: SiteConfig,
  actorUsername?: string,
  options?: { gasUrl?: string; spreadsheetUrl?: string }
): Promise<{ synced: boolean; message: string }> {
  const gasUrl = (options?.gasUrl || getActiveGasEndpoint()).trim();
  if (!gasUrl || !gasUrl.startsWith('http')) {
    const msg = 'URL Web App Google Apps Script belum dikonfigurasi.';
    setLocalSyncState({ settingsPhase: 'error', settingsLastError: msg });
    return { synced: false, message: msg };
  }
  const actor = actorUsername?.trim() || (() => {
    try {
      const raw = window.localStorage.getItem('aha_admin_session');
      return raw ? String((JSON.parse(raw) as { username?: string }).username || '') : '';
    } catch {
      return '';
    }
  })();
  if (!actor) {
    const msg = 'Sesi admin tidak ditemukan (disimpan di cache lokal).';
    setLocalSyncState({ settingsPhase: 'pending', settingsLastError: msg });
    return { synced: false, message: msg };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    enqueueSyncTask('save_site_config', 'save_site_config');
    const msg = 'Sedang offline — pengaturan tersimpan di IndexedDB dan akan dikirim saat online.';
    setLocalSyncState({ settingsPhase: 'offline', settingsLastError: msg });
    return { synced: false, message: msg };
  }

  setLocalSyncState({ settingsPhase: 'syncing', settingsLastError: '' });
  try {
    const resolvedSheetUrl = await resolveSpreadsheetUrlForPost(
      (options?.spreadsheetUrl || getActiveSpreadsheetUrl()).trim()
    );
    const resp = await fetch(gasUrl, {
      method: 'POST',
      mode: 'cors',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'save_site_config',
        actor_username: actor,
        spreadsheet_url: resolvedSheetUrl,
        site_config: JSON.stringify(config),
      }),
    });
    const json = (await resp.json()) as { success?: boolean; message?: string };
    if (json?.success) {
      removeSyncTask('save_site_config');
      const ts = formatSettingsSyncNow();
      setSyncMeta('settingsLastSyncedAt', ts);
      setLocalSyncState({
        settingsPhase: 'synced',
        settingsLastSyncedAt: ts,
        settingsLastError: '',
      });
      return {
        synced: true,
        message: json.message || 'Seluruh pengaturan berhasil disinkronkan ke Google Spreadsheet.',
      };
    }
    const errMsg = json?.message || 'Google Spreadsheet menolak penyimpanan pengaturan.';
    enqueueSyncTask('save_site_config', 'save_site_config');
    setLocalSyncState({ settingsPhase: 'error', settingsLastError: errMsg });
    return {
      synced: false,
      message: errMsg,
    };
  } catch {
    enqueueSyncTask('save_site_config', 'save_site_config');
    const errMsg = 'Tidak dapat terhubung ke Google Spreadsheet saat ini (tersimpan sementara di IndexedDB).';
    setLocalSyncState({
      settingsPhase: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error',
      settingsLastError: errMsg,
    });
    return {
      synced: false,
      message: errMsg,
    };
  }
}

export async function syncAllSettingsToSpreadsheet(options: {
  gasUrl?: string;
  spreadsheetUrl?: string;
  defaultValidityDays?: string;
  rolePermissions?: unknown;
  actorUsername?: string;
  siteConfig?: SiteConfig;
}): Promise<{ synced: boolean; savedParts: string[]; errors: string[]; message: string }> {
  const gasUrl = (options.gasUrl || getActiveGasEndpoint()).trim();
  const rawSheetUrl = (options.spreadsheetUrl || getActiveSpreadsheetUrl()).trim();
  const actor = options.actorUsername?.trim() || (() => {
    try {
      const raw = window.localStorage.getItem('aha_admin_session');
      return raw ? String((JSON.parse(raw) as { username?: string }).username || '') : '';
    } catch {
      return '';
    }
  })();

  if (!gasUrl || !gasUrl.startsWith('http')) {
    const msg = 'URL Web App Google Apps Script belum dikonfigurasi.';
    setLocalSyncState({ settingsPhase: 'error', settingsLastError: msg });
    return {
      synced: false,
      savedParts: [],
      errors: [msg],
      message: msg,
    };
  }
  if (!actor) {
    const msg = 'Sesi admin tidak ditemukan.';
    setLocalSyncState({ settingsPhase: 'pending', settingsLastError: msg });
    return {
      synced: false,
      savedParts: [],
      errors: ['Sesi admin tidak ditemukan. Silakan login ulang.'],
      message: msg,
    };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    enqueueSyncTask('save_site_config', 'save_site_config');
    const msg = 'Sedang offline — seluruh pengaturan tersimpan di IndexedDB dan akan dikirim saat online.';
    setLocalSyncState({ settingsPhase: 'offline', settingsLastError: msg });
    return {
      synced: false,
      savedParts: [],
      errors: [msg],
      message: msg,
    };
  }

  setLocalSyncState({ settingsPhase: 'syncing', settingsLastError: '' });
  const resolvedSheetUrl = await resolveSpreadsheetUrlForPost(rawSheetUrl);
  const savedParts: string[] = [];
  const errors: string[] = [];

  // 1) Simpan pengaturan database, masa berlaku default, & hak akses role
  try {
    const resp = await fetch(gasUrl, {
      method: 'POST',
      mode: 'cors',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'save_settings',
        actor_username: actor,
        spreadsheet_url: resolvedSheetUrl,
        default_validity_days: options.defaultValidityDays ?? '',
        ...(options.rolePermissions
          ? {
              role_permissions:
                typeof options.rolePermissions === 'string'
                  ? options.rolePermissions
                  : JSON.stringify(options.rolePermissions),
            }
          : {}),
      }),
    });
    const json = (await resp.json()) as { success?: boolean; message?: string };
    if (json?.success) {
      savedParts.push('koneksi database, masa berlaku & hak akses role');
    } else {
      errors.push(json?.message || 'Gagal menyimpan pengaturan database/role.');
    }
  } catch {
    errors.push('Gagal menghubungi Apps Script saat menyimpan pengaturan database.');
  }

  // 2) Simpan seluruh SiteConfig (tampilan, katalog, harga, promo, pembayaran, prefix, pengiriman Drive/Hostinger, password Excel, reminder, chat, tema)
  const cfgToSave = options.siteConfig || loadSiteConfig();
  saveSiteConfig(cfgToSave);
  const siteRes = await syncSiteConfigToSpreadsheet(cfgToSave, actor, {
    gasUrl,
    spreadsheetUrl: resolvedSheetUrl,
  });
  if (siteRes.synced) {
    savedParts.push('tampilan, katalog, harga, pembayaran, prefix, pengiriman Drive/Hostinger, pengingat & chat');
  } else {
    errors.push(siteRes.message);
  }

  const synced = errors.length === 0 && savedParts.length > 0;
  if (synced) {
    removeSyncTask('save_site_config');
    const ts = formatSettingsSyncNow();
    setSyncMeta('settingsLastSyncedAt', ts);
    setLocalSyncState({
      settingsPhase: 'synced',
      settingsLastSyncedAt: ts,
      settingsLastError: '',
    });
  } else {
    setLocalSyncState({
      settingsPhase: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error',
      settingsLastError: errors.join(' | '),
    });
  }
  return {
    synced,
    savedParts,
    errors,
    message: synced
      ? `Semua pengaturan berhasil disimpan ke Google Spreadsheet (${savedParts.join('; ')}).`
      : savedParts.length > 0
      ? `Sebagian tersimpan (${savedParts.join('; ')}), namun ada kendala: ${errors.join(' | ')}`
      : `Gagal menyimpan semua pengaturan ke Google Spreadsheet: ${errors.join(' | ')}`,
  };
}

export async function fetchSiteConfigFromSpreadsheet(
  actorUsername?: string
): Promise<{ loaded: boolean; config?: SiteConfig }> {
  const gasUrl = getActiveGasEndpoint();
  if (!gasUrl || !gasUrl.startsWith('http')) return { loaded: false };
  try {
    const resolvedSheetUrl = await resolveSpreadsheetUrlForPost(getActiveSpreadsheetUrl());
    const resp = await fetch(gasUrl, {
      method: 'POST',
      mode: 'cors',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'get_site_config',
        actor_username: actorUsername || '',
        spreadsheet_url: resolvedSheetUrl,
      }),
    });
    const json = (await resp.json()) as {
      success?: boolean;
      site_config?: Partial<SiteConfig> | null;
    };
    if (!json?.success || !json.site_config || typeof json.site_config !== 'object') {
      return { loaded: false };
    }
    const existing = loadSiteConfig();
    const remoteReminder = json.site_config.expiryReminder;
    const mergedRaw = {
      ...existing,
      ...json.site_config,
      // Pertahankan password admin Excel & token rahasia Hostinger lokal bila endpoint publik menyembunyikannya
      excelAdminPassword:
        typeof json.site_config.excelAdminPassword === 'string' &&
        json.site_config.excelAdminPassword.trim()
          ? json.site_config.excelAdminPassword
          : existing.excelAdminPassword,
      hostingerUploadSecret:
        typeof json.site_config.hostingerUploadSecret === 'string' &&
        json.site_config.hostingerUploadSecret.trim()
          ? json.site_config.hostingerUploadSecret
          : existing.hostingerUploadSecret,
      expiryReminder: remoteReminder
        ? {
            ...existing.expiryReminder,
            ...remoteReminder,
            waApiToken:
              typeof remoteReminder.waApiToken === 'string' && remoteReminder.waApiToken.trim()
                ? remoteReminder.waApiToken
                : existing.expiryReminder.waApiToken,
          }
        : existing.expiryReminder,
    };
    writeSnapshot('site_config', mergedRaw);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(mergedRaw));
    } catch {
      // Abaikan jika kuota localStorage penuh — tersimpan di IndexedDB
    }
    const normalized = loadSiteConfig();
    writeSnapshot('site_config', normalized);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Abaikan
    }
    const hasPendingLocal = listPendingSyncTasks().some((t) => t.kind === 'save_site_config');
    if (!hasPendingLocal) {
      const ts = formatSettingsSyncNow();
      setSyncMeta('settingsLastSyncedAt', ts);
      setLocalSyncState({
        settingsPhase: 'synced',
        settingsLastSyncedAt: ts,
        settingsLastError: '',
      });
    }
    window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
    return { loaded: true, config: normalized };
  } catch {
    return { loaded: false };
  }
}

export function saveSiteConfig(config: SiteConfig): { ok: boolean; error?: string } {
  try {
    const normalizedConfig: SiteConfig = {
      ...config,
      modulePrefixes: {
        ...config.modulePrefixes,
        ...buildSyncedModulePrefixes(
          config.catalogGroups,
          config.groupPrefixes || {},
          config.moduleSegmentPrefixes || {},
          config.subTopicPrefixes || {}
        ),
      },
    };
    writeSnapshot('site_config', normalizedConfig);
    enqueueSyncTask('save_site_config', 'save_site_config');
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizedConfig));
    } catch {
      // Data tetap tersimpan aman di IndexedDB walau kuota localStorage penuh
    }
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
  removeSnapshot('site_config');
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
