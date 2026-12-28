export type LicenseStatus = 'Aktif' | 'Nonaktif';

export type UserRole = 'Super Admin' | 'Admin';

export type LabId =
  | 'GEO_LAB'
  | 'MATRIX_LAB'
  | 'FUNCTION_LAB'
  | 'ALGEBRA_LAB'
  | 'POLYNOM_LAB'
  | 'CALCULUS_LAB'
  | 'TRIGONO_LAB'
  | 'VECTOR_LAB'
  | 'STATPROB_LAB';

export interface LabCatalogItem {
  id: LabId;
  shortLabel: string;
  title: string;
}

export const ALL_LAB_IDS: LabId[] = [
  'GEO_LAB',
  'MATRIX_LAB',
  'FUNCTION_LAB',
  'ALGEBRA_LAB',
  'POLYNOM_LAB',
  'CALCULUS_LAB',
  'TRIGONO_LAB',
  'VECTOR_LAB',
  'STATPROB_LAB',
];

export const LAB_CATALOG: LabCatalogItem[] = [
  { id: 'GEO_LAB', shortLabel: 'GEO', title: 'GEO LAB' },
  { id: 'MATRIX_LAB', shortLabel: 'MTX', title: 'MATRIX LAB' },
  { id: 'FUNCTION_LAB', shortLabel: 'FNC', title: 'FUNCTION LAB' },
  { id: 'ALGEBRA_LAB', shortLabel: 'ALG', title: 'ALGEBRA LAB' },
  { id: 'POLYNOM_LAB', shortLabel: 'PLY', title: 'POLYNOM LAB' },
  { id: 'CALCULUS_LAB', shortLabel: 'CLC', title: 'CALCULUS LAB' },
  { id: 'TRIGONO_LAB', shortLabel: 'TRG', title: 'TRIGONO LAB' },
  { id: 'VECTOR_LAB', shortLabel: 'VEC', title: 'VECTOR LAB' },
  { id: 'STATPROB_LAB', shortLabel: 'STP', title: 'STATPROB LAB' },
];

export interface LicenseExtraSlot {
  id: string;
  info: string;
  last_seen?: string;
}

export interface LicenseItem {
  license_key: string;
  nama_klien: string;
  status: LicenseStatus;
  expired_date: string;
  slot_1_id: string;
  slot_1_info: string;
  slot_2_id: string;
  slot_2_info: string;
  last_seen: string;
  allowed_labs?: LabId[];
  kode_modul?: string;
  nama_modul?: string;
  max_slots?: number;
  extra_slots?: LicenseExtraSlot[];
  email_klien?: string;
  no_whatsapp?: string;
  last_reminder_at?: string;
}

export type VerifyResultCode =
  | 'VALID'
  | 'INVALID'
  | 'BLOCKED'
  | 'EXPIRED'
  | 'LIMIT_REACHED'
  | 'ERROR';

export interface ActivityLog {
  waktu: string;
  license_key: string;
  device_id: string;
  device_name: string;
  hasil: string;
}

export interface AppUser {
  username: string;
  role: UserRole;
}

export interface RoleTabPermissions {
  licenses: boolean;
  orders: boolean;
  logs: boolean;
  license_usage: boolean;
  chat: boolean;
  users: boolean;
  scripts: boolean;
  appearance: boolean;
  database: boolean;
  guide: boolean;
}

export interface RoleActionPermissions {
  can_add_license: boolean;
  can_edit_license: boolean;
  can_delete_license: boolean;
  can_reset_slot: boolean;
  can_toggle_status: boolean;
  can_bulk_action: boolean;
  can_export_pdf: boolean;
  can_clear_logs: boolean;
  can_test_api: boolean;
  can_confirm_order: boolean;
  can_reject_order?: boolean;
  can_delete_order?: boolean;
  can_resend_order_email?: boolean;
  can_manage_prefixes: boolean;
  can_download_sheets: boolean;
  can_manage_catalog: boolean;
  can_manage_payments: boolean;
  can_manage_info_pages: boolean;
  can_manage_branding_media: boolean;
  can_manage_theme_dashboard: boolean;
  can_manage_promo_bundle: boolean;
  can_manage_reminders: boolean;
  can_manage_chat_settings: boolean;
  can_reply_chat: boolean;
  can_delete_chat: boolean;
  can_manage_database: boolean;
  can_sync_database?: boolean;
  can_view_overview?: boolean;
  can_manage_users: boolean;
  can_reset_password_user?: boolean;
}

