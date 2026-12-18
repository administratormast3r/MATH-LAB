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
  users: boolean;
  scripts: boolean;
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

export interface DashboardData {
  licenses: LicenseItem[];
  logs: ActivityLog[];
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
  | 'users'
  | 'scripts'
  | 'database'
  | 'guide';

export type OrderStatus =
  | 'Menunggu Pembayaran'
  | 'Menunggu Konfirmasi Admin'
  | 'Dikonfirmasi'
  | 'Ditolak';

export type PaymentMethod =
  | 'Transfer Bank BCA'
  | 'Transfer Bank BRI'
  | 'Transfer Bank Mandiri'
  | 'QRIS Nasional'
  | 'E-Wallet (GoPay / OVO / DANA)';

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
    nama: 'Beli Satuan (Pilih 1+ Modul)',
    audience: 'Pembelian Satuan · Fleksibel',
    minLabs: 1,
    maxLabs: 8,
    pricingMode: 'per_module',
    hargaBulanan: 37500,
    hargaTahunan: 450000,
    fiturUtama: 'Mulai 1 modul (Rp 37.500/bln, ditagih Rp 450 rb/tahun), maks. 2 perangkat aktif',
  },
  {
    id: 'starter_3',
    nama: 'Paket Pilihan (3 Modul LAB)',
    audience: 'Guru & Pembelajaran Mandiri',
    minLabs: 1,
    maxLabs: 3,
    pricingMode: 'bundle',
    hargaBulanan: 95000,
    hargaNormalBulanan: 112500,
    hargaTahunan: 1140000,
    hargaNormalTahunan: 1350000,
    fiturUtama: 'Pilih hingga 3 modul LAB, Rp 95 rb/bln (hemat Rp 210 rb/tahun)',
  },
  {
    id: 'bundling_5',
    nama: 'Paket Bundling (5 Modul LAB)',
    audience: 'Laboratorium Sekolah & Tim MGMP',
    minLabs: 1,
    maxLabs: 5,
    pricingMode: 'bundle',
    hargaBulanan: 150000,
    hargaNormalBulanan: 187500,
    hargaTahunan: 1800000,
    hargaNormalTahunan: 2250000,
    fiturUtama: 'Pilih hingga 5 modul LAB, Rp 150 rb/bln (gratis 1 modul penuh per tahun)',
  },
  {
    id: 'full_9',
    nama: 'Paket Full Suite (Semua 9 Modul)',
    audience: 'Institusi Pendidikan & Sekolah',
    minLabs: 9,
    maxLabs: 9,
    pricingMode: 'bundle',
    hargaBulanan: 245000,
    hargaNormalBulanan: 337500,
    hargaTahunan: 2940000,
    hargaNormalTahunan: 4050000,
    fiturUtama: 'Seluruh 9 suite LAB aktif lengkap, Rp 245 rb/bln (hemat Rp 1,11 jt/tahun)',
  },
];

export function calculateMonthlyRate(pkg: PurchasePackage, labCount: number): number {
  if (pkg.pricingMode === 'per_module') {
    return Math.max(1, labCount) * pkg.hargaBulanan;
  }
  return pkg.hargaBulanan;
}

export function calculatePurchasePrice(
  pkg: PurchasePackage,
  years: number,
  labCount: number
): number {
  const activeYears = Math.max(1, Math.round(years));
  return calculateMonthlyRate(pkg, labCount) * 12 * activeYears;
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

export interface PaymentMethodInfo {
  id: PaymentMethod;
  nomorTujuan: string;
  atasNama: string;
  instruksi: string;
}

export const PAYMENT_METHODS: PaymentMethodInfo[] = [
  {
    id: 'Transfer Bank BCA',
    nomorTujuan: '8420-9154-33',
    atasNama: 'AHA MATH LAB INDONESIA',
    instruksi: 'Transfer tepat sesuai total tagihan ke rekening BCA di atas, lalu kirim konfirmasi pembayaran.',
  },
  {
    id: 'Transfer Bank BRI',
    nomorTujuan: '0341-0100-7821-504',
    atasNama: 'AHA MATH LAB INDONESIA',
    instruksi: 'Transfer melalui BRImo atau ATM BRI ke rekening di atas, lalu simpan nomor referensi.',
  },
  {
    id: 'Transfer Bank Mandiri',
    nomorTujuan: '137-00-1892451-7',
    atasNama: 'AHA MATH LAB INDONESIA',
    instruksi: 'Transfer melalui Livin by Mandiri ke rekening di atas dan masukkan nama pengirim di formulir.',
  },
  {
    id: 'QRIS Nasional',
    nomorTujuan: 'NMID: ID1026095108892 · AHA MATH LAB',
    atasNama: 'AHA MATH LAB OFFICIAL',
    instruksi: 'Scan / bayar melalui aplikasi QRIS (BCA Mobile, Livin, BRImo, GoPay, OVO, DANA) sesuai nominal.',
  },
  {
    id: 'E-Wallet (GoPay / OVO / DANA)',
    nomorTujuan: '0812-9510-2026',
    atasNama: 'AHA MATH LAB ADMIN',
    instruksi: 'Kirim saldo sesuai nominal tagihan ke nomor terdaftar lalu sertakan ID transaksi / nama akun.',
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
  total_harga: number;
  metode_pembayaran: PaymentMethod;
  status: OrderStatus;
  nama_pengirim: string;
  referensi_pembayaran: string;
  catatan_pembeli: string;
  waktu_dibuat: string;
  waktu_bayar: string;
  waktu_konfirmasi: string;
  dikonfirmasi_oleh: string;
  catatan_admin: string;
  license_key: string;
}
