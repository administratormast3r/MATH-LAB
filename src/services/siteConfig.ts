import { useEffect, useState } from 'react';
import {
  PAYMENT_METHODS,
  PURCHASE_PACKAGES,
  type PaymentMethodInfo,
  type PurchasePackage,
} from '../types/license';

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

export interface OrderStepItem {
  title: string;
  description: string;
}

export interface SiteConfig {
  brandName: string;
  brandSubtitle: string;
  logoDataUrl: string;
  backgroundImageUrl: string;
  showcaseImageUrl: string;
  catalogBannerUrl: string;
  heroEyebrow: string;
  heroTitle: string;
  heroDescription: string;
  heroCtaLabel: string;
  accentTheme: AccentThemeId;
  dashboardShowChart: boolean;
  dashboardShowPackageStats: boolean;
  dashboardShowQuickActions: boolean;
  dashboardShowRecentOrders: boolean;
  dashboardShowActivationTrend: boolean;
  dashboardShowHeaderSearch: boolean;
  packages: PurchasePackage[];
  orderSteps: OrderStepItem[];
  paymentMethods: PaymentMethodInfo[];
}

const STORAGE_KEY = 'aha_math_lab_site_config_v1';
const SIDEBAR_HIDDEN_KEY = 'aha_math_lab_sidebar_hidden';
const UPDATE_EVENT = 'aha_site_config_updated';

export const DEFAULT_ORDER_STEPS: OrderStepItem[] = [
  {
    title: '01. Pilih Paket & Modul',
    description:
      'Tentukan pembelian satuan, bundling 3/5 modul, atau full suite 9 modul beserta durasi 1–3 tahun.',
  },
  {
    title: '02. Isi Data Pembeli',
    description:
      'Lengkapi nama, email, nomor WhatsApp, dan instansi/sekolah agar bukti lisensi tercatat rapi.',
  },
  {
    title: '03. Lakukan Pembayaran',
    description:
      'Transfer sesuai nominal tagihan melalui bank, QRIS Nasional, atau e-wallet resmi lalu kirim konfirmasi.',
  },
  {
    title: '04. Terima Kode Lisensi',
    description:
      'Setelah pembayaran dikonfirmasi, kode lisensi langsung aktif untuk digunakan di maksimal 2 perangkat.',
  },
];

export function getDefaultSiteConfig(): SiteConfig {
  return {
    brandName: 'AHA MATH LAB',
    brandSubtitle: 'Seller Dashboard',
    logoDataUrl: '',
    backgroundImageUrl: '',
    showcaseImageUrl: '',
    catalogBannerUrl: '',
    heroEyebrow: 'Koleksi Modul Excel VBA · 9 Suite Matematika · 45 Sheet Interaktif',
    heroTitle: 'Media Praktikum Matematika Excel VBA Siap Pakai',
    heroDescription:
      'AHA MATH LAB menyediakan 9 modul Excel VBA berumus otomatis untuk guru, siswa, laboratorium sekolah, dan tim MGMP. Ubah sel input, hasil dan langkah perhitungan langsung muncul rapi tanpa perlu install software tambahan.',
    heroCtaLabel: 'Beli Lisensi Sekarang',
    accentTheme: 'emerald',
    dashboardShowChart: true,
    dashboardShowPackageStats: true,
    dashboardShowQuickActions: true,
    dashboardShowRecentOrders: true,
    dashboardShowActivationTrend: true,
    dashboardShowHeaderSearch: true,
    packages: PURCHASE_PACKAGES.map((pkg) => ({ ...pkg })),
    orderSteps: DEFAULT_ORDER_STEPS.map((s) => ({ ...s })),
    paymentMethods: PAYMENT_METHODS.map((m) => ({ ...m })),
  };
}

export function loadSiteConfig(): SiteConfig {
  const defaults = getDefaultSiteConfig();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SiteConfig>;
    return {
      ...defaults,
      ...parsed,
      accentTheme:
        parsed.accentTheme && parsed.accentTheme in ACCENT_PALETTES
          ? parsed.accentTheme
          : defaults.accentTheme,
      packages:
        Array.isArray(parsed.packages) && parsed.packages.length > 0
          ? parsed.packages.map((p, idx) => ({
              ...(defaults.packages[idx] || defaults.packages[0]),
              ...p,
            }))
          : defaults.packages,
      orderSteps:
        Array.isArray(parsed.orderSteps) && parsed.orderSteps.length > 0
          ? parsed.orderSteps
          : defaults.orderSteps,
      paymentMethods:
        Array.isArray(parsed.paymentMethods) && parsed.paymentMethods.length > 0
          ? parsed.paymentMethods.map((m, idx) => ({
              ...(defaults.paymentMethods[idx] || defaults.paymentMethods[0]),
              ...m,
            }))
          : defaults.paymentMethods,
    };
  } catch {
    return defaults;
  }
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

  // Untuk SVG kecil langsung simpan sebagai data URL agar tetap tajam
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