export interface RoleAccessConfig {
  tabs: RoleTabPermissions;
  actions: RoleActionPermissions;
}

export type RolePermissionsMap = Record<UserRole, RoleAccessConfig>;

export interface AppSettings {
  default_validity_days: string;
  spreadsheet_url?: string;
  role_permissions?: RolePermissionsMap;
}

export interface VerifyResponse {
  status: VerifyResultCode;
  message: string;
  slot?: number;
  nama_klien?: string;
  expired_date?: string | null;
  lab?: string;
}

export interface LicenseUsageHistoryEntry {
  waktu: string;
  license_key: string;
  nama_klien: string;
  kode_modul: string;
  status_penggunaan: string;
  device_id: string;
  device_name: string;
  slot_digunakan: string;
  keterangan: string;
}

export interface DashboardData {
  licenses: LicenseItem[];
  logs: ActivityLog[];
  usageHistory?: LicenseUsageHistoryEntry[];
  users: AppUser[];
  settings: AppSettings;
}

export interface UserSession {
  username: string;
  role: UserRole;
  mode: 'gas' | 'demo';
  loggedInAt: string;
}

export type LicenseFilter = 'all' | 'active' | 'full' | 'inactive';

export type LicenseViewMode = 'grid' | 'table';

export type ActiveTab =
  | 'licenses'
  | 'orders'
  | 'logs'
  | 'license_usage'
  | 'users'
  | 'scripts'
  | 'database'
  | 'guide';

export type OrderStatus =
  | 'Menunggu Pembayaran'
  | 'Menunggu Konfirmasi Admin'
  | 'Pembayaran Valid'
  | 'Dikonfirmasi'
  | 'Ditolak';

export interface OrderExcelAttachment {
  filename: string;
  mimeType: string;
  base64: string;
}

export type PaymentMethod = string;

export type PurchasePackageId = 'satuan_1' | 'starter_3' | 'bundling_5' | 'full_9';

export interface PurchasePackage {
  id: PurchasePackageId;
  nama: string;
  audience: string;
  minLabs: number;
  maxLabs: number;
  pricingMode: 'per_module' | 'bundle';
  hargaBulanan: number;
  hargaNormalBulanan?: number;
  hargaTahunan: number;
  hargaNormalTahunan?: number;
  fiturUtama: string;
}

export const PURCHASE_PACKAGES: PurchasePackage[] = [
  {
    id: 'satuan_1',
    nama: 'Lisensi Per Modul (Rp 100.000 / Tahun)',
    audience: 'Guru, Siswa & Sekolah · Pilih Durasi Tahun',
    minLabs: 1,
    maxLabs: 10,
    pricingMode: 'per_module',
    hargaBulanan: 8334,
    hargaTahunan: 100000,
    fiturUtama:
      'Rp 100.000 per modul per tahun · Pilih jumlah tahun aktivasi sesuai kebutuhan · Kode lisensi (maks. 2 perangkat aktif) beserta file modul dikirim ke email setelah konfirmasi admin',
  },
];

export interface PromoCodeConfig {
  code: string;
  label: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minModules: number;
  enabled: boolean;
  expiresAt?: string;
}

export interface BundleTierConfig {
  id: string;
  label: string;
  minModules: number;
  discountPercent: number;
  enabled: boolean;
}

export const DEFAULT_EXTRA_SLOT_PRICE = 50000;

export const DEFAULT_BUNDLE_TIERS: BundleTierConfig[] = [
  {
    id: 'bundle_2',
    label: 'Paket Hemat 2+ Modul (Diskon 10%)',
    minModules: 2,
    discountPercent: 10,
    enabled: true,
  },
  {
    id: 'bundle_4',
    label: 'Paket Sekolah 4+ Modul (Diskon 20%)',
    minModules: 4,
    discountPercent: 20,
    enabled: true,
  },
];

export const DEFAULT_PROMO_CODES: PromoCodeConfig[] = [
  {
    code: 'AHASEKOLAH15',
    label: 'Diskon Sekolah & MGMP 15%',
    discountType: 'percent',
    discountValue: 15,
    minModules: 1,
    enabled: true,
  },
  {
    code: 'HEMAT25RB',
    label: 'Potongan Langsung Rp 25.000',
    discountType: 'fixed',
    discountValue: 25000,
    minModules: 1,
    enabled: true,
  },
];

export function calculateMonthlyRate(pkg: PurchasePackage, labCount: number): number {
  const annual = pkg.hargaTahunan || pkg.hargaBulanan * 12;
  if (pkg.pricingMode === 'per_module') {
    return Math.max(1, labCount) * Math.round(annual / 12);
  }
  return Math.round(annual / 12);
}

export function calculatePurchasePrice(
  pkg: PurchasePackage,
  years: number,
  labCount: number
): number {
  const activeYears = Math.max(1, Math.round(years));
  const annual = pkg.hargaTahunan || pkg.hargaBulanan * 12;
  if (pkg.pricingMode === 'per_module') {
    return Math.max(1, labCount) * annual * activeYears;
  }
  return annual * activeYears;
}

export interface OrderPricingBreakdown {
  subtotal: number;
  bundleDiscount: number;
  appliedBundleLabel: string;
  promoDiscount: number;
  appliedPromoCode: string;
  appliedPromoLabel: string;
  promoError?: string;
  finalTotal: number;
}

export function calculateOrderPricingBreakdown(params: {
  baseSubtotal: number;
  moduleCount: number;
  bundleTiers?: BundleTierConfig[];
  promoCodes?: PromoCodeConfig[];
  enteredPromoCode?: string;
  allowBundle?: boolean;
}): OrderPricingBreakdown {
  const subtotal = Math.max(0, Math.round(params.baseSubtotal));
  const modCount = Math.max(1, params.moduleCount);

  let bundleDiscount = 0;
  let appliedBundleLabel = '';
  if (params.allowBundle !== false && Array.isArray(params.bundleTiers)) {
    const matched = params.bundleTiers
      .filter((t) => t.enabled && modCount >= Math.max(2, t.minModules) && t.discountPercent > 0)
      .sort((a, b) => b.discountPercent - a.discountPercent)[0];
    if (matched) {
      bundleDiscount = Math.round((subtotal * Math.min(80, matched.discountPercent)) / 100);
      appliedBundleLabel = matched.label;
    }
  }

  const afterBundle = Math.max(0, subtotal - bundleDiscount);
  const cleanCode = String(params.enteredPromoCode || '').trim().toUpperCase();
  let promoDiscount = 0;
  let appliedPromoCode = '';
  let appliedPromoLabel = '';
  let promoError: string | undefined;

  if (cleanCode) {
    const promo = (params.promoCodes || []).find(
      (p) => p.enabled && p.code.trim().toUpperCase() === cleanCode
    );
    if (!promo) {
      promoError = 'Kode promo tidak ditemukan atau sedang nonaktif.';
    } else if (promo.expiresAt && promo.expiresAt < new Date().toISOString().slice(0, 10)) {
      promoError = `Kode promo ${promo.code} sudah kedaluwarsa.`;
    } else if (modCount < Math.max(1, promo.minModules || 1)) {
      promoError = `Kode promo ${promo.code} berlaku minimal ${promo.minModules} modul.`;
    } else {
      promoDiscount =
        promo.discountType === 'percent'
          ? Math.round((afterBundle * Math.min(90, Math.max(0, promo.discountValue))) / 100)
          : Math.min(afterBundle, Math.max(0, Math.round(promo.discountValue)));
      appliedPromoCode = promo.code.trim().toUpperCase();
      appliedPromoLabel = promo.label;
    }
  }

  const finalTotal = Math.max(0, afterBundle - promoDiscount);
  return {
    subtotal,
    bundleDiscount,
    appliedBundleLabel,
    promoDiscount,
    appliedPromoCode,
    appliedPromoLabel,
    promoError,
    finalTotal,
  };
}

export function formatOrderDurationLabel(durasiHari: string): string {
  const days = Number(durasiHari);
  if (!durasiHari || !Number.isFinite(days) || days <= 0) return 'Selamanya';
  const years = Math.round(days / 365);
  if (years >= 1 && Math.abs(days - years * 365) <= 5) {
    return `${years} Tahun (${years * 12} Bulan)`;
  }
  return `${days} Hari`;
}

export type PaymentMethodType = 'Bank' | 'E-Wallet' | 'QRIS' | 'Lainnya';

export interface PaymentMethodInfo {
  id: PaymentMethod;
  tipe?: PaymentMethodType;
  nomorTujuan: string;
  atasNama: string;
  instruksi: string;
  enabled?: boolean;
}

export const PAYMENT_METHODS: PaymentMethodInfo[] = [
  {
    id: 'Transfer Bank BCA',
    tipe: 'Bank',
    nomorTujuan: '7640 7979 11',
    atasNama: 'Dominiscus Ponco Wibowo',
    instruksi:
      'Transfer sesuai nominal tagihan ke rekening BANK BCA : 7640 7979 11 a/n Dominiscus Ponco Wibowo, lalu unggah bukti bayar pada langkah konfirmasi pembayaran.',
    enabled: true,
  },
  {
    id: 'Transfer Bank Mandiri',
    tipe: 'Bank',
    nomorTujuan: 'Belum diatur',
    atasNama: 'Dominiscus Ponco Wibowo',
    instruksi:
      'Transfer sesuai nominal tagihan ke rekening Bank Mandiri yang tertera, lalu unggah bukti bayar untuk verifikasi admin.',
    enabled: false,
  },
  {
    id: 'Transfer Bank BRI',
    tipe: 'Bank',
    nomorTujuan: 'Belum diatur',
    atasNama: 'Dominiscus Ponco Wibowo',
    instruksi:
      'Transfer sesuai nominal tagihan ke rekening Bank BRI yang tertera, lalu unggah bukti bayar untuk verifikasi admin.',
    enabled: false,
  },
  {
    id: 'Transfer Bank BNI',
    tipe: 'Bank',
    nomorTujuan: 'Belum diatur',
    atasNama: 'Dominiscus Ponco Wibowo',
    instruksi:
      'Transfer sesuai nominal tagihan ke rekening Bank BNI yang tertera, lalu unggah bukti bayar untuk verifikasi admin.',
    enabled: false,
  },
  {
    id: 'QRIS',
    tipe: 'QRIS',
    nomorTujuan: 'Scan QRIS Resmi (isi NMID / instruksi)',
    atasNama: 'AHA MATH LAB',
    instruksi:
      'Lakukan pembayaran menggunakan QRIS resmi AHA MATH LAB sesuai nominal tagihan, lalu unggah tangkapan layar bukti bayar.',
    enabled: false,
  },
  {
    id: 'DANA',
    tipe: 'E-Wallet',
    nomorTujuan: 'Belum diatur',
    atasNama: 'Dominiscus Ponco Wibowo',
    instruksi:
      'Kirim saldo DANA sesuai nominal tagihan ke nomor tujuan, lalu unggah bukti transaksi.',
    enabled: false,
  },
  {
    id: 'GoPay',
    tipe: 'E-Wallet',
    nomorTujuan: 'Belum diatur',
    atasNama: 'Dominiscus Ponco Wibowo',
    instruksi:
      'Kirim saldo GoPay sesuai nominal tagihan ke nomor tujuan, lalu unggah bukti transaksi.',
    enabled: false,
  },
  {
    id: 'OVO',
    tipe: 'E-Wallet',
    nomorTujuan: 'Belum diatur',
    atasNama: 'Dominiscus Ponco Wibowo',
    instruksi:
      'Kirim saldo OVO sesuai nominal tagihan ke nomor tujuan, lalu unggah bukti transaksi.',
    enabled: false,
  },
];

export interface PurchaseOrder {
  order_id: string;
  nama_pembeli: string;
  email_pembeli: string;
  no_whatsapp: string;
  instansi: string;
  paket_id: PurchasePackageId;
  paket_nama: string;
  durasi_hari: string;
  allowed_labs: LabId[];
  kode_modul?: string;
  nama_modul?: string;
  total_harga: number;
  metode_pembayaran: PaymentMethod;
  status: OrderStatus;
  nama_pengirim: string;
  referensi_pembayaran: string;
  bukti_bayar?: string;
  bukti_bayar_nama?: string;
  catatan_pembeli: string;
  waktu_dibuat: string;
  waktu_bayar: string;
  waktu_konfirmasi: string;
  dikonfirmasi_oleh: string;
  catatan_admin: string;
  license_key: string;
  file_modul_url?: string;
  email_sent?: boolean;
  email_error?: string;
  admin_notified?: boolean;
  admin_notify_error?: string;
  order_type?: 'new' | 'renewal' | 'add_slot';
  target_license_key?: string;
  extra_slots?: number;
  promo_code?: string;
  subtotal_harga?: number;
  discount_amount?: number;
}
