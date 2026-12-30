import * as XLSX from 'xlsx';
import {
  ALL_LAB_IDS,
  LAB_CATALOG,
  type ActivityLog,
  type AppSettings,
  type AppUser,
  type DashboardData,
  type LabId,
  type LicenseExtraSlot,
  type LicenseItem,
  type LicenseUsageHistoryEntry,
  type OrderExcelAttachment,
  type OrderStatus,
  type PaymentMethod,
  type PurchaseOrder,
  type PurchasePackageId,
  type RolePermissionsMap,
  type UserRole,
  type UserSession,
  type VerifyResponse,
} from '../types/license';
import { CODE_GS_VERSION } from '../data/hiddenScripts';
import { formatDateIndo } from './dateFormat';
import {
  ALL_CATALOG_MODULES,
  SELLABLE_MODULES,
  OFFICIAL_ADMIN_EMAIL,
  OFFICIAL_BANK_BCA,
  extractModuleCodeFromKey,
  generateCustomModuleLicenseKey,
  getCanonicalSheetName,
  getLiveAllModules,
  getLiveSellableModules,
  getModuleByCode,
} from '../data/productCatalog';
import { buildPersonalizedOrderExcelAttachments } from '../data/catalogSheetGenerator';
import { APP_VERSION } from '../data/versionHistory';
import {
  buildSubTopicPrefixKey,
  cleanAhaDigitSegment,
  composeAhaLicensePrefix,
  DEFAULT_EXCEL_ADMIN_PASSWORD,
  loadSiteConfig,
} from './siteConfig';
import {
  enqueueSyncTask,
  getSyncMeta,
  hydrateLocalIndexedDb,
  readSnapshot,
  setSyncMeta,
  writeSnapshot,
} from './localIndexedDb';

export const ADMIN_NOTIFY_EMAILS = [
  'admin@aha-mathlab.com',
  'poncow@aha-mathlab.com',
] as const;

const VALID_LAB_SET = new Set<string>(ALL_LAB_IDS);

export function normalizeAllowedLabs(raw?: unknown): LabId[] {
  if (raw === undefined || raw === null) {
    return [...ALL_LAB_IDS];
  }
  if (Array.isArray(raw)) {
    const out: LabId[] = [];
    for (const item of raw) {
      const id = String(item || '').trim().toUpperCase();
      if (VALID_LAB_SET.has(id) && !out.includes(id as LabId)) {
        out.push(id as LabId);
      }
    }
    return out;
  }
  const s = String(raw).trim();
  if (!s) return [...ALL_LAB_IDS];
  const upper = s.toUpperCase();
  if (upper === 'NONE') return [];
  if (upper === 'ALL' || upper === '*') return [...ALL_LAB_IDS];
  const out: LabId[] = [];
  for (const part of s.split(/[,;|]+/)) {
    const id = part.trim().toUpperCase();
    if (VALID_LAB_SET.has(id) && !out.includes(id as LabId)) {
      out.push(id as LabId);
    }
  }
  return out;
}

export function serializeAllowedLabs(labs?: LabId[]): string {
  if (!labs) return ALL_LAB_IDS.join(',');
  const normalized = normalizeAllowedLabs(labs);
  return normalized.length === 0 ? 'NONE' : normalized.join(',');
}

export function isLabEnabledForLicense(license: Pick<LicenseItem, 'allowed_labs'>, labId: LabId): boolean {
  return normalizeAllowedLabs(license.allowed_labs).includes(labId);
}

export const DEFAULT_SPREADSHEET_URL = 'https://s.id/db-mathlab';

export const DEFAULT_GAS_URL =
  'https://script.google.com/macros/s/AKfycbw38a7cO133fQDKfRxf6fMr0kM1bhAPk0f5GNss66sP2iPRvlsOllH5mv-ECCKdQ14xNA/exec';

export const AUTO_SYNC_INTERVAL_MS = 60_000;

const STORAGE_KEYS = {
  GAS_URL: 'aha_gas_webapp_url',
  SPREADSHEET_URL: 'aha_spreadsheet_url',
  SESSION: 'aha_admin_session',
  DEMO_LICENSES: 'aha_demo_licenses',
  DEMO_LOGS: 'aha_demo_logs',
  DEMO_USAGE_HISTORY: 'aha_demo_usage_history',
  DEMO_USERS: 'aha_demo_users',
  DEMO_SETTINGS: 'aha_demo_settings',
  ROLE_PERMISSIONS: 'aha_role_permissions',
  SERVER_DB_CONNECTED: 'aha_server_db_connected',
  EXPLICIT_DEMO: 'aha_explicit_demo',
  LAST_SYNC_AT: 'aha_last_sync_at',
  THEME: 'aha_theme_mode',
  ORDERS: 'aha_orders_db',
} as const;

export const DEFAULT_ROLE_PERMISSIONS: RolePermissionsMap = {
  'Super Admin': {
    tabs: {
      licenses: true,
      orders: true,
      logs: true,
      license_usage: true,
      chat: true,
      users: true,
      scripts: true,
      appearance: true,
      database: true,
      guide: true,
    },
    actions: {
      can_add_license: true,
      can_edit_license: true,
      can_delete_license: true,
      can_reset_slot: true,
      can_toggle_status: true,
      can_bulk_action: true,
      can_export_pdf: true,
      can_clear_logs: true,
      can_test_api: true,
      can_confirm_order: true,
      can_reject_order: true,
      can_delete_order: true,
      can_resend_order_email: true,
      can_manage_prefixes: true,
      can_download_sheets: true,
      can_manage_catalog: true,
      can_manage_payments: true,
      can_manage_info_pages: true,
      can_manage_branding_media: true,
      can_manage_theme_dashboard: true,
      can_manage_promo_bundle: true,
      can_manage_reminders: true,
      can_manage_chat_settings: true,
      can_reply_chat: true,
      can_delete_chat: true,
      can_manage_database: true,
      can_sync_database: true,
      can_view_overview: true,
      can_manage_users: true,
      can_reset_password_user: true,
    },
  },
  Admin: {
    tabs: {
      licenses: true,
      orders: true,
      logs: true,
      license_usage: true,
      chat: true,
      users: false,
      scripts: false,
      appearance: false,
      database: false,
      guide: true,
    },
    actions: {
      can_add_license: true,
      can_edit_license: true,
      can_delete_license: true,
      can_reset_slot: true,
      can_toggle_status: true,
      can_bulk_action: true,
      can_export_pdf: true,
      can_clear_logs: true,
      can_test_api: true,
      can_confirm_order: true,
      can_reject_order: true,
      can_delete_order: false,
      can_resend_order_email: true,
      can_manage_prefixes: false,
      can_download_sheets: false,
      can_manage_catalog: false,
      can_manage_payments: false,
      can_manage_info_pages: false,
      can_manage_branding_media: false,
      can_manage_theme_dashboard: false,
      can_manage_promo_bundle: false,
      can_manage_reminders: false,
      can_manage_chat_settings: false,
      can_reply_chat: true,
      can_delete_chat: false,
      can_manage_database: false,
      can_sync_database: false,
      can_view_overview: true,
      can_manage_users: false,
      can_reset_password_user: false,
    },
  },
};

export function sanitizeRolePermissions(input?: Partial<RolePermissionsMap> | null): RolePermissionsMap {
  const mergeRole = (role: UserRole) => {
    const def = DEFAULT_ROLE_PERMISSIONS[role];
    const incoming = input?.[role];
    const tabs = {
      licenses: incoming?.tabs?.licenses ?? def.tabs.licenses,
      orders: incoming?.tabs?.orders ?? def.tabs.orders,
      logs: incoming?.tabs?.logs ?? def.tabs.logs,
      license_usage: incoming?.tabs?.license_usage ?? def.tabs.license_usage,
      chat: incoming?.tabs?.chat ?? def.tabs.chat,
      users: incoming?.tabs?.users ?? def.tabs.users,
      scripts: incoming?.tabs?.scripts ?? def.tabs.scripts,
      appearance: incoming?.tabs?.appearance ?? def.tabs.appearance,
      database: incoming?.tabs?.database ?? def.tabs.database,
      guide: incoming?.tabs?.guide ?? def.tabs.guide,
    };
    if (role === 'Super Admin') {
      tabs.users = true;
      tabs.database = true;
      tabs.appearance = true;
      tabs.license_usage = true;
    }
    const actions = {
      can_add_license: incoming?.actions?.can_add_license ?? def.actions.can_add_license,
      can_edit_license: incoming?.actions?.can_edit_license ?? def.actions.can_edit_license,
      can_delete_license: incoming?.actions?.can_delete_license ?? def.actions.can_delete_license,
      can_reset_slot: incoming?.actions?.can_reset_slot ?? def.actions.can_reset_slot,
      can_toggle_status: incoming?.actions?.can_toggle_status ?? def.actions.can_toggle_status,
      can_bulk_action: incoming?.actions?.can_bulk_action ?? def.actions.can_bulk_action,
      can_export_pdf: incoming?.actions?.can_export_pdf ?? def.actions.can_export_pdf,
      can_clear_logs: incoming?.actions?.can_clear_logs ?? def.actions.can_clear_logs,
      can_test_api: incoming?.actions?.can_test_api ?? def.actions.can_test_api,
      can_confirm_order: incoming?.actions?.can_confirm_order ?? def.actions.can_confirm_order,
      can_reject_order: incoming?.actions?.can_reject_order ?? def.actions.can_reject_order,
      can_delete_order: incoming?.actions?.can_delete_order ?? def.actions.can_delete_order,
      can_resend_order_email:
        incoming?.actions?.can_resend_order_email ?? def.actions.can_resend_order_email,
      can_manage_prefixes: incoming?.actions?.can_manage_prefixes ?? def.actions.can_manage_prefixes,
      can_download_sheets: incoming?.actions?.can_download_sheets ?? def.actions.can_download_sheets,
      can_manage_catalog: incoming?.actions?.can_manage_catalog ?? def.actions.can_manage_catalog,
      can_manage_payments: incoming?.actions?.can_manage_payments ?? def.actions.can_manage_payments,
      can_manage_info_pages: incoming?.actions?.can_manage_info_pages ?? def.actions.can_manage_info_pages,
      can_manage_branding_media:
        incoming?.actions?.can_manage_branding_media ?? def.actions.can_manage_branding_media,
      can_manage_theme_dashboard:
        incoming?.actions?.can_manage_theme_dashboard ?? def.actions.can_manage_theme_dashboard,
      can_manage_promo_bundle:
        incoming?.actions?.can_manage_promo_bundle ?? def.actions.can_manage_promo_bundle,
      can_manage_reminders:
        incoming?.actions?.can_manage_reminders ?? def.actions.can_manage_reminders,
      can_manage_chat_settings:
        incoming?.actions?.can_manage_chat_settings ?? def.actions.can_manage_chat_settings,
      can_reply_chat: incoming?.actions?.can_reply_chat ?? def.actions.can_reply_chat,
      can_delete_chat: incoming?.actions?.can_delete_chat ?? def.actions.can_delete_chat,
      can_manage_database:
        incoming?.actions?.can_manage_database ?? def.actions.can_manage_database,
      can_sync_database: incoming?.actions?.can_sync_database ?? def.actions.can_sync_database,
      can_view_overview: incoming?.actions?.can_view_overview ?? def.actions.can_view_overview,
      can_manage_users: incoming?.actions?.can_manage_users ?? def.actions.can_manage_users,
      can_reset_password_user:
        incoming?.actions?.can_reset_password_user ?? def.actions.can_reset_password_user,
    };
    if (role === 'Super Admin') {
      actions.can_reject_order = true;
      actions.can_delete_order = true;
      actions.can_resend_order_email = true;
      actions.can_manage_prefixes = true;
      actions.can_manage_catalog = true;
      actions.can_manage_payments = true;
      actions.can_manage_info_pages = true;
      actions.can_manage_branding_media = true;
      actions.can_manage_theme_dashboard = true;
      actions.can_manage_promo_bundle = true;
      actions.can_manage_reminders = true;
      actions.can_manage_chat_settings = true;
      actions.can_manage_database = true;
      actions.can_sync_database = true;
      actions.can_view_overview = true;
      actions.can_manage_users = true;
      actions.can_reset_password_user = true;
    }
    return { tabs, actions };
  };

  return {
    'Super Admin': mergeRole('Super Admin'),
    Admin: mergeRole('Admin'),
  };
}

export function getSavedRolePermissions(): RolePermissionsMap {
  try {
    const cached = readSnapshot<Partial<RolePermissionsMap>>('role_permissions');
    if (cached) return sanitizeRolePermissions(cached);
    const raw = localStorage.getItem(STORAGE_KEYS.ROLE_PERMISSIONS);
    if (!raw) return sanitizeRolePermissions(DEFAULT_ROLE_PERMISSIONS);
    return sanitizeRolePermissions(JSON.parse(raw) as Partial<RolePermissionsMap>);
  } catch {
    return sanitizeRolePermissions(DEFAULT_ROLE_PERMISSIONS);
  }
}

export function saveRolePermissionsLocal(perms: Partial<RolePermissionsMap>): RolePermissionsMap {
  const clean = sanitizeRolePermissions(perms);
  writeSnapshot('role_permissions', clean);
  try {
    localStorage.setItem(STORAGE_KEYS.ROLE_PERMISSIONS, JSON.stringify(clean));
  } catch {
    // Abaikan jika quota localStorage penuh — sudah aman di IndexedDB
  }
  return clean;
}

export function saveServerDbConnectedFlag(connected: boolean): void {
  localStorage.setItem(STORAGE_KEYS.SERVER_DB_CONNECTED, connected ? '1' : '0');
}

export function isServerDbConnectedFlag(): boolean {
  return localStorage.getItem(STORAGE_KEYS.SERVER_DB_CONNECTED) === '1';
}

export function setExplicitDemoMode(enabled: boolean): void {
  if (enabled) {
    localStorage.setItem(STORAGE_KEYS.EXPLICIT_DEMO, '1');
  } else {
    localStorage.removeItem(STORAGE_KEYS.EXPLICIT_DEMO);
  }
}

export function isExplicitDemoMode(): boolean {
  return localStorage.getItem(STORAGE_KEYS.EXPLICIT_DEMO) === '1';
}

export function getLastSyncTimestamp(): string {
  return getSyncMeta('lastSyncedAt') || localStorage.getItem(STORAGE_KEYS.LAST_SYNC_AT) || '';
}

export function saveLastSyncTimestamp(ts?: string): string {
  const val = ts || formatNowTimestamp();
  setSyncMeta('lastSyncedAt', val);
  try {
    localStorage.setItem(STORAGE_KEYS.LAST_SYNC_AT, val);
  } catch {
    // Abaikan
  }
  return val;
}

interface DemoUserRecord extends AppUser {
  password: string;
}

export function getSavedGasUrl(): string {
  const stored = localStorage.getItem(STORAGE_KEYS.GAS_URL);
  if (stored === null) {
    return DEFAULT_GAS_URL;
  }
  return stored;
}

export function saveGasUrl(url: string): void {
  const trimmed = url.trim();
  localStorage.setItem(STORAGE_KEYS.GAS_URL, trimmed);
  if (trimmed) {
    setExplicitDemoMode(false);
  } else {
    setExplicitDemoMode(true);
  }
}

export function getSavedSpreadsheetUrl(): string {
  const stored = localStorage.getItem(STORAGE_KEYS.SPREADSHEET_URL);
  if (stored === null || !stored.trim()) {
    return DEFAULT_SPREADSHEET_URL;
  }
  return stored;
}

export function saveSpreadsheetUrl(url: string): void {
  const trimmed = url.trim();
  localStorage.setItem(STORAGE_KEYS.SPREADSHEET_URL, trimmed || DEFAULT_SPREADSHEET_URL);
}

export function resetConnectionDefaults(): { gasUrl: string; spreadsheetUrl: string } {
  localStorage.setItem(STORAGE_KEYS.GAS_URL, DEFAULT_GAS_URL);
  localStorage.setItem(STORAGE_KEYS.SPREADSHEET_URL, DEFAULT_SPREADSHEET_URL);
  setExplicitDemoMode(false);
  return { gasUrl: DEFAULT_GAS_URL, spreadsheetUrl: DEFAULT_SPREADSHEET_URL };
}

export function getSavedSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserSession;
    return {
      ...parsed,
      role: parsed.role === 'Super Admin' ? 'Super Admin' : 'Admin',
    };
  } catch {
    return null;
  }
}

export function saveSession(session: UserSession | null): void {
  if (session) {
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
  } else {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
  }
}

export function getSavedTheme(): 'light' | 'dark' {
  const saved = localStorage.getItem(STORAGE_KEYS.THEME);
  if (saved === 'dark' || saved === 'light') return saved;
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  localStorage.setItem(STORAGE_KEYS.THEME, theme);
}

export function generateLicenseKey(moduleCode = 'AHA111', overridePrefix?: string): string {
  const customPrefixes = typeof window !== 'undefined' ? loadSiteConfig().modulePrefixes : undefined;
  return generateCustomModuleLicenseKey(moduleCode, customPrefixes, overridePrefix);
}

export function formatNowTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function formatTodayDate(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDaysToToday(daysStr: string): string {
  const days = Number(daysStr);
  if (!daysStr || !Number.isFinite(days) || days <= 0) return '';
  const d = new Date();
  d.setDate(d.getDate() + Math.round(days));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addYearsToToday(years: number): string {
  const safeYears = Math.max(1, Math.min(30, Math.round(Number(years) || 1)));
  const d = new Date();
  d.setFullYear(d.getFullYear() + safeYears);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDaysToBaseIso(baseIso: string, daysStr: string): string {
  const days = Math.round(Number(daysStr) || 0);
  if (days <= 0) return baseIso || '';
  const d = new Date();
  if (baseIso && /^\d{4}-\d{2}-\d{2}$/.test(baseIso)) {
    const [y, m, day] = baseIso.split('-').map(Number);
    const parsed = new Date(y, (m || 1) - 1, day || 1);
    if (parsed.getTime() > d.getTime()) {
      d.setTime(parsed.getTime());
    }
  }
  d.setDate(d.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function getLicenseMaxSlots(item: Pick<LicenseItem, 'max_slots'>): number {
  return Math.max(2, Number(item.max_slots || 2) || 2);
}

export function getLicenseUsedSlotsCount(
  item: Pick<LicenseItem, 'slot_1_id' | 'slot_2_id' | 'extra_slots'>
): number {
  const s1 = item.slot_1_id ? 1 : 0;
  const s2 = item.slot_2_id ? 1 : 0;
  const extra = Array.isArray(item.extra_slots)
    ? item.extra_slots.filter((s) => Boolean(s && s.id)).length
    : 0;
  return s1 + s2 + extra;
}

export function getLicenseDaysRemaining(expiredDate?: string): number | null {
  const s = String(expiredDate || '').trim();
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y, m, d] = s.split('-').map(Number);
  const exp = new Date(y, (m || 1) - 1, d || 1);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((exp.getTime() - today.getTime()) / 86_400_000);
}

export function formatReminderMessage(
  template: string,
  item: LicenseItem,
  portalUrl?: string
): string {
  const expLabel = item.expired_date ? formatDateIndo(item.expired_date) : 'Segera Berakhir';
  const days = getLicenseDaysRemaining(item.expired_date);
  const statusMasa =
    days !== null && days < 0
      ? `sudah berakhir ${Math.abs(days)} hari lalu (${expLabel})`
      : days !== null
        ? `akan berakhir dalam ${days} hari (${expLabel})`
        : `berlaku hingga ${expLabel}`;
  const sisaHari =
    days !== null && days < 0
      ? `lewat ${Math.abs(days)} hari`
      : days !== null
        ? `${days} hari`
        : 'aktif';
  const portal = (portalUrl || (typeof window !== 'undefined' ? window.location.origin : '') || 'https://aha-mathlab.com').trim();
  return String(template || '')
    .replace(/\{nama\}/gi, item.nama_klien || 'Pengguna')
    .replace(/\{kode\}/gi, item.license_key || '')
    .replace(/\{modul\}/gi, item.nama_modul || item.kode_modul || 'Modul AHA MATH LAB')
    .replace(/\{expired\}/gi, expLabel)
    .replace(/\{sisa_hari\}/gi, sisaHari)
    .replace(/\{status_masa\}/gi, statusMasa)
    .replace(/\{portal_url\}/gi, portal);
}

export function normalizeWhatsappNumber(raw?: string | number | null): string {
  let s = String(raw ?? '').trim();
  if (!s) return '';
  if (s.startsWith("'")) s = s.slice(1).trim();
  let digits = s.replace(/\D/g, '');
  if (!digits) return s;
  if (digits.startsWith('0062')) digits = digits.slice(2);
  if (digits.startsWith('620')) digits = '62' + digits.slice(3);
  if (digits.startsWith('628') && digits.length >= 10) {
    return '0' + digits.slice(2);
  }
  if (digits.startsWith('8') && digits.length >= 8 && digits.length <= 14) {
    return '0' + digits;
  }
  if (digits.startsWith('0')) {
    return digits;
  }
  return s;
}

/**
 * Mengonversi nomor WhatsApp ke format internasional kompatibel wa.me / gateway WA
 * (mis. "0812-3456-7890", "81234567890", "+62 0812..." -> "6281234567890").
 * Mengembalikan string kosong bila tidak valid (< 8 digit).
 */
export function toWhatsappWaMeNumber(raw?: string | number | null): string {
  const norm = normalizeWhatsappNumber(raw);
  if (!norm) return '';
  const hasPlus = norm.trim().startsWith('+');
  let digits = norm.replace(/\D/g, '');
  if (!digits || digits.length < 8) return '';
  if (digits.startsWith('0062')) digits = digits.slice(2);
  if (digits.startsWith('620')) digits = '62' + digits.slice(3);
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  if (digits.startsWith('62')) return digits;
  if (hasPlus) return digits;
  if (digits.startsWith('8')) return '62' + digits;
  return digits;
}

export function buildWhatsAppReminderUrl(
  item: LicenseItem,
  fallbackWhatsapp?: string,
  customTemplate?: string,
  portalUrl?: string
): string | null {
  const phone = toWhatsappWaMeNumber(item.no_whatsapp || fallbackWhatsapp || '');
  if (!phone) return null;
  const siteCfg = typeof window !== 'undefined' ? loadSiteConfig() : null;
  const tpl =
    customTemplate ||
    siteCfg?.expiryReminder?.waTemplate ||
    'Halo {nama}, kami dari *AHA MATH LAB* menginformasikan bahwa lisensi Anda ({kode} · {modul}) {status_masa}. Anda dapat memperpanjang masa aktif secara mandiri lewat menu *Perpanjang Masa Aktif* di portal {portal_url}. Terima kasih.';
  const text = formatReminderMessage(tpl, item, portalUrl || siteCfg?.expiryReminder?.portalUrl);
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

function normalizeLicenseItemRecord(lic: Partial<LicenseItem>): LicenseItem {
  const code = (lic.kode_modul || extractModuleCodeFromKey(lic.license_key || '')).trim().toUpperCase();
  const mod = getModuleByCode(code);
  let extraSlots: LicenseExtraSlot[] = [];
  if (Array.isArray(lic.extra_slots)) {
    extraSlots = lic.extra_slots
      .filter((s): s is LicenseExtraSlot => Boolean(s && s.id))
      .map((s) => ({
        id: String(s.id || '').trim(),
        info: String(s.info || '').trim(),
        last_seen: s.last_seen ? String(s.last_seen).trim() : undefined,
      }));
  }
  return {
    license_key: String(lic.license_key || '').trim().toUpperCase(),
    nama_klien: String(lic.nama_klien || '').trim(),
    status: lic.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
    expired_date: String(lic.expired_date || '').trim(),
    slot_1_id: String(lic.slot_1_id || '').trim(),
    slot_1_info: String(lic.slot_1_info || '').trim(),
    slot_2_id: String(lic.slot_2_id || '').trim(),
    slot_2_info: String(lic.slot_2_info || '').trim(),
    last_seen: String(lic.last_seen || '').trim(),
    allowed_labs: normalizeAllowedLabs(lic.allowed_labs),
    kode_modul: code,
    nama_modul: lic.nama_modul || mod?.legacyLabel || '',
    max_slots: Math.max(2, Number(lic.max_slots || 2) || 2),
    extra_slots: extraSlots,
    email_klien: String(lic.email_klien || '').trim(),
    no_whatsapp: normalizeWhatsappNumber(lic.no_whatsapp),
    last_reminder_at: String(lic.last_reminder_at || '').trim(),
  };
}

export function generateOrderId(dateStr?: string): string {
  const datePart = (dateStr || formatTodayDate()).slice(0, 10).replace(/-/g, '');
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const rand8 = Array.from({ length: 8 }, () =>
    letters.charAt(Math.floor(Math.random() * letters.length))
  ).join('');
  return `ORD.AHA-${datePart}${rand8}`;
}

function seedDemoData(): {
  licenses: LicenseItem[];
  logs: ActivityLog[];
  usageHistory: LicenseUsageHistoryEntry[];
  users: DemoUserRecord[];
  settings: AppSettings;
} {
  const today = formatTodayDate();
  const now = new Date();
  const monthStr = (offset: number) => {
    const dt = new Date(now.getFullYear(), now.getMonth() - offset, 12);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
      dt.getDate()
    ).padStart(2, '0')}`;
  };

  const licenses: LicenseItem[] = [
    {
      license_key: 'AHA111-K92M-X4LP',
      nama_klien: 'SMA Negeri 1 Nusantara',
      status: 'Aktif',
      expired_date: '2027-12-31',
      slot_1_id: 'WIN-9A2F88104B12',
      slot_1_info: `LAB-MATEMATIKA-01 (${today} 08:14:22)`,
      slot_2_id: 'WIN-4B7C192399AA',
      slot_2_info: `LAPTOP-GURU-02 (${today} 09:05:11)`,
      last_seen: `${today} 09:05:11`,
      allowed_labs: ['FUNCTION_LAB'],
      kode_modul: 'AHA111',
      nama_modul: 'GEO LAB → Function Lab → Pencerminan / Refleksi Fungsi',
      max_slots: 3,
      extra_slots: [],
      email_klien: 'lab.matematika@sman1nusantara.sch.id',
      no_whatsapp: '081234567890',
    },
    {
      license_key: 'AHA116-Q77N-R2VX',
      nama_klien: 'Bimbel Cerdas Mandiri',
      status: 'Aktif',
      expired_date: addDaysToToday('10'),
      slot_1_id: 'WIN-110D442A8E31',
      slot_1_info: `PC-TUTOR-01 (${today} 07:45:03)`,
      slot_2_id: '',
      slot_2_info: '',
      last_seen: `${today} 07:45:03`,
      allowed_labs: ['FUNCTION_LAB'],
      kode_modul: 'AHA116',
      nama_modul: 'GEO LAB → Function Lab → Rotasi Fungsi',
      max_slots: 2,
      extra_slots: [],
      email_klien: 'admin@bimbelcerdasmandiri.id',
      no_whatsapp: '085612349876',
    },
    {
      license_key: 'AHA111-T31W-M6YK',
      nama_klien: 'SMP Harapan Bangsa',
      status: 'Aktif',
      expired_date: '2028-12-22',
      slot_1_id: '',
      slot_1_info: '',
      slot_2_id: '',
      slot_2_info: '',
      last_seen: '',
      allowed_labs: ['FUNCTION_LAB'],
      kode_modul: 'AHA111',
      nama_modul: 'GEO LAB → Function Lab → Pencerminan / Refleksi Fungsi',
      max_slots: 2,
      extra_slots: [],
    },
    {
      license_key: 'AHA116-Z84P-L5CJ',
      nama_klien: 'Privat Matematika Budi',
      status: 'Nonaktif',
      expired_date: '2025-11-01',
      slot_1_id: 'WIN-778E001F4D20',
      slot_1_info: 'PC-RUMAH (2025-10-12 14:20:00)',
      slot_2_id: '',
      slot_2_info: '',
      last_seen: '2025-10-12 14:20:00',
      allowed_labs: ['FUNCTION_LAB'],
      kode_modul: 'AHA116',
      nama_modul: 'GEO LAB → Function Lab → Rotasi Fungsi',
      max_slots: 2,
      extra_slots: [],
    },
  ];

  const logs: ActivityLog[] = [
    {
      waktu: `${today} 09:05:11`,
      license_key: 'AHA111-K92M-X4LP',
      device_id: 'WIN-4B7C192399AA',
      device_name: 'LAPTOP-GURU-02',
      hasil: 'VALID',
    },
    {
      waktu: `${today} 08:14:22`,
      license_key: 'AHA111-K92M-X4LP',
      device_id: 'WIN-9A2F88104B12',
      device_name: 'LAB-MATEMATIKA-01',
      hasil: 'VALID',
    },
    {
      waktu: `${today} 07:45:03`,
      license_key: 'AHA116-Q77N-R2VX',
      device_id: 'WIN-110D442A8E31',
      device_name: 'PC-TUTOR-01',
      hasil: 'VALID',
    },
    {
      waktu: `${today} 07:12:40`,
      license_key: 'AHA116-Z84P-L5CJ',
      device_id: 'WIN-778E001F4D20',
      device_name: 'PC-RUMAH',
      hasil: 'BLOCKED',
    },
    {
      waktu: `${monthStr(1)} 10:20:00`,
      license_key: 'AHA111-K92M-X4LP',
      device_id: 'WIN-9A2F88104B12',
      device_name: 'LAB-MATEMATIKA-01',
      hasil: 'VALID',
    },
    {
      waktu: `${monthStr(1)} 14:10:00`,
      license_key: 'AHA116-Q77N-R2VX',
      device_id: 'WIN-110D442A8E31',
      device_name: 'PC-TUTOR-01',
      hasil: 'VALID',
    },
    {
      waktu: `${monthStr(2)} 11:05:00`,
      license_key: 'AHA111-K92M-X4LP',
      device_id: 'WIN-EXTRA-999',
      device_name: 'PC-TAMU',
      hasil: 'LIMIT_REACHED',
    },
  ];

  const usageHistory: LicenseUsageHistoryEntry[] = [
    {
      waktu: `${today} 09:05:11`,
      license_key: 'AHA111-K92M-X4LP',
      nama_klien: 'SMA Negeri 1 Nusantara',
      kode_modul: 'AHA111',
      status_penggunaan: 'SUDAH DIGUNAKAN',
      device_id: 'WIN-4B7C192399AA',
      device_name: 'LAPTOP-GURU-02',
      slot_digunakan: 'Slot 2',
      keterangan: 'Validasi harian berhasil (berlaku hari ini)',
    },
    {
      waktu: `${today} 08:14:22`,
      license_key: 'AHA111-K92M-X4LP',
      nama_klien: 'SMA Negeri 1 Nusantara',
      kode_modul: 'AHA111',
      status_penggunaan: 'SUDAH DIGUNAKAN',
      device_id: 'WIN-9A2F88104B12',
      device_name: 'LAB-MATEMATIKA-01',
      slot_digunakan: 'Slot 1',
      keterangan: 'Validasi harian berhasil (berlaku hari ini)',
    },
    {
      waktu: `${today} 07:45:03`,
      license_key: 'AHA116-Q77N-R2VX',
      nama_klien: 'Bimbel Cerdas Mandiri',
      kode_modul: 'AHA116',
      status_penggunaan: 'SUDAH DIGUNAKAN',
      device_id: 'WIN-110D442A8E31',
      device_name: 'PC-TUTOR-01',
      slot_digunakan: 'Slot 1',
      keterangan: 'Aktivasi perdana Slot 1',
    },
    {
      waktu: `${today} 07:12:40`,
      license_key: 'AHA116-Z84P-L5CJ',
      nama_klien: 'Privat Matematika Budi',
      kode_modul: 'AHA116',
      status_penggunaan: 'DIBLOKIR',
      device_id: 'WIN-778E001F4D20',
      device_name: 'PC-RUMAH',
      slot_digunakan: 'Slot 1',
      keterangan: 'Status lisensi nonaktif',
    },
  ];

  const users: DemoUserRecord[] = [
    { username: 'superadmin', password: 'super123', role: 'Super Admin' },
    { username: 'admin', password: 'admin123', role: 'Admin' },
  ];

  const settings: AppSettings = {
    default_validity_days: '365',
    spreadsheet_url: DEFAULT_SPREADSHEET_URL,
    role_permissions: sanitizeRolePermissions(DEFAULT_ROLE_PERMISSIONS),
  };

  saveDemoStore({ licenses, logs, usageHistory, users, settings });
  return { licenses, logs, usageHistory, users, settings };
}

export function resetDemoDatabase() {
  return seedDemoData();
}

function getDemoStore() {
  try {
    const idbLicenses = readSnapshot<Partial<LicenseItem>[]>('licenses');
    const idbLogs = readSnapshot<ActivityLog[]>('logs');
    const idbHist = readSnapshot<LicenseUsageHistoryEntry[]>('usageHistory');
    const idbUsers = readSnapshot<DemoUserRecord[]>('users');
    const idbSettings = readSnapshot<AppSettings>('settings');

    if (idbLicenses && idbLogs && idbUsers && idbSettings) {
      return {
        licenses: idbLicenses.map(normalizeLicenseItemRecord),
        logs: idbLogs,
        usageHistory: Array.isArray(idbHist) ? idbHist : [],
        users: idbUsers,
        settings: idbSettings,
      };
    }

    const rawL = localStorage.getItem(STORAGE_KEYS.DEMO_LICENSES);
    const rawLogs = localStorage.getItem(STORAGE_KEYS.DEMO_LOGS);
    const rawHist = localStorage.getItem(STORAGE_KEYS.DEMO_USAGE_HISTORY);
    const rawUsers = localStorage.getItem(STORAGE_KEYS.DEMO_USERS);
    const rawSettings = localStorage.getItem(STORAGE_KEYS.DEMO_SETTINGS);
    if (!rawL || !rawLogs || !rawUsers || !rawSettings) return seedDemoData();
    const parsedLicenses = (JSON.parse(rawL) as Partial<LicenseItem>[]).map(normalizeLicenseItemRecord);
    const parsedUsageHistory = rawHist ? (JSON.parse(rawHist) as LicenseUsageHistoryEntry[]) : [];
    const hydratedStore = {
      licenses: parsedLicenses,
      logs: JSON.parse(rawLogs) as ActivityLog[],
      usageHistory: parsedUsageHistory,
      users: JSON.parse(rawUsers) as DemoUserRecord[],
      settings: JSON.parse(rawSettings) as AppSettings,
    };
    writeSnapshot('licenses', hydratedStore.licenses);
    writeSnapshot('logs', hydratedStore.logs);
    writeSnapshot('usageHistory', hydratedStore.usageHistory);
    writeSnapshot('users', hydratedStore.users);
    writeSnapshot('settings', hydratedStore.settings);
    return hydratedStore;
  } catch {
    return seedDemoData();
  }
}

function saveDemoStore(data: {
  licenses: LicenseItem[];
  logs: ActivityLog[];
  usageHistory?: LicenseUsageHistoryEntry[];
  users: DemoUserRecord[];
  settings: AppSettings;
}): void {
  const slicedLogs = data.logs.slice(0, 500);
  const slicedHist = data.usageHistory ? data.usageHistory.slice(0, 1000) : undefined;

  writeSnapshot('licenses', data.licenses);
  writeSnapshot('logs', slicedLogs);
  if (slicedHist) {
    writeSnapshot('usageHistory', slicedHist);
  }
  writeSnapshot('users', data.users);
  writeSnapshot('settings', data.settings);

  // Mirror ringan ke localStorage sebagai cadangan sinkron (aman jika kuota penuh)
  try {
    localStorage.setItem(STORAGE_KEYS.DEMO_LICENSES, JSON.stringify(data.licenses));
    localStorage.setItem(STORAGE_KEYS.DEMO_LOGS, JSON.stringify(slicedLogs.slice(0, 200)));
    if (slicedHist) {
      localStorage.setItem(STORAGE_KEYS.DEMO_USAGE_HISTORY, JSON.stringify(slicedHist.slice(0, 300)));
    }
    localStorage.setItem(STORAGE_KEYS.DEMO_USERS, JSON.stringify(data.users));
    localStorage.setItem(STORAGE_KEYS.DEMO_SETTINGS, JSON.stringify(data.settings));
  } catch {
    // Abaikan QuotaExceededError karena seluruh data sudah tersimpan di IndexedDB
  }
}

/**
 * Baca snapshot lokal langsung dari IndexedDB untuk render instan saat aplikasi dibuka
 * maupun saat bekerja offline sebelum koneksi Google Sheets tersedia.
 */
export async function loadLocalCachedDashboardData(
  actorRole: UserRole
): Promise<{ dashboard: DashboardData; orders: PurchaseOrder[] } | null> {
  await hydrateLocalIndexedDb();
  const licenses = readSnapshot<Partial<LicenseItem>[]>('licenses');
  const logs = readSnapshot<ActivityLog[]>('logs');
  const usageHistory = readSnapshot<LicenseUsageHistoryEntry[]>('usageHistory');
  const users = readSnapshot<DemoUserRecord[]>('users');
  const settings = readSnapshot<AppSettings>('settings');
  const cachedOrders = readSnapshot<Partial<PurchaseOrder>[]>('orders');

  if (!licenses && !logs && !cachedOrders) return null;

  const rolePermissions = settings?.role_permissions
    ? sanitizeRolePermissions(settings.role_permissions)
    : getSavedRolePermissions();

  return {
    dashboard: {
      licenses: (licenses || []).map(normalizeLicenseItemRecord),
      logs: logs || [],
      usageHistory: usageHistory || [],
      users:
        actorRole === 'Super Admin' && Array.isArray(users)
          ? users.map(({ username, role }) => ({ username, role }))
          : [],
      settings: {
        default_validity_days: settings?.default_validity_days ?? '365',
        spreadsheet_url: settings?.spreadsheet_url || getSavedSpreadsheetUrl(),
        role_permissions: rolePermissions,
      },
    },
    orders: Array.isArray(cachedOrders) ? cachedOrders.map(normalizeOrderRecord) : [],
  };
}

export function saveDashboardSnapshotToIndexedDb(snapshot: {
  licenses: LicenseItem[];
  logs: ActivityLog[];
  usageHistory?: LicenseUsageHistoryEntry[];
  orders?: PurchaseOrder[];
  settings?: AppSettings;
}): void {
  writeSnapshot('licenses', snapshot.licenses);
  writeSnapshot('logs', snapshot.logs.slice(0, 500));
  if (snapshot.usageHistory) {
    writeSnapshot('usageHistory', snapshot.usageHistory.slice(0, 1000));
  }
  if (snapshot.orders) {
    writeSnapshot('orders', snapshot.orders);
  }
  if (snapshot.settings) {
    writeSnapshot('settings', snapshot.settings);
  }
}

export function enqueueBackgroundPushSync(): void {
  enqueueSyncTask('push_snapshot', 'push_snapshot');
}

export function normalizeInputUrl(raw: string): string {
  let s = String(raw || '').trim();
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) {
    s = 'https://' + s;
  }
  return s;
}

export function isShortlinkUrl(url: string): boolean {
  if (!url) return false;
  const s = url.toLowerCase().trim();
  const shortDomains = [
    's.id/',
    'bit.ly/',
    'tinyurl.com/',
    'cutt.ly/',
    't.co/',
    'shorturl.at/',
    'is.gd/',
    'linkr.bio/',
    'rebrand.ly/',
    'bl.ink/',
    'v.gd/',
    'rb.gy/',
  ];
  if (shortDomains.some((d) => s.includes(d))) return true;
  if (
    !s.includes('docs.google.com') &&
    !s.includes('script.google.com') &&
    !s.includes('googleusercontent.com')
  ) {
    return true;
  }
  return false;
}

export async function resolveShortlinkUrl(inputUrl: string): Promise<{
  originalUrl: string;
  resolvedUrl: string;
  isShortlink: boolean;
  spreadsheetId?: string | null;
  isGas?: boolean;
  isSheet?: boolean;
}> {
  const clean = normalizeInputUrl(inputUrl);
  if (!clean) {
    return { originalUrl: '', resolvedUrl: '', isShortlink: false };
  }

  // 1. Coba melalui backend endpoint /api/resolve-url
  try {
    const res = await fetch(`/api/resolve-url?url=${encodeURIComponent(clean)}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const data = (await res.json()) as {
        success?: boolean;
        resolvedUrl?: string;
        isShortlink?: boolean;
        spreadsheetId?: string;
        isGas?: boolean;
        isSheet?: boolean;
      };
      if (data && data.resolvedUrl) {
        return {
          originalUrl: clean,
          resolvedUrl: data.resolvedUrl,
          isShortlink: Boolean(data.isShortlink),
          spreadsheetId: data.spreadsheetId,
          isGas: data.isGas,
          isSheet: data.isSheet,
        };
      }
    }
  } catch {
    // Fallback jika API proxy belum merespon
  }

  const matchId = clean.match(/\/d\/([a-zA-Z0-9-_]+)/);
  return {
    originalUrl: clean,
    resolvedUrl: clean,
    isShortlink: isShortlinkUrl(clean),
    spreadsheetId: matchId ? matchId[1] : null,
    isGas: clean.includes('script.google.com') || clean.includes('/exec'),
    isSheet: clean.includes('docs.google.com/spreadsheets') || Boolean(matchId),
  };
}

export async function postToGas<T>(gasUrl: string, payload: Record<string, unknown>): Promise<T> {
  let targetUrl = normalizeInputUrl(gasUrl);
  if (!targetUrl) {
    throw new Error('URL Web App Google Apps Script tidak valid. Pastikan diawali https://');
  }

  // Jika input adalah pemendek link (misal s.id/xyz), urai terlebih dahulu agar POST tidak berubah jadi GET oleh redirect 302
  if (isShortlinkUrl(targetUrl)) {
    try {
      const resolved = await resolveShortlinkUrl(targetUrl);
      if (resolved.resolvedUrl && /^https?:\/\//i.test(resolved.resolvedUrl)) {
        targetUrl = resolved.resolvedUrl;
      }
    } catch {
      // Tetap lanjutkan dengan targetUrl asli
    }
  }

  // Pastikan setiap permintaan GAS selalu menyertakan spreadsheet_url yang aktif
  const effectivePayload: Record<string, unknown> = {
    ...(payload || {}),
  };
  if (!effectivePayload.spreadsheet_url || !String(effectivePayload.spreadsheet_url).trim()) {
    effectivePayload.spreadsheet_url = getSavedSpreadsheetUrl();
  }

  // Jika payload memiliki spreadsheet_url yang merupakan shortlink, urai ke link asli Google Sheets
  if (effectivePayload.spreadsheet_url) {
    const rawSheet = String(effectivePayload.spreadsheet_url).trim();
    if (isShortlinkUrl(rawSheet)) {
      try {
        const resolvedSheet = await resolveShortlinkUrl(rawSheet);
        if (resolvedSheet.resolvedUrl) {
          effectivePayload.spreadsheet_url = resolvedSheet.resolvedUrl;
        }
      } catch {
        // Lanjutkan
      }
    }
  }

  const response = await fetch(targetUrl, {
    method: 'POST',
    mode: 'cors',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(effectivePayload),
  });

  if (!response.ok) {
    throw new Error(`Gagal menghubungi server Apps Script (HTTP ${response.status})`);
  }

  const text = await response.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(
      'Respon bukan JSON valid. Pastikan Web App di-deploy dengan akses "Anyone" (Siapa saja).'
    );
  }
}

export async function loginAdmin(
  mode: 'gas' | 'demo',
  gasUrl: string,
  username: string,
  password: string
): Promise<{ success: boolean; username?: string; role?: UserRole; message: string }> {
  const u = username.trim();
  const p = password.trim();

  if (mode === 'demo') {
    const store = getDemoStore();
    const matched = store.users.find((usr) => usr.username === u && usr.password === p);
    if (matched) {
      return {
        success: true,
        username: matched.username,
        role: matched.role,
        message: `Login berhasil sebagai ${matched.role}.`,
      };
    }
    return {
      success: false,
      message: 'Username atau password tidak sesuai.',
    };
  }

  const res = await postToGas<{
    success: boolean;
    username?: string;
    role?: UserRole;
    message: string;
  }>(gasUrl, {
    action: 'login',
    username: u,
    password: p,
    spreadsheet_url: getSavedSpreadsheetUrl(),
  });

  if (
    !res.success &&
    (res.message || '').toLowerCase().includes('getsheetbyname')
  ) {
    return {
      success: false,
      message:
        'Server Apps Script belum terhubung ke Google Spreadsheet (Code.gs perlu diperbarui). Gunakan tombol "Masuk Lokal" sebagai Super Admin, salin Code.gs terbaru di menu Database, lalu Deploy New Version di Google Apps Script.',
    };
  }

  return res;
}

export async function checkDatabaseConnection(
  gasUrl: string,
  spreadsheetUrl?: string
): Promise<{
  status: 'connected' | 'error' | 'demo';
  message: string;
  spreadsheetName?: string;
  scriptVersion?: string;
  appVersion?: string;
}> {
  const trimmedGas = gasUrl.trim();
  if (!trimmedGas) {
    return {
      status: 'demo',
      message: 'Menggunakan Mode Demo Lokal (URL Web App Apps Script kosong).',
    };
  }

  try {
    const pingRes = await postToGas<{
      success: boolean;
      status?: string;
      version?: string;
      script_version?: string;
      app_version?: string;
      spreadsheet_name?: string;
      message?: string;
    }>(trimmedGas, {
      action: 'ping',
      spreadsheet_url: spreadsheetUrl || getSavedSpreadsheetUrl(),
    });

    if (pingRes.success) {
      saveServerDbConnectedFlag(true);
      return {
        status: 'connected',
        spreadsheetName: pingRes.spreadsheet_name,
        scriptVersion: pingRes.script_version || pingRes.version,
        appVersion: pingRes.app_version,
        message: pingRes.spreadsheet_name
          ? `Terhubung ke Google Sheets "${pingRes.spreadsheet_name}".`
          : pingRes.message || 'Terhubung ke Google Apps Script & Google Sheets.',
      };
    }

    // Fallback aman untuk deployment Code.gs versi sebelumnya yang belum memiliki endpoint ping
    if (
      pingRes.status === 'ERROR' &&
      (pingRes.message || '').toLowerCase().includes('action tidak valid')
    ) {
      const probe = await postToGas<{
        success: boolean;
        message?: string;
      }>(trimmedGas, {
        action: 'login',
        username: '__health_check__',
        password: '__health_check__',
        spreadsheet_url: spreadsheetUrl || getSavedSpreadsheetUrl(),
      });

      if (probe && (probe.message || '').toLowerCase().includes('getsheetbyname')) {
        saveServerDbConnectedFlag(false);
        return {
          status: 'error',
          message:
            'Web App Apps Script aktif, tetapi Spreadsheet belum terikat (getSheetByName null). Gunakan Masuk Lokal, salin Code.gs terbaru di menu Database, lalu Deploy versi baru.',
        };
      }

      if (probe && typeof probe.success === 'boolean') {
        saveServerDbConnectedFlag(true);
        return {
          status: 'connected',
          message: 'Terhubung ke Web App Google Apps Script & Database Google Sheets.',
        };
      }
    }

    saveServerDbConnectedFlag(false);
    if ((pingRes.message || '').toLowerCase().includes('getsheetbyname')) {
      return {
        status: 'error',
        message:
          'Web App Apps Script aktif, tetapi Spreadsheet belum terikat (getSheetByName null). Gunakan Masuk Lokal, salin Code.gs terbaru di menu Database, lalu Deploy versi baru.',
      };
    }

    return {
      status: 'error',
      message: pingRes.message || 'Gagal memverifikasi database Google Sheets.',
    };
  } catch (err) {
    saveServerDbConnectedFlag(false);
    return {
      status: 'error',
      message:
        err instanceof Error
          ? err.message
          : 'Tidak dapat terhubung ke Web App Google Apps Script.',
    };
  }
}

export async function bootstrapServerDatabaseConnection(): Promise<{
  gasUrl: string;
  spreadsheetUrl: string;
  status: 'connected' | 'error' | 'demo';
  message: string;
  serverPreconnected: boolean;
}> {
  let serverGas = DEFAULT_GAS_URL;
  let serverSheet = DEFAULT_SPREADSHEET_URL;
  let serverPreconnected = true;

  try {
    const resp = await fetch('/api/server-config', { cache: 'no-store' });
    const contentType = resp.headers.get('content-type') || '';
    if (resp.ok && contentType.includes('application/json')) {
      const cfg = (await resp.json()) as {
        gasUrl?: string;
        spreadsheetUrl?: string;
        preconnected?: boolean;
      };
      if (cfg.gasUrl) serverGas = cfg.gasUrl;
      if (cfg.spreadsheetUrl) serverSheet = cfg.spreadsheetUrl;
      serverPreconnected = cfg.preconnected !== false;
    }
  } catch {
    // Tetap gunakan default koneksi bawaan aplikasi
  }

  let effectiveGas = getSavedGasUrl().trim();
  let effectiveSheet = getSavedSpreadsheetUrl().trim() || serverSheet;

  if (!isExplicitDemoMode() && serverPreconnected && !effectiveGas) {
    effectiveGas = serverGas;
    effectiveSheet = serverSheet;
    saveGasUrl(effectiveGas);
    saveSpreadsheetUrl(effectiveSheet);
  }

  const check = await checkDatabaseConnection(effectiveGas, effectiveSheet);
  return {
    gasUrl: effectiveGas,
    spreadsheetUrl: effectiveSheet,
    status: check.status,
    message: check.message,
    serverPreconnected: serverPreconnected && check.status === 'connected',
  };
}

export async function fetchDashboardData(
  mode: 'gas' | 'demo',
  gasUrl: string,
  actorUsername: string,
  actorRole: UserRole
): Promise<DashboardData> {
  if (mode === 'demo') {
    const store = getDemoStore();
    const rolePermissions = store.settings.role_permissions
      ? sanitizeRolePermissions(store.settings.role_permissions)
      : getSavedRolePermissions();
    return {
      licenses: store.licenses,
      logs: store.logs,
      usageHistory: store.usageHistory || [],
      users: actorRole === 'Super Admin' ? store.users.map(({ username, role }) => ({ username, role })) : [],
      settings: {
        ...store.settings,
        spreadsheet_url: getSavedSpreadsheetUrl(),
        role_permissions: rolePermissions,
      },
    };
  }

  const res = await postToGas<{
    success: boolean;
    licenses?: LicenseItem[];
    logs?: ActivityLog[];
    usage_history?: LicenseUsageHistoryEntry[];
    users?: AppUser[];
    settings?: AppSettings & { role_permissions?: string | RolePermissionsMap };
    message?: string;
  }>(gasUrl, {
    action: 'get_dashboard',
    actor_username: actorUsername,
    spreadsheet_url: getSavedSpreadsheetUrl(),
  });

  if (!res.success) {
    throw new Error(res.message || 'Gagal mengambil data dari Google Sheets.');
  }

  if (res.settings?.spreadsheet_url) {
    saveSpreadsheetUrl(res.settings.spreadsheet_url);
  }

  let parsedPerms: RolePermissionsMap = getSavedRolePermissions();
  const rawPerms = res.settings?.role_permissions;
  if (typeof rawPerms === 'string' && rawPerms.trim()) {
    try {
      parsedPerms = saveRolePermissionsLocal(JSON.parse(rawPerms) as Partial<RolePermissionsMap>);
    } catch {
      // Pertahankan cache lokal jika JSON gagal diparse
    }
  } else if (rawPerms && typeof rawPerms === 'object') {
    parsedPerms = saveRolePermissionsLocal(rawPerms);
  }

  const normalizedLicenses = (res.licenses || []).map(normalizeLicenseItemRecord);

  // Simpan salinan lokal terbaru agar siap dipakai saat Tarik Data / Mode Lokal
  const currentDemo = getDemoStore();
  saveDemoStore({
    licenses: normalizedLicenses,
    logs: res.logs || [],
    usageHistory: res.usage_history || currentDemo.usageHistory || [],
    users: currentDemo.users,
    settings: {
      default_validity_days: res.settings?.default_validity_days ?? '365',
      spreadsheet_url: res.settings?.spreadsheet_url || getSavedSpreadsheetUrl(),
      role_permissions: parsedPerms,
    },
  });
  saveServerDbConnectedFlag(true);
  saveLastSyncTimestamp();

  return {
    licenses: normalizedLicenses,
    logs: res.logs || [],
    usageHistory: res.usage_history || [],
    users: actorRole === 'Super Admin' ? res.users || [] : [],
    settings: {
      default_validity_days: res.settings?.default_validity_days ?? '365',
      spreadsheet_url: res.settings?.spreadsheet_url || getSavedSpreadsheetUrl(),
      role_permissions: parsedPerms,
    },
  };
}

export async function pullDataFromDatabase(
  gasUrl: string,
  spreadsheetUrl?: string,
  actorUsername = '',
  actorRole: UserRole = 'Admin'
): Promise<{
  success: boolean;
  message: string;
  data?: DashboardData;
  syncedAt: string;
}> {
  const targetGas = gasUrl.trim() || DEFAULT_GAS_URL;
  const targetSheet = spreadsheetUrl?.trim() || getSavedSpreadsheetUrl();
  saveSpreadsheetUrl(targetSheet);

  const res = await postToGas<{
    success: boolean;
    licenses?: LicenseItem[];
    logs?: ActivityLog[];
    usage_history?: LicenseUsageHistoryEntry[];
    users?: AppUser[];
    settings?: AppSettings & { role_permissions?: string | RolePermissionsMap };
    message?: string;
  }>(targetGas, {
    action: 'get_dashboard',
    actor_username: actorUsername,
    spreadsheet_url: targetSheet,
  });

  if (!res.success) {
    throw new Error(res.message || 'Gagal menarik data dari database Google Sheets.');
  }

  let parsedPerms: RolePermissionsMap = getSavedRolePermissions();
  const rawPerms = res.settings?.role_permissions;
  if (typeof rawPerms === 'string' && rawPerms.trim()) {
    try {
      parsedPerms = saveRolePermissionsLocal(JSON.parse(rawPerms) as Partial<RolePermissionsMap>);
    } catch {
      // Abaikan JSON tidak valid
    }
  } else if (rawPerms && typeof rawPerms === 'object') {
    parsedPerms = saveRolePermissionsLocal(rawPerms);
  }

  const normalizedLicenses = (res.licenses || []).map(normalizeLicenseItemRecord);

  const store = getDemoStore();
  const nextSettings: AppSettings = {
    default_validity_days: res.settings?.default_validity_days ?? store.settings.default_validity_days ?? '365',
    spreadsheet_url: res.settings?.spreadsheet_url || targetSheet,
    role_permissions: parsedPerms,
  };

  saveDemoStore({
    licenses: normalizedLicenses,
    logs: res.logs || [],
    usageHistory: res.usage_history || store.usageHistory || [],
    users: store.users,
    settings: nextSettings,
  });
  saveServerDbConnectedFlag(true);
  const syncedAt = saveLastSyncTimestamp();

  return {
    success: true,
    syncedAt,
    message: `Berhasil menarik ${normalizedLicenses.length} lisensi & ${(res.logs || []).length} log dari database.`,
    data: {
      licenses: normalizedLicenses,
      logs: res.logs || [],
      usageHistory: res.usage_history || [],
      users: actorRole === 'Super Admin' ? res.users || [] : [],
      settings: nextSettings,
    },
  };
}

export async function pushDataToDatabase(
  gasUrl: string,
  spreadsheetUrl?: string,
  snapshot?: {
    licenses?: LicenseItem[];
    logs?: ActivityLog[];
    usageHistory?: LicenseUsageHistoryEntry[];
    users?: AppUser[];
    settings?: AppSettings;
    actorUsername?: string;
    replaceLicenses?: boolean;
    replaceUsageHistory?: boolean;
  }
): Promise<{ success: boolean; message: string; syncedAt: string }> {
  const targetGas = gasUrl.trim() || DEFAULT_GAS_URL;
  const targetSheet = spreadsheetUrl?.trim() || getSavedSpreadsheetUrl();
  const store = getDemoStore();

  const licensesToPush = snapshot?.licenses ?? store.licenses;
  const serializedLicenses = licensesToPush.map((lic) => ({
    license_key: String(lic.license_key || '').trim().toUpperCase(),
    nama_klien: String(lic.nama_klien || '').trim(),
    status: lic.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
    expired_date: String(lic.expired_date || '').trim(),
    slot_1_id: String(lic.slot_1_id || '').trim(),
    slot_1_info: String(lic.slot_1_info || '').trim(),
    slot_2_id: String(lic.slot_2_id || '').trim(),
    slot_2_info: String(lic.slot_2_info || '').trim(),
    last_seen: String(lic.last_seen || '').trim(),
    allowed_labs: serializeAllowedLabs(lic.allowed_labs),
    kode_modul: String(lic.kode_modul || extractModuleCodeFromKey(lic.license_key)).trim().toUpperCase(),
    max_slots: getLicenseMaxSlots(lic),
    extra_slots: Array.isArray(lic.extra_slots) ? lic.extra_slots : [],
    email_klien: String(lic.email_klien || '').trim(),
    no_whatsapp: normalizeWhatsappNumber(lic.no_whatsapp),
    last_reminder_at: String(lic.last_reminder_at || '').trim(),
  }));

  const logsToPush = snapshot?.logs ?? store.logs;
  const serializedLogs = logsToPush.slice(0, 200).map((lg) => ({
    waktu: String(lg.waktu || '').trim(),
    license_key: String(lg.license_key || '').trim().toUpperCase(),
    device_id: String(lg.device_id || '').trim(),
    device_name: String(lg.device_name || '').trim(),
    hasil: String(lg.hasil || '').trim(),
  }));

  const usageHistoryToPush = snapshot?.usageHistory ?? store.usageHistory ?? [];
  const serializedUsageHistory = usageHistoryToPush.slice(0, 300).map((uh) => ({
    waktu: String(uh.waktu || '').trim(),
    license_key: String(uh.license_key || '').trim().toUpperCase(),
    nama_klien: String(uh.nama_klien || '').trim(),
    kode_modul: String(uh.kode_modul || '').trim().toUpperCase(),
    status_penggunaan: String(uh.status_penggunaan || '').trim(),
    device_id: String(uh.device_id || '').trim(),
    device_name: String(uh.device_name || '').trim(),
    slot_digunakan: String(uh.slot_digunakan || '-').trim(),
    keterangan: String(uh.keterangan || '').trim(),
  }));

  const demoPassMap = new Map(
    store.users.map((u) => [u.username.trim().toLowerCase(), u.password])
  );
  const baseUsers = snapshot?.users && snapshot.users.length > 0 ? snapshot.users : store.users;
  const serializedUsers = baseUsers.map((u) => ({
    username: u.username.trim(),
    role: u.role,
    password:
      'password' in u && typeof u.password === 'string' && u.password.trim()
        ? u.password.trim()
        : demoPassMap.get(u.username.trim().toLowerCase()) || '',
  }));

  const settingsToPush = snapshot?.settings ?? store.settings;
  const rolePerms = settingsToPush.role_permissions || getSavedRolePermissions();

  let res: {
    success: boolean;
    status?: string;
    message?: string;
  };
  try {
    res = await postToGas<{
      success: boolean;
      status?: string;
      message?: string;
    }>(targetGas, {
      action: 'sync_push',
      actor_username: snapshot?.actorUsername || '',
      spreadsheet_url: targetSheet,
      replace_licenses: Boolean(snapshot?.replaceLicenses),
      replace_usage_history: Boolean(snapshot?.replaceUsageHistory),
      licenses: serializedLicenses,
      logs: serializedLogs,
      usage_history: serializedUsageHistory,
      users: serializedUsers,
      settings: {
        default_validity_days: settingsToPush.default_validity_days ?? '365',
        spreadsheet_url: targetSheet,
        role_permissions: JSON.stringify(rolePerms),
      },
    });
  } catch (err) {
    // Simpan snapshot di IndexedDB dan masukkan antrian sinkronisasi otomatis saat kembali online
    writeSnapshot('licenses', licensesToPush);
    writeSnapshot('logs', logsToPush.slice(0, 500));
    if (snapshot?.usageHistory) {
      writeSnapshot('usageHistory', snapshot.usageHistory.slice(0, 1000));
    }
    enqueueSyncTask('push_snapshot', 'push_snapshot');
    throw err;
  }

  if (!res.success) {
    // Fallback jika Code.gs versi lama belum memiliki action sync_push
    if (
      res.status === 'ERROR' &&
      (res.message || '').toLowerCase().includes('action tidak valid')
    ) {
      await syncDatabaseStructure(targetGas, targetSheet);
      const syncedAt = saveLastSyncTimestamp();
      return {
        success: true,
        syncedAt,
        message:
          'Struktur database diselaraskan. Perbarui & Deploy Code.gs v1.8.0 agar fitur sync_push penuh aktif.',
      };
    }
    throw new Error(res.message || 'Gagal mengirim data ke database Google Sheets.');
  }

  saveServerDbConnectedFlag(true);
  const syncedAt = saveLastSyncTimestamp();
  return {
    success: true,
    syncedAt,
    message:
      res.message || `Berhasil mengirim ${serializedLicenses.length} lisensi ke database.`,
  };
}

export async function addLicense(
  mode: 'gas' | 'demo',
  gasUrl: string,
  payload: {
    license_key: string;
    nama_klien: string;
    expired_date: string;
    allowed_labs?: LabId[];
    kode_modul?: string;
    nama_modul?: string;
    max_slots?: number;
    email_klien?: string;
    no_whatsapp?: string;
  }
): Promise<{ success: boolean; message: string }> {
  const key = payload.license_key.trim().toUpperCase();
  const nama = payload.nama_klien.trim();
  const expired = payload.expired_date.trim();
  const allowedLabs = normalizeAllowedLabs(payload.allowed_labs);
  const kodeModul = (payload.kode_modul || extractModuleCodeFromKey(key)).trim().toUpperCase();
  const mod = getModuleByCode(kodeModul);
  const namaModul = (payload.nama_modul || mod?.legacyLabel || '').trim();
  const maxSlots = Math.max(2, Number(payload.max_slots || 2) || 2);
  const emailKlien = String(payload.email_klien || '').trim();
  const noWa = normalizeWhatsappNumber(payload.no_whatsapp);

  if (mode === 'demo') {
    const store = getDemoStore();
    if (store.licenses.some((l) => l.license_key.toUpperCase() === key)) {
      return { success: false, message: 'Kode lisensi sudah terdaftar.' };
    }
    const item: LicenseItem = {
      license_key: key,
      nama_klien: nama,
      status: 'Aktif',
      expired_date: expired,
      slot_1_id: '',
      slot_1_info: '',
      slot_2_id: '',
      slot_2_info: '',
      last_seen: '',
      allowed_labs: allowedLabs,
      kode_modul: kodeModul,
      nama_modul: namaModul,
      max_slots: maxSlots,
      extra_slots: [],
      email_klien: emailKlien,
      no_whatsapp: noWa,
      last_reminder_at: '',
    };
    store.licenses.unshift(item);
    saveDemoStore(store);
    return { success: true, message: 'Lisensi berhasil ditambahkan.' };
  }

  return postToGas(gasUrl, {
    action: 'add_license',
    license_key: key,
    nama_klien: nama,
    expired_date: expired,
    allowed_labs: serializeAllowedLabs(allowedLabs),
    kode_modul: kodeModul,
    nama_modul: namaModul,
    max_slots: maxSlots,
    ...(emailKlien ? { email_klien: emailKlien } : {}),
    ...(noWa ? { no_whatsapp: noWa } : {}),
  });
}

export interface BulkCreateLicenseInput {
  license_key: string;
  nama_klien: string;
  status: 'Aktif' | 'Nonaktif';
  expired_date: string;
  allowed_labs?: LabId[];
  kode_modul?: string;
  nama_modul?: string;
}

export async function bulkCreateLicenses(
  mode: 'gas' | 'demo',
  gasUrl: string,
  items: BulkCreateLicenseInput[]
): Promise<{
  success: boolean;
  added_count: number;
  skipped_duplicates: string[];
  message: string;
}> {
  const capped = items.slice(0, 50).map((item) => {
    const key = item.license_key.trim().toUpperCase();
    const kodeModul =
      item.kode_modul !== undefined ? item.kode_modul.trim().toUpperCase() : extractModuleCodeFromKey(key);
    const firstCode = kodeModul.split(',')[0]?.trim();
    const mod = firstCode ? getModuleByCode(firstCode) : undefined;
    const namaModul =
      item.nama_modul !== undefined ? item.nama_modul.trim() : mod?.legacyLabel || '';
    return {
      license_key: key,
      nama_klien: item.nama_klien.trim(),
      status: item.status === 'Nonaktif' ? ('Nonaktif' as const) : ('Aktif' as const),
      expired_date: item.expired_date.trim(),
      allowed_labs: normalizeAllowedLabs(item.allowed_labs),
      kode_modul: kodeModul,
      nama_modul: namaModul,
    };
  });

  if (capped.length === 0) {
    return {
      success: false,
      added_count: 0,
      skipped_duplicates: [],
      message: 'Tidak ada data lisensi valid untuk ditambahkan.',
    };
  }

  if (mode === 'demo') {
    const store = getDemoStore();
    const existingSet = new Set(store.licenses.map((l) => l.license_key.toUpperCase()));
    const skipped: string[] = [];
    const added: LicenseItem[] = [];

    for (const row of capped) {
      if (!row.license_key || !row.nama_klien) continue;
      if (existingSet.has(row.license_key)) {
        skipped.push(row.license_key);
        continue;
      }
      existingSet.add(row.license_key);
      added.push({
        license_key: row.license_key,
        nama_klien: row.nama_klien,
        status: row.status,
        expired_date: row.expired_date,
        slot_1_id: '',
        slot_1_info: '',
        slot_2_id: '',
        slot_2_info: '',
        last_seen: '',
        allowed_labs: row.allowed_labs,
        kode_modul: row.kode_modul,
        nama_modul: row.nama_modul,
      });
    }

    store.licenses = [...added, ...store.licenses];
    saveDemoStore(store);
    const parts = [`${added.length} lisensi berhasil ditambahkan`];
    if (skipped.length > 0) parts.push(`${skipped.length} duplikat dilewati`);
    return {
      success: true,
      added_count: added.length,
      skipped_duplicates: skipped,
      message: `${parts.join(', ')}.`,
    };
  }

  const payloadItems = capped.map((row) => ({
    ...row,
    allowed_labs: serializeAllowedLabs(row.allowed_labs),
  }));

  const res = await postToGas<{
    success: boolean;
    status?: string;
    added_count?: number;
    skipped_duplicates?: string[];
    message?: string;
  }>(gasUrl, {
    action: 'bulk_add_licenses',
    items: payloadItems,
  });

  if (
    !res.success &&
    res.status === 'ERROR' &&
    (res.message || '').toLowerCase().includes('action tidak valid')
  ) {
    let addedCount = 0;
    const skippedDuplicates: string[] = [];
    for (const row of capped) {
      if (!row.license_key || !row.nama_klien) continue;
      const single = await postToGas<{ success: boolean; message: string }>(gasUrl, {
        action: 'add_license',
        license_key: row.license_key,
        nama_klien: row.nama_klien,
        status: row.status,
        expired_date: row.expired_date,
        allowed_labs: serializeAllowedLabs(row.allowed_labs),
      });
      if (single.success) {
        addedCount++;
      } else if ((single.message || '').toLowerCase().includes('sudah terdaftar')) {
        skippedDuplicates.push(row.license_key);
      }
    }
    return {
      success: addedCount > 0 || skippedDuplicates.length > 0,
      added_count: addedCount,
      skipped_duplicates: skippedDuplicates,
      message: `${addedCount} lisensi berhasil ditambahkan${
        skippedDuplicates.length > 0 ? `, ${skippedDuplicates.length} duplikat dilewati` : ''
      }.`,
    };
  }

  return {
    success: Boolean(res.success),
    added_count: res.added_count ?? 0,
    skipped_duplicates: res.skipped_duplicates ?? [],
    message: res.message || 'Impor batch lisensi selesai diproses.',
  };
}

export async function updateLicense(
  mode: 'gas' | 'demo',
  gasUrl: string,
  payload: {
    license_key: string;
    nama_klien: string;
    status: 'Aktif' | 'Nonaktif';
    expired_date: string;
    allowed_labs?: LabId[];
    kode_modul?: string;
    nama_modul?: string;
    max_slots?: number;
    email_klien?: string;
    no_whatsapp?: string;
  }
): Promise<{ success: boolean; message: string }> {
  const key = payload.license_key.trim().toUpperCase();
  const nama = payload.nama_klien.trim();
  const expired = payload.expired_date.trim();
  const allowedLabs =
    payload.allowed_labs !== undefined ? normalizeAllowedLabs(payload.allowed_labs) : undefined;
  const kodeModul =
    payload.kode_modul !== undefined ? payload.kode_modul.trim().toUpperCase() : undefined;
  const namaModul = payload.nama_modul !== undefined ? payload.nama_modul.trim() : undefined;
  const maxSlots =
    payload.max_slots !== undefined ? Math.max(2, Number(payload.max_slots || 2) || 2) : undefined;
  const emailKlien =
    payload.email_klien !== undefined ? payload.email_klien.trim() : undefined;
  const noWa =
    payload.no_whatsapp !== undefined ? normalizeWhatsappNumber(payload.no_whatsapp) : undefined;

  if (mode === 'demo') {
    const store = getDemoStore();
    const target = store.licenses.find((l) => l.license_key === key);
    if (!target) return { success: false, message: 'Lisensi tidak ditemukan.' };
    target.nama_klien = nama;
    target.status = payload.status;
    target.expired_date = expired;
    if (allowedLabs !== undefined) target.allowed_labs = allowedLabs;
    if (kodeModul !== undefined) target.kode_modul = kodeModul;
    if (namaModul !== undefined) target.nama_modul = namaModul;
    if (maxSlots !== undefined) target.max_slots = maxSlots;
    if (emailKlien !== undefined) target.email_klien = emailKlien;
    if (noWa !== undefined) target.no_whatsapp = noWa;
    saveDemoStore(store);
    return { success: true, message: `Lisensi ${key} berhasil diperbarui.` };
  }

  return postToGas(gasUrl, {
    action: 'update_license',
    license_key: key,
    nama_klien: nama,
    status: payload.status,
    expired_date: expired,
    ...(allowedLabs !== undefined ? { allowed_labs: serializeAllowedLabs(allowedLabs) } : {}),
    ...(kodeModul !== undefined ? { kode_modul: kodeModul } : {}),
    ...(namaModul !== undefined ? { nama_modul: namaModul } : {}),
    ...(maxSlots !== undefined ? { max_slots: maxSlots } : {}),
    ...(emailKlien !== undefined ? { email_klien: emailKlien } : {}),
    ...(noWa !== undefined ? { no_whatsapp: noWa } : {}),
  });
}

export async function toggleLicenseLabAccess(
  mode: 'gas' | 'demo',
  gasUrl: string,
  licenseKey: string,
  labId: LabId,
  enabled?: boolean
): Promise<{ success: boolean; allowed_labs?: LabId[]; message: string }> {
  const key = licenseKey.trim().toUpperCase();
  if (mode === 'demo') {
    const store = getDemoStore();
    const target = store.licenses.find((l) => l.license_key.toUpperCase() === key);
    if (!target) return { success: false, message: 'Lisensi tidak ditemukan.' };
    const current = normalizeAllowedLabs(target.allowed_labs);
    const exists = current.includes(labId);
    const nextEnabled = enabled !== undefined ? enabled : !exists;
    let nextLabs = current;
    if (nextEnabled && !exists) {
      nextLabs = [...current, labId];
    } else if (!nextEnabled && exists) {
      nextLabs = current.filter((id) => id !== labId);
    }
    target.allowed_labs = nextLabs;
    saveDemoStore(store);
    return {
      success: true,
      allowed_labs: nextLabs,
      message: `${labId} ${nextEnabled ? 'diaktifkan' : 'dinonaktifkan'} pada ${key}.`,
    };
  }

  return postToGas(gasUrl, {
    action: 'toggle_license_lab',
    license_key: key,
    lab_id: labId,
    ...(enabled !== undefined ? { enabled } : {}),
  });
}

export async function bulkLicensesAction(
  mode: 'gas' | 'demo',
  gasUrl: string,
  licenseKeys: string[],
  operation: 'activate' | 'block' | 'reset_slots' | 'delete'
): Promise<{ success: boolean; message: string }> {
  if (licenseKeys.length === 0) {
    return { success: false, message: 'Pilih minimal 1 lisensi terlebih dahulu.' };
  }

  if (mode === 'demo') {
    const store = getDemoStore();
    const keySet = new Set(licenseKeys.map((k) => k.toUpperCase()));

    if (operation === 'delete') {
      store.licenses = store.licenses.filter((l) => !keySet.has(l.license_key.toUpperCase()));
    } else {
      store.licenses.forEach((l) => {
        if (!keySet.has(l.license_key.toUpperCase())) return;
        if (operation === 'activate') l.status = 'Aktif';
        if (operation === 'block') l.status = 'Nonaktif';
        if (operation === 'reset_slots') {
          l.slot_1_id = '';
          l.slot_1_info = '';
          l.slot_2_id = '';
          l.slot_2_info = '';
          l.extra_slots = [];
        }
      });
    }

    saveDemoStore(store);
    return {
      success: true,
      message: `${licenseKeys.length} lisensi berhasil diproses.`,
    };
  }

  const res = await postToGas<{ success: boolean; message: string }>(gasUrl, {
    action: 'bulk_licenses',
    license_keys: licenseKeys,
    operation,
  });

  if (res.success) {
    const store = getDemoStore();
    const keySet = new Set(licenseKeys.map((k) => k.toUpperCase()));
    if (operation === 'delete') {
      store.licenses = store.licenses.filter((l) => !keySet.has(l.license_key.toUpperCase()));
    } else {
      store.licenses.forEach((l) => {
        if (!keySet.has(l.license_key.toUpperCase())) return;
        if (operation === 'activate') l.status = 'Aktif';
        if (operation === 'block') l.status = 'Nonaktif';
        if (operation === 'reset_slots') {
          l.slot_1_id = '';
          l.slot_1_info = '';
          l.slot_2_id = '';
          l.slot_2_info = '';
          l.extra_slots = [];
        }
      });
    }
    saveDemoStore(store);
  }

  return res;
}

export async function updateLicenseExpiry(
  mode: 'gas' | 'demo',
  gasUrl: string,
  licenseKey: string,
  expiredDate: string
): Promise<{ success: boolean; message: string }> {
  if (mode === 'demo') {
    const store = getDemoStore();
    const target = store.licenses.find((l) => l.license_key === licenseKey);
    if (!target) return { success: false, message: 'Lisensi tidak ditemukan.' };
    target.expired_date = expiredDate.trim();
    saveDemoStore(store);
    return { success: true, message: 'Masa berlaku lisensi berhasil diperbarui.' };
  }

  return postToGas(gasUrl, {
    action: 'update_expiry',
    license_key: licenseKey,
    expired_date: expiredDate.trim(),
  });
}

export async function toggleLicenseStatus(
  mode: 'gas' | 'demo',
  gasUrl: string,
  licenseKey: string
): Promise<{ success: boolean; message: string }> {
  if (mode === 'demo') {
    const store = getDemoStore();
    const target = store.licenses.find((l) => l.license_key === licenseKey);
    if (!target) return { success: false, message: 'Lisensi tidak ditemukan.' };
    target.status = target.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
    saveDemoStore(store);
    return { success: true, message: `Status diubah menjadi ${target.status}` };
  }

  return postToGas(gasUrl, {
    action: 'toggle_status',
    license_key: licenseKey,
  });
}

export async function resetLicenseSlot(
  mode: 'gas' | 'demo',
  gasUrl: string,
  licenseKey: string,
  slot: string
): Promise<{ success: boolean; message: string }> {
  const normSlot = String(slot || 'all').trim().toLowerCase();
  if (mode === 'demo') {
    const store = getDemoStore();
    const target = store.licenses.find((l) => l.license_key === licenseKey);
    if (!target) return { success: false, message: 'Lisensi tidak ditemukan.' };
    if (normSlot === '1' || normSlot === 'all') {
      target.slot_1_id = '';
      target.slot_1_info = '';
    }
    if (normSlot === '2' || normSlot === 'all') {
      target.slot_2_id = '';
      target.slot_2_info = '';
    }
    if (normSlot === 'all') {
      target.extra_slots = [];
    } else {
      const slotNum = Number(normSlot);
      if (Number.isFinite(slotNum) && slotNum >= 3 && Array.isArray(target.extra_slots)) {
        const nextExtra = [...target.extra_slots];
        nextExtra.splice(slotNum - 3, 1);
        target.extra_slots = nextExtra;
      }
    }
    saveDemoStore(store);
    return { success: true, message: 'Slot perangkat berhasil direset.' };
  }

  return postToGas(gasUrl, {
    action: 'reset_slot',
    license_key: licenseKey,
    slot: normSlot,
  });
}

export async function deleteLicense(
  mode: 'gas' | 'demo',
  gasUrl: string,
  licenseKey: string
): Promise<{ success: boolean; message: string }> {
  const keyUpper = licenseKey.trim().toUpperCase();
  if (mode === 'demo') {
    const store = getDemoStore();
    store.licenses = store.licenses.filter((l) => l.license_key.toUpperCase() !== keyUpper);
    saveDemoStore(store);
    return { success: true, message: 'Lisensi berhasil dihapus.' };
  }

  const res = await postToGas<{ success: boolean; message: string }>(gasUrl, {
    action: 'delete_license',
    license_key: keyUpper,
  });

  if (res.success) {
    const store = getDemoStore();
    store.licenses = store.licenses.filter((l) => l.license_key.toUpperCase() !== keyUpper);
    saveDemoStore(store);
  }

  return res;
}

export async function clearActivityLogs(
  mode: 'gas' | 'demo',
  gasUrl: string
): Promise<{ success: boolean; message: string }> {
  if (mode === 'demo') {
    const store = getDemoStore();
    store.logs = [];
    saveDemoStore(store);
    return { success: true, message: 'Seluruh log aktivitas berhasil dihapus.' };
  }

  const res = await postToGas<{ success: boolean; message: string }>(gasUrl, { action: 'clear_logs' });
  if (res.success) {
    const store = getDemoStore();
    store.logs = [];
    saveDemoStore(store);
  }
  return res;
}

export async function deleteActivityLogItem(
  mode: 'gas' | 'demo',
  gasUrl: string,
  log: ActivityLog
): Promise<{ success: boolean; message: string }> {
  if (mode === 'demo') {
    const store = getDemoStore();
    const idx = store.logs.findIndex(
      (l) =>
        l.waktu === log.waktu &&
        l.license_key === log.license_key &&
        l.device_id === log.device_id
    );
    if (idx >= 0) {
      store.logs.splice(idx, 1);
      saveDemoStore(store);
    }
    return { success: true, message: 'Log aktivitas dihapus.' };
  }

  const res = await postToGas<{ success: boolean; message: string }>(gasUrl, {
    action: 'delete_log',
    waktu: log.waktu,
    license_key: log.license_key,
    device_id: log.device_id,
  });
  if (res.success) {
    const store = getDemoStore();
    const idx = store.logs.findIndex(
      (l) =>
        l.waktu === log.waktu &&
        l.license_key === log.license_key &&
        l.device_id === log.device_id
    );
    if (idx >= 0) {
      store.logs.splice(idx, 1);
      saveDemoStore(store);
    }
  }
  return res;
}

export async function clearUsageHistory(
  mode: 'gas' | 'demo',
  gasUrl: string
): Promise<{ success: boolean; message: string }> {
  const store = getDemoStore();
  if (mode === 'demo') {
    store.usageHistory = [];
    saveDemoStore(store);
    return { success: true, message: 'Seluruh histori Log Lisensi berhasil dihapus.' };
  }

  const res = await postToGas<{ success: boolean; message: string }>(gasUrl, {
    action: 'clear_usage_history',
  });
  if (res.success) {
    store.usageHistory = [];
    saveDemoStore(store);
  }
  return res;
}

export async function deleteUsageHistoryItem(
  mode: 'gas' | 'demo',
  gasUrl: string,
  entry: LicenseUsageHistoryEntry
): Promise<{ success: boolean; message: string }> {
  const keyUpper = String(entry.license_key || '').trim().toUpperCase();
  const removeLocal = () => {
    const store = getDemoStore();
    const hist = store.usageHistory || [];
    const idx = hist.findIndex(
      (h) =>
        String(h.license_key || '').trim().toUpperCase() === keyUpper &&
        String(h.waktu || '').trim() === String(entry.waktu || '').trim() &&
        String(h.device_id || '').trim() === String(entry.device_id || '').trim()
    );
    if (idx >= 0) {
      hist.splice(idx, 1);
      store.usageHistory = hist;
      saveDemoStore(store);
    }
  };

  if (mode === 'demo') {
    removeLocal();
    return { success: true, message: 'Baris histori Log Lisensi berhasil dihapus.' };
  }

  const res = await postToGas<{ success: boolean; message: string }>(gasUrl, {
    action: 'delete_usage_history',
    license_key: keyUpper,
    waktu: entry.waktu,
    device_id: entry.device_id,
    delete_all_for_key: false,
  });
  if (res.success) {
    removeLocal();
  }
  return res;
}

export async function deleteUsageHistoryByLicenseKey(
  mode: 'gas' | 'demo',
  gasUrl: string,
  licenseKey: string
): Promise<{ success: boolean; message: string }> {
  const keyUpper = licenseKey.trim().toUpperCase();
  const removeLocalKey = () => {
    const store = getDemoStore();
    store.usageHistory = (store.usageHistory || []).filter(
      (h) => String(h.license_key || '').trim().toUpperCase() !== keyUpper
    );
    saveDemoStore(store);
  };

  if (mode === 'demo') {
    removeLocalKey();
    return { success: true, message: `Histori Log Lisensi untuk ${keyUpper} berhasil dihapus.` };
  }

  const res = await postToGas<{ success: boolean; message: string }>(gasUrl, {
    action: 'delete_usage_history',
    license_key: keyUpper,
    delete_all_for_key: true,
  });
  if (res.success) {
    removeLocalKey();
  }
  return res;
}

export async function addAppUser(
  mode: 'gas' | 'demo',
  gasUrl: string,
  actorUsername: string,
  payload: { username: string; password: string; role: UserRole }
): Promise<{ success: boolean; message: string }> {
  const u = payload.username.trim();
  const p = payload.password.trim();
  const r = payload.role;

  if (mode === 'demo') {
    const store = getDemoStore();
    if (store.users.some((usr) => usr.username.toLowerCase() === u.toLowerCase())) {
      return { success: false, message: 'Username sudah terdaftar.' };
    }
    store.users.push({ username: u, password: p, role: r });
    saveDemoStore(store);
    return { success: true, message: `Pengguna ${u} (${r}) berhasil ditambahkan.` };
  }

  return postToGas(gasUrl, {
    action: 'add_user',
    actor_username: actorUsername,
    username: u,
    password: p,
    role: r,
  });
}

export async function updateAppUserRole(
  mode: 'gas' | 'demo',
  gasUrl: string,
  actorUsername: string,
  targetUsername: string,
  role: UserRole
): Promise<{ success: boolean; message: string }> {
  if (mode === 'demo') {
    const store = getDemoStore();
    const usr = store.users.find((item) => item.username === targetUsername);
    if (!usr) return { success: false, message: 'Pengguna tidak ditemukan.' };
    usr.role = role;
    saveDemoStore(store);
    return { success: true, message: `Role ${targetUsername} diubah menjadi ${role}.` };
  }

  return postToGas(gasUrl, {
    action: 'update_user_role',
    actor_username: actorUsername,
    username: targetUsername,
    role,
  });
}

export async function updateAppUser(
  mode: 'gas' | 'demo',
  gasUrl: string,
  actorUsername: string,
  payload: {
    original_username: string;
    username: string;
    password?: string;
    role: UserRole;
  }
): Promise<{ success: boolean; message: string }> {
  const orig = payload.original_username.trim();
  const nextUsername = payload.username.trim();
  const nextPassword = (payload.password || '').trim();
  const nextRole = payload.role;

  if (!orig || !nextUsername) {
    return { success: false, message: 'Username wajib diisi.' };
  }

  if (mode === 'demo') {
    const store = getDemoStore();
    const target = store.users.find((item) => item.username === orig);
    if (!target) return { success: false, message: 'Pengguna tidak ditemukan.' };

    if (
      nextUsername.toLowerCase() !== orig.toLowerCase() &&
      store.users.some((item) => item.username.toLowerCase() === nextUsername.toLowerCase())
    ) {
      return { success: false, message: 'Username baru sudah digunakan pengguna lain.' };
    }

    if (orig === actorUsername && nextRole !== 'Super Admin') {
      return { success: false, message: 'Tidak dapat menurunkan role akun yang sedang aktif.' };
    }

    target.username = nextUsername;
    if (nextPassword) {
      target.password = nextPassword;
    }
    target.role = nextRole;
    saveDemoStore(store);
    return { success: true, message: `Data pengguna ${nextUsername} berhasil diperbarui.` };
  }

  return postToGas(gasUrl, {
    action: 'update_user',
    actor_username: actorUsername,
    original_username: orig,
    username: nextUsername,
    password: nextPassword,
    role: nextRole,
  });
}

export async function changeOwnPassword(
  mode: 'gas' | 'demo',
  gasUrl: string,
  username: string,
  oldPassword: string,
  newPassword: string
): Promise<{ success: boolean; message: string }> {
  const u = username.trim();
  const oldP = oldPassword.trim();
  const newP = newPassword.trim();

  if (!u || !oldP || !newP) {
    return { success: false, message: 'Username, password lama, dan password baru wajib diisi.' };
  }
  if (newP.length < 4) {
    return { success: false, message: 'Password baru minimal 4 karakter.' };
  }

  if (mode === 'demo') {
    const store = getDemoStore();
    const target = store.users.find((usr) => usr.username === u);
    if (!target) return { success: false, message: 'Akun pengguna tidak ditemukan.' };
    if (target.password !== oldP) {
      return { success: false, message: 'Password lama tidak sesuai.' };
    }
    target.password = newP;
    saveDemoStore(store);
    return { success: true, message: `Password akun ${u} berhasil diperbarui.` };
  }

  return postToGas(gasUrl, {
    action: 'change_own_password',
    username: u,
    old_password: oldP,
    new_password: newP,
  });
}

export async function deleteAppUser(
  mode: 'gas' | 'demo',
  gasUrl: string,
  actorUsername: string,
  targetUsername: string
): Promise<{ success: boolean; message: string }> {
  if (mode === 'demo') {
    const store = getDemoStore();
    if (targetUsername === actorUsername) {
      return { success: false, message: 'Tidak dapat menghapus akun yang sedang aktif.' };
    }
    store.users = store.users.filter((usr) => usr.username !== targetUsername);
    saveDemoStore(store);
    return { success: true, message: `Pengguna ${targetUsername} berhasil dihapus.` };
  }

  return postToGas(gasUrl, {
    action: 'delete_user',
    actor_username: actorUsername,
    username: targetUsername,
  });
}

export async function saveValiditySettings(
  mode: 'gas' | 'demo',
  gasUrl: string,
  actorUsername: string,
  defaultValidityDays: string,
  spreadsheetUrl?: string,
  rolePermissions?: RolePermissionsMap
): Promise<{ success: boolean; message: string }> {
  if (spreadsheetUrl) {
    saveSpreadsheetUrl(spreadsheetUrl);
  }
  const cleanPerms = rolePermissions ? saveRolePermissionsLocal(rolePermissions) : undefined;

  if (mode === 'demo') {
    const store = getDemoStore();
    store.settings.default_validity_days = defaultValidityDays;
    if (spreadsheetUrl) {
      store.settings.spreadsheet_url = spreadsheetUrl;
    }
    if (cleanPerms) {
      store.settings.role_permissions = cleanPerms;
    }
    saveDemoStore(store);
    return { success: true, message: 'Pengaturan database & masa berlaku lisensi disimpan.' };
  }

  return postToGas(gasUrl, {
    action: 'save_settings',
    actor_username: actorUsername,
    default_validity_days: defaultValidityDays,
    spreadsheet_url: spreadsheetUrl,
    ...(cleanPerms ? { role_permissions: JSON.stringify(cleanPerms) } : {}),
  });
}

export async function saveRolePermissionsSettings(
  mode: 'gas' | 'demo',
  gasUrl: string,
  actorUsername: string,
  rolePermissions: RolePermissionsMap
): Promise<{ success: boolean; message: string; rolePermissions: RolePermissionsMap }> {
  const clean = saveRolePermissionsLocal(rolePermissions);

  const store = getDemoStore();
  store.settings.role_permissions = clean;
  saveDemoStore(store);

  if (mode === 'demo') {
    return {
      success: true,
      message: 'Pengaturan hak akses role berhasil disimpan.',
      rolePermissions: clean,
    };
  }

  const res = await postToGas<{ success: boolean; message: string }>(gasUrl, {
    action: 'save_settings',
    actor_username: actorUsername,
    role_permissions: JSON.stringify(clean),
    spreadsheet_url: getSavedSpreadsheetUrl(),
  });

  if (!res.success) {
    throw new Error(res.message || 'Gagal menyimpan hak akses role ke Google Sheets.');
  }

  return {
    success: true,
    message: 'Hak akses setiap role berhasil disimpan & disinkronkan.',
    rolePermissions: clean,
  };
}

export async function syncDatabaseStructure(
  gasUrl: string,
  spreadsheetUrl?: string
): Promise<{ success: boolean; message: string }> {
  return postToGas(gasUrl, {
    action: 'setup_database',
    spreadsheet_url: spreadsheetUrl || getSavedSpreadsheetUrl(),
  });
}

export async function simulateVerifyApi(
  mode: 'gas' | 'demo',
  gasUrl: string,
  params: { key: string; dev_id: string; dev_name: string; lab?: LabId | ''; module_code?: string; prefix?: string }
): Promise<VerifyResponse> {
  const key = params.key.trim().toUpperCase();
  const devId = params.dev_id.trim();
  const devName = params.dev_name.trim() || 'Perangkat Tidak Dikenal';
  const targetLab = (params.lab || '').trim().toUpperCase() as LabId | '';
  const reqModuleCode = (params.module_code || '').trim().toUpperCase();
  const reqPrefix = (params.prefix || '').trim().toUpperCase();

  if (mode === 'demo') {
    const store = getDemoStore();
    const nowStr = formatNowTimestamp();
    const todayStr = formatTodayDate();
    const lic = store.licenses.find((l) => l.license_key.toUpperCase() === key);

    const recordLog = (hasil: string, statusHist?: string, slotLabel = '-', ket = '') => {
      store.logs.unshift({
        waktu: nowStr,
        license_key: key,
        device_id: devId,
        device_name: devName,
        hasil,
      });
      if (statusHist) {
        store.usageHistory = [
          {
            waktu: nowStr,
            license_key: key,
            nama_klien: lic?.nama_klien || '-',
            kode_modul: lic?.kode_modul || reqModuleCode || '-',
            status_penggunaan: statusHist,
            device_id: devId,
            device_name: devName,
            slot_digunakan: slotLabel,
            keterangan: ket,
          },
          ...(store.usageHistory || []),
        ].slice(0, 300);
      }
      saveDemoStore(store);
    };

    if (!key || !devId) {
      return { status: 'INVALID', message: 'Parameter key dan dev_id wajib diisi' };
    }

    if (!lic) {
      recordLog('INVALID', 'TIDAK VALID', '-', 'Kode lisensi tidak ditemukan');
      return { status: 'INVALID', message: 'Kode lisensi tidak terdaftar' };
    }

    const keyPrefixPart = key.includes('-') ? key.split('-')[0].trim() : '';
    if (reqPrefix && keyPrefixPart && reqPrefix !== keyPrefixPart) {
      recordLog('INVALID_MODULE_PREFIX', 'DITOLAK (PREFIX TIDAK COCOK)', '-', `Prefix ${reqPrefix} tidak sesuai kode`);
      return { status: 'BLOCKED', message: `Prefix kode lisensi (${reqPrefix}) tidak valid.` };
    }

    const licMods = String(lic.kode_modul || '')
      .toUpperCase()
      .split(/[,;|/\s]+/)
      .filter(Boolean);
    if (reqModuleCode && licMods.length > 0 && !licMods.includes(reqModuleCode)) {
      recordLog(
        'INVALID_MODULE_PREFIX',
        'DITOLAK (PREFIX TIDAK COCOK)',
        '-',
        `Lisensi ${lic.kode_modul} dicoba pada file Excel ${reqModuleCode}`
      );
      return {
        status: 'BLOCKED',
        message: `Prefix/kode modul tidak cocok: lisensi ${key} hanya untuk modul ${lic.kode_modul}, bukan ${reqModuleCode}.`,
      };
    }

    if (lic.status !== 'Aktif') {
      recordLog('BLOCKED', 'DIBLOKIR', '-', 'Status lisensi nonaktif');
      return { status: 'BLOCKED', message: 'Lisensi dinonaktifkan oleh admin' };
    }

    if (lic.expired_date && lic.expired_date < todayStr) {
      recordLog('EXPIRED', 'KADALUARSA', '-', `Berakhir pada ${formatDateIndo(lic.expired_date)}`);
      return { status: 'EXPIRED', message: 'Masa aktif lisensi habis' };
    }

    if (targetLab && !isLabEnabledForLicense(lic, targetLab)) {
      recordLog(`BLOCKED_${targetLab}`, 'DIBLOKIR', '-', `Lab ${targetLab} nonaktif`);
      return {
        status: 'BLOCKED',
        lab: targetLab,
        message: `Lisensi tidak aktif untuk modul ${targetLab}`,
      };
    }

    const extraSlots = Array.isArray(lic.extra_slots) ? lic.extra_slots : [];
    const maxSlots = getLicenseMaxSlots(lic);

    if (devId === lic.slot_1_id || devId === lic.slot_2_id) {
      const slotNo = devId === lic.slot_1_id ? 1 : 2;
      lic.last_seen = nowStr;
      recordLog(targetLab ? `VALID_${targetLab}` : 'VALID', 'SUDAH DIGUNAKAN', `Slot ${slotNo}`, 'Validasi harian berhasil (berlaku 1 hari)');
      return {
        status: 'VALID',
        message: 'Perangkat terverifikasi (berlaku 1 hari kalender)',
        slot: slotNo,
        nama_klien: lic.nama_klien,
        expired_date: lic.expired_date || null,
        lab: targetLab || undefined,
      };
    }

    const extraIdx = extraSlots.findIndex((s) => s.id === devId);
    if (extraIdx >= 0) {
      const slotNo = 3 + extraIdx;
      extraSlots[extraIdx] = {
        id: devId,
        info: `${devName} (${nowStr})`,
        last_seen: nowStr,
      };
      lic.extra_slots = extraSlots;
      lic.last_seen = nowStr;
      recordLog(targetLab ? `VALID_${targetLab}` : 'VALID', 'SUDAH DIGUNAKAN', `Slot ${slotNo}`, 'Validasi harian berhasil (Slot tambahan)');
      return {
        status: 'VALID',
        message: 'Perangkat terverifikasi',
        slot: slotNo,
        nama_klien: lic.nama_klien,
        expired_date: lic.expired_date || null,
        lab: targetLab || undefined,
      };
    }

    if (!lic.slot_1_id) {
      lic.slot_1_id = devId;
      lic.slot_1_info = `${devName} (${nowStr})`;
      lic.last_seen = nowStr;
      recordLog(targetLab ? `VALID_${targetLab}` : 'VALID', 'SUDAH DIGUNAKAN', 'Slot 1', 'Aktivasi perdana Slot 1');
      return {
        status: 'VALID',
        message: 'Terdaftar di Slot 1',
        slot: 1,
        nama_klien: lic.nama_klien,
        expired_date: lic.expired_date || null,
        lab: targetLab || undefined,
      };
    }

    if (!lic.slot_2_id) {
      lic.slot_2_id = devId;
      lic.slot_2_info = `${devName} (${nowStr})`;
      lic.last_seen = nowStr;
      recordLog(targetLab ? `VALID_${targetLab}` : 'VALID', 'SUDAH DIGUNAKAN', 'Slot 2', 'Aktivasi perdana Slot 2');
      return {
        status: 'VALID',
        message: 'Terdaftar di Slot 2',
        slot: 2,
        nama_klien: lic.nama_klien,
        expired_date: lic.expired_date || null,
        lab: targetLab || undefined,
      };
    }

    if (2 + extraSlots.length < maxSlots) {
      const slotNo = 3 + extraSlots.length;
      lic.extra_slots = [
        ...extraSlots,
        { id: devId, info: `${devName} (${nowStr})`, last_seen: nowStr },
      ];
      lic.last_seen = nowStr;
      recordLog(targetLab ? `VALID_${targetLab}` : 'VALID', 'SUDAH DIGUNAKAN', `Slot ${slotNo}`, `Aktivasi perdana Slot ${slotNo}`);
      return {
        status: 'VALID',
        message: `Terdaftar di Slot ${slotNo}`,
        slot: slotNo,
        nama_klien: lic.nama_klien,
        expired_date: lic.expired_date || null,
        lab: targetLab || undefined,
      };
    }

    recordLog('LIMIT_REACHED', 'KUOTA PENUH', '-', `Batas ${maxSlots} perangkat tercapai`);
    return { status: 'LIMIT_REACHED', message: `Batas maksimal ${maxSlots} perangkat telah tercapai` };
  }

  return postToGas<VerifyResponse>(gasUrl, {
    action: 'verify',
    key,
    dev_id: devId,
    dev_name: devName,
    ...(targetLab ? { lab: targetLab } : {}),
    ...(reqModuleCode ? { module_code: reqModuleCode } : {}),
    ...(reqPrefix ? { prefix: reqPrefix } : {}),
  });
}

function escapeCsvCell(val: string): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function triggerDownload(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildLabReferenceSheetRows(): string[][] {
  const siteCfg = loadSiteConfig();
  const liveModules = getLiveAllModules(siteCfg.catalogGroups);
  const effectiveModules = liveModules.length > 0 ? liveModules : ALL_CATALOG_MODULES;
  const gMap = siteCfg.groupPrefixes || {};
  const mSegMap = siteCfg.moduleSegmentPrefixes || {};
  const sMap = siteCfg.subTopicPrefixes || {};

  return [
    [
      'Kode_Prefix',
      'Grup_Utama',
      'Sub_Grup',
      'Nama_Modul',
      'Status',
      'Harga_Per_Tahun',
      'Isi_Materi',
      'Lab_ID_Terkait',
      'Pilih_Modul_LAB',
    ],
    ...effectiveModules.map((m, idx) => {
      const gKey = (siteCfg.catalogGroups || []).find(
        (g) => (g.title || g.shortTitle) === m.groupName || g.code === m.groupCode
      )?.id;
      const gSeg = cleanAhaDigitSegment(
        (gKey ? gMap[gKey] : undefined) || m.groupCode || '1',
        '1'
      );
      const mMatch = String(m.code || '').match(/^AHA\d\d([A-Z0-9])$/i);
      const mSeg = cleanAhaDigitSegment(
        mSegMap[m.code] || (mMatch ? mMatch[1] : String(idx + 1)),
        '1'
      );
      const firstSubKey = buildSubTopicPrefixKey(m.code, 0);
      const sSeg = cleanAhaDigitSegment(sMap[firstSubKey] || '1', '1');
      const composedPrefix = composeAhaLicensePrefix(gSeg, mSeg, sSeg);
      return [
        composedPrefix,
        m.groupName,
        m.categoryName,
        m.name,
        m.status === 'available' ? 'Tersedia' : 'Dalam Proses Pengembangan',
        String(m.pricePerYear),
        m.contents.map((c) => c.label).join('; '),
        m.labMapping.join(','),
        m.status === 'available' ? 'Ya (Dijual)' : 'Tidak',
      ];
    }),
    ['---', '---', '---', 'Referensi Lab_ID Legacy', '---', '---', '---', '---', '---'],
    ...LAB_CATALOG.map((lab) => [
      lab.shortLabel,
      'LEGACY',
      lab.id,
      lab.title,
      'Kompatibilitas',
      '100000',
      '',
      lab.id,
      'Legacy',
    ]),
  ];
}

function appendDatabaseWorkbookSheets(
  wb: XLSX.WorkBook,
  payload: {
    licenseRows: string[][];
    orderRows?: string[][];
    logRows: string[][];
    usageHistoryRows?: string[][];
    adminRows: string[][];
    settingsRows: string[][];
    chatRows?: string[][];
  }
): void {
  const lisensiWs = XLSX.utils.aoa_to_sheet([
    [
      'License_Key',
      'Nama_Klien',
      'Status',
      'Expired_Date',
      'Slot_1_ID',
      'Slot_1_Info',
      'Slot_2_ID',
      'Slot_2_Info',
      'Last_Seen',
      'Allowed_Labs',
      'Kode_Modul',
      'Max_Slots',
      'Extra_Slots_JSON',
      'Email_Klien',
      'No_WhatsApp',
      'Last_Reminder_At',
    ],
    ...payload.licenseRows,
  ]);
  lisensiWs['!cols'] = [
    { wch: 22 },
    { wch: 28 },
    { wch: 12 },
    { wch: 15 },
    { wch: 20 },
    { wch: 26 },
    { wch: 20 },
    { wch: 26 },
    { wch: 21 },
    { wch: 36 },
    { wch: 14 },
    { wch: 11 },
    { wch: 34 },
    { wch: 26 },
    { wch: 16 },
    { wch: 21 },
  ];
  XLSX.utils.book_append_sheet(wb, lisensiWs, 'Lisensi');

  const pembelianWs = XLSX.utils.aoa_to_sheet([
    [
      'Order_ID',
      'Nama_Pembeli',
      'Email_Pembeli',
      'No_WhatsApp',
      'Instansi',
      'Paket_ID',
      'Paket_Nama',
      'Durasi_Hari',
      'Allowed_Labs',
      'Total_Harga',
      'Metode_Pembayaran',
      'Status',
      'Nama_Pengirim',
      'Referensi_Pembayaran',
      'Catatan_Pembeli',
      'Waktu_Dibuat',
      'Waktu_Bayar',
      'Waktu_Konfirmasi',
      'Dikonfirmasi_Oleh',
      'Catatan_Admin',
      'License_Key',
      'Kode_Modul',
      'Nama_Modul',
      'Bukti_Bayar',
      'File_Modul_Url',
      'Order_Type',
      'Target_License_Key',
      'Extra_Slots',
      'Promo_Code',
      'Discount_Amount',
    ],
    ...(payload.orderRows || []),
  ]);
  pembelianWs['!cols'] = Array.from({ length: 30 }, (_, idx) => ({
    wch: idx === 22 ? 40 : idx === 23 || idx === 24 ? 32 : idx === 6 ? 28 : 20,
  }));
  XLSX.utils.book_append_sheet(wb, pembelianWs, 'Pembelian');

  const logWs = XLSX.utils.aoa_to_sheet([
    ['Waktu', 'License_Key', 'Device_ID', 'Device_Name', 'Hasil'],
    ...payload.logRows,
  ]);
  logWs['!cols'] = [{ wch: 21 }, { wch: 22 }, { wch: 20 }, { wch: 28 }, { wch: 22 }];
  XLSX.utils.book_append_sheet(wb, logWs, 'Log_Aktivitas');

  const histWs = XLSX.utils.aoa_to_sheet([
    [
      'Waktu',
      'License_Key',
      'Nama_Klien',
      'Kode_Modul',
      'Status_Penggunaan',
      'Device_ID',
      'Device_Name',
      'Slot_Digunakan',
      'Keterangan',
    ],
    ...(payload.usageHistoryRows || []),
  ]);
  histWs['!cols'] = [
    { wch: 21 },
    { wch: 22 },
    { wch: 26 },
    { wch: 14 },
    { wch: 24 },
    { wch: 20 },
    { wch: 26 },
    { wch: 14 },
    { wch: 40 },
  ];
  XLSX.utils.book_append_sheet(wb, histWs, 'Histori_Penggunaan');

  const adminWs = XLSX.utils.aoa_to_sheet([
    ['Username', 'Password', 'Role'],
    ...payload.adminRows,
  ]);
  adminWs['!cols'] = [{ wch: 26 }, { wch: 28 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, adminWs, 'Admin');

  const settingsWs = XLSX.utils.aoa_to_sheet([['Key', 'Value'], ...payload.settingsRows]);
  settingsWs['!cols'] = [{ wch: 30 }, { wch: 80 }];
  XLSX.utils.book_append_sheet(wb, settingsWs, 'Pengaturan');

  const refWs = XLSX.utils.aoa_to_sheet(buildLabReferenceSheetRows());
  refWs['!cols'] = [
    { wch: 16 },
    { wch: 16 },
    { wch: 22 },
    { wch: 26 },
    { wch: 26 },
    { wch: 16 },
    { wch: 46 },
    { wch: 18 },
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, refWs, 'Referensi_Kode_Modul');

  const siteCfg = loadSiteConfig();
  const liveModules = getLiveAllModules(siteCfg.catalogGroups);
  const effectiveModules = liveModules.length > 0 ? liveModules : ALL_CATALOG_MODULES;
  const gMap = siteCfg.groupPrefixes || {};
  const mSegMap = siteCfg.moduleSegmentPrefixes || {};
  const sMap = siteCfg.subTopicPrefixes || {};

  const prefixRows: string[][] = [];
  effectiveModules.forEach((m, mi) => {
    const gKey = (siteCfg.catalogGroups || []).find(
      (g) => (g.title || g.shortTitle) === m.groupName || g.code === m.groupCode
    )?.id;
    const gSeg = cleanAhaDigitSegment((gKey ? gMap[gKey] : undefined) || m.groupCode || '1', '1');
    const mMatch = String(m.code || '').match(/^AHA\d\d([A-Z0-9])$/i);
    const mSeg = cleanAhaDigitSegment(
      mSegMap[m.code] || (mMatch ? mMatch[1] : String(mi + 1)),
      '1'
    );
    const statusLabel = m.status === 'available' ? 'Tersedia' : 'Dalam Proses Pengembangan';
    const contents = m.contents || [];
    if (contents.length > 0) {
      contents.forEach((st, si) => {
        const sKey = buildSubTopicPrefixKey(m.code, si);
        const sSeg = cleanAhaDigitSegment(sMap[sKey] || String(si + 1), String(si + 1));
        prefixRows.push([
          m.code,
          composeAhaLicensePrefix(gSeg, mSeg, sSeg),
          `${m.name} — ${st.label}`,
          statusLabel,
          siteCfg.defaultModuleFileBaseUrl || '',
        ]);
      });
    } else {
      const sSeg = cleanAhaDigitSegment(sMap[buildSubTopicPrefixKey(m.code, 0)] || '1', '1');
      prefixRows.push([
        m.code,
        composeAhaLicensePrefix(gSeg, mSeg, sSeg),
        getCanonicalSheetName(m),
        statusLabel,
        siteCfg.defaultModuleFileBaseUrl || '',
      ]);
    }
  });

  const prefixWs = XLSX.utils.aoa_to_sheet([
    ['Kode_Modul', 'Prefix_Kustom', 'Nama_Sheet', 'Status', 'Link_File_Modul'],
    ...prefixRows,
  ]);
  prefixWs['!cols'] = [{ wch: 14 }, { wch: 18 }, { wch: 42 }, { wch: 26 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(wb, prefixWs, 'Prefix_Lisensi');

  const paymentRows = (siteCfg.paymentMethods || []).map((pm) => [
    pm.id,
    pm.tipe || 'Bank',
    pm.nomorTujuan || '',
    pm.atasNama || '',
    pm.enabled !== false ? 'Ya (Tampil)' : 'Tidak (Disembunyikan)',
    pm.instruksi || '',
  ]);
  const paymentWs = XLSX.utils.aoa_to_sheet([
    ['ID_Metode', 'Tipe', 'Nomor_Tujuan', 'Atas_Nama', 'Tampil', 'Instruksi'],
    ...paymentRows,
  ]);
  paymentWs['!cols'] = [
    { wch: 24 },
    { wch: 12 },
    { wch: 28 },
    { wch: 28 },
    { wch: 22 },
    { wch: 56 },
  ];
  XLSX.utils.book_append_sheet(wb, paymentWs, 'Metode_Pembayaran');

  const chatWs = XLSX.utils.aoa_to_sheet([
    [
      'Message_ID',
      'Thread_ID',
      'Sender_Role',
      'Sender_Name',
      'Visitor_Name',
      'Visitor_Email',
      'Visitor_WhatsApp',
      'Text',
      'Created_At',
      'Read_By_Admin',
      'Read_By_Visitor',
      'Thread_Status',
    ],
    ...(payload.chatRows || []),
  ]);
  chatWs['!cols'] = [
    { wch: 20 },
    { wch: 20 },
    { wch: 12 },
    { wch: 20 },
    { wch: 20 },
    { wch: 24 },
    { wch: 16 },
    { wch: 48 },
    { wch: 22 },
    { wch: 12 },
    { wch: 12 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, chatWs, 'Chat_Pesan');
}

function buildDatabaseSettingsRows(
  siteCfg: ReturnType<typeof loadSiteConfig>,
  validityDays: string,
  spreadsheetUrl: string,
  rolePermissions: RolePermissionsMap
): string[][] {
  const vbaVer = APP_VERSION.replace(/^v/i, '');
  const sellableLive = getLiveSellableModules(siteCfg.catalogGroups);
  const sellableCodes =
    (sellableLive.length > 0 ? sellableLive : SELLABLE_MODULES).map((m) => m.code).join(',');
  const sellableLabs = Array.from(
    new Set((sellableLive.length > 0 ? sellableLive : SELLABLE_MODULES).flatMap((m) => m.labMapping))
  ).join(',');
  const activePayments =
    (siteCfg.paymentMethods || [])
      .filter((m) => m.enabled !== false)
      .map((m) => m.id)
      .join(', ') || 'Transfer Bank BCA';

  return [
    ['app_version', APP_VERSION],
    ['script_version', CODE_GS_VERSION],
    ['vba_module_version', vbaVer],
    ['vba_offline_grace_days', '1'],
    ['same_day_license_validation', 'true'],
    ['prefix_excel_validation', 'true'],
    ['license_usage_history_tab', 'true'],
    ['menu_titles_no_truncate', 'true'],
    ['license_log_popup_enabled', 'true'],
    ['merged_ordering_guide_page', 'true'],
    ['vba_formula_hidden', 'true'],
    ['vba_anti_copy_move', 'true'],
    ['self_service_renewal_enabled', 'true'],
    ['promo_bundle_enabled', 'true'],
    ['auto_expiry_reminder_enabled', 'true'],
    ['dashboard_advanced_menu_grouped', 'true'],
    ['xlsm_userform_embedded', 'false'],
    ['xlsm_activex_userform_removed', 'true'],
    ['modern_hta_gate_enabled', 'true'],
    ['custom_template_upload_enabled', 'true'],
    ['lossless_ooxml_vba_injection', 'true'],
    ['vba_split_modules_64kb', 'true'],
    ['test_api_tab_removed', 'true'],
    ['macro_unblock_guide', 'true'],
    ['per_module_pricing', 'true'],
    ['hierarchical_prefixes', 'true'],
    ['prefix_format', 'AHA<ModulUtama><ModulInduk><SubModul>-XXXX-XXXX'],
    ['visitor_chat_enabled', 'true'],
    ['chat_auto_greeting_enabled', siteCfg.chatSettings?.autoGreetingEnabled === false ? 'false' : 'true'],
    ['chat_admin_display_name', siteCfg.chatSettings?.adminDisplayName || 'Mas AHA (admin)'],
    ['chat_end_button_enabled', siteCfg.chatSettings?.enableEndChatButton === false ? 'false' : 'true'],
    ['pwa_install_button_removed', 'true'],
    ['rbac_full_settings_coverage', 'true'],
    ['visitor_stats_in_sheets', 'true'],
    ['compact_settings_menu', 'true'],
    ['topbar_sheets_icon', 'true'],
    ['contact_has_address', 'false'],
    ['direct_xlsm_enabled', 'true'],
    ['direct_admin_xlsm_enabled', 'true'],
    ['interactive_userform_v2', 'true'],
    ['admin_password_sync', 'true'],
    ['excel_admin_password', siteCfg.excelAdminPassword || DEFAULT_EXCEL_ADMIN_PASSWORD],
    ['license_cycle', 'annual'],
    ['auto_unblock_vbs', 'true'],
    ['userform_resizable', 'true'],
    ['sellable_module_codes', sellableCodes],
    ['sellable_lab_ids', sellableLabs],
    ['active_payment_methods', activePayments],
    ['info_pages_keys', 'tentang,profil,kontak,privasi,ketentuan'],
    ['admin_email', siteCfg.adminEmail || OFFICIAL_ADMIN_EMAIL],
    ['admin_notify_emails', ADMIN_NOTIFY_EMAILS.join(',')],
    ['format_order_id', 'ORD.AHA-YYYYMMDDXXXXXXXX'],
    ['bank_bca', `${OFFICIAL_BANK_BCA.nomorTujuan} a/n ${OFFICIAL_BANK_BCA.atasNama}`],
    ['price_per_module_year', '100000'],
    ['default_validity_days', validityDays],
    ['spreadsheet_url', spreadsheetUrl],
    ['role_permissions', JSON.stringify(rolePermissions)],
  ];
}

export function downloadEmptyExcelDatabaseTemplate(): void {
  const siteCfg = loadSiteConfig();
  const wb = XLSX.utils.book_new();
  appendDatabaseWorkbookSheets(wb, {
    licenseRows: [],
    orderRows: [],
    logRows: [],
    usageHistoryRows: [],
    adminRows: [
      ['superadmin', 'super123', 'Super Admin'],
      ['admin', 'admin123', 'Admin'],
    ],
    settingsRows: buildDatabaseSettingsRows(
      siteCfg,
      '365',
      getSavedSpreadsheetUrl() || DEFAULT_SPREADSHEET_URL,
      DEFAULT_ROLE_PERMISSIONS
    ),
  });
  XLSX.writeFile(wb, 'Template_Kosong_Database_AHA_MATH_LAB_v1.8.0.xlsx');
}

function readLocalChatRowsForBackup(): string[][] {
  if (typeof window === 'undefined') return [];
  try {
    const rawThreads = window.localStorage.getItem('aha_math_lab_chat_threads_v1');
    const rawMsgs = window.localStorage.getItem('aha_math_lab_chat_messages_v1');
    const threads = (rawThreads ? JSON.parse(rawThreads) : []) as {
      threadId: string;
      visitorName?: string;
      visitorEmail?: string;
      visitorWhatsapp?: string;
      status?: string;
    }[];
    const msgs = (rawMsgs ? JSON.parse(rawMsgs) : []) as {
      id: string;
      threadId: string;
      senderRole: string;
      senderName: string;
      text: string;
      createdAt: string;
      readByAdmin?: boolean;
      readByVisitor?: boolean;
    }[];
    const threadMap = new Map(threads.map((t) => [t.threadId, t]));
    return msgs.map((m) => {
      const th = threadMap.get(m.threadId);
      return [
        m.id || '',
        m.threadId || '',
        m.senderRole || '',
        m.senderName || '',
        th?.visitorName || '',
        th?.visitorEmail || '',
        th?.visitorWhatsapp || '',
        m.text || '',
        m.createdAt || '',
        m.readByAdmin ? 'TRUE' : 'FALSE',
        m.readByVisitor ? 'TRUE' : 'FALSE',
        th?.status || 'open',
      ];
    });
  } catch {
    return [];
  }
}

export function exportFullDatabaseToExcel(payload: {
  licenses: LicenseItem[];
  orders?: PurchaseOrder[];
  logs: ActivityLog[];
  usageHistory?: LicenseUsageHistoryEntry[];
  users: AppUser[];
  settings: AppSettings;
  rolePermissions: RolePermissionsMap;
}): void {
  const store = getDemoStore();
  const siteCfg = loadSiteConfig();
  const demoPassMap = new Map(
    store.users.map((u) => [u.username.trim().toLowerCase(), u.password])
  );
  const effectiveUsers = payload.users.length > 0 ? payload.users : store.users;
  const effectiveOrders = payload.orders ?? getLocalOrders();
  const effectiveUsageHistory = payload.usageHistory ?? store.usageHistory ?? [];

  const wb = XLSX.utils.book_new();
  appendDatabaseWorkbookSheets(wb, {
    licenseRows: payload.licenses.map((l) => [
      l.license_key,
      l.nama_klien,
      l.status,
      l.expired_date || '',
      l.slot_1_id || '',
      l.slot_1_info || '',
      l.slot_2_id || '',
      l.slot_2_info || '',
      l.last_seen || '',
      serializeAllowedLabs(l.allowed_labs),
      l.kode_modul || extractModuleCodeFromKey(l.license_key),
      String(getLicenseMaxSlots(l)),
      JSON.stringify(Array.isArray(l.extra_slots) ? l.extra_slots : []),
      l.email_klien || '',
      l.no_whatsapp || '',
      l.last_reminder_at || '',
    ]),
    orderRows: effectiveOrders.map((o) => [
      o.order_id,
      o.nama_pembeli,
      o.email_pembeli,
      o.no_whatsapp,
      o.instansi,
      o.paket_id,
      o.paket_nama,
      o.durasi_hari,
      serializeAllowedLabs(o.allowed_labs),
      String(o.total_harga || 0),
      o.metode_pembayaran,
      o.status,
      o.nama_pengirim,
      o.referensi_pembayaran,
      o.catatan_pembeli,
      o.waktu_dibuat,
      o.waktu_bayar,
      o.waktu_konfirmasi,
      o.dikonfirmasi_oleh,
      o.catatan_admin,
      o.license_key,
      o.kode_modul || '',
      o.nama_modul || '',
      o.bukti_bayar ? `[Lampiran: ${o.bukti_bayar_nama || 'bukti_bayar'}]` : '',
      o.file_modul_url || '',
      o.order_type || 'new',
      o.target_license_key || '',
      String(o.extra_slots || 0),
      o.promo_code || '',
      String(o.discount_amount || 0),
    ]),
    logRows: payload.logs.map((lg) => [
      lg.waktu,
      lg.license_key,
      lg.device_id,
      lg.device_name,
      lg.hasil,
    ]),
    usageHistoryRows: effectiveUsageHistory.map((h) => [
      h.waktu,
      h.license_key,
      h.nama_klien,
      h.kode_modul,
      h.status_penggunaan,
      h.device_id,
      h.device_name,
      h.slot_digunakan,
      h.keterangan,
    ]),
    adminRows: effectiveUsers.map((u) => [
      u.username,
      demoPassMap.get(u.username.trim().toLowerCase()) || '(terenkripsi/di-Sheets)',
      u.role,
    ]),
    settingsRows: buildDatabaseSettingsRows(
      siteCfg,
      payload.settings.default_validity_days ?? '365',
      payload.settings.spreadsheet_url || getSavedSpreadsheetUrl() || DEFAULT_SPREADSHEET_URL,
      payload.rolePermissions || DEFAULT_ROLE_PERMISSIONS
    ),
    chatRows: readLocalChatRowsForBackup(),
  });
  XLSX.writeFile(wb, `Backup_Database_AHA_MATH_LAB_v1.8.0_${formatTodayDate()}.xlsx`);
}

export function downloadEmptyCsvTemplate(): void {
  const headers = [
    'License_Key',
    'Nama_Klien',
    'Status',
    'Expired_Date',
    'Slot_1_ID',
    'Slot_1_Info',
    'Slot_2_ID',
    'Slot_2_Info',
    'Last_Seen',
    'Allowed_Labs',
    'Kode_Modul',
    'Max_Slots',
    'Email_Klien',
    'No_WhatsApp',
  ];
  const csvContent = '\uFEFF' + headers.map(escapeCsvCell).join(',') + '\r\n';
  triggerDownload(csvContent, 'Template_Kosong_Lisensi_AHA_MATH_LAB_v2.csv', 'text/csv;charset=utf-8;');
}

export function exportLicensesToCsv(licenses: LicenseItem[]): void {
  const headers = [
    'License_Key',
    'Nama_Klien',
    'Status',
    'Expired_Date',
    'Slot_1_ID',
    'Slot_1_Info',
    'Slot_2_ID',
    'Slot_2_Info',
    'Last_Seen',
    'Allowed_Labs',
    'Kode_Modul',
    'Max_Slots',
    'Email_Klien',
    'No_WhatsApp',
  ];
  const rows = licenses.map((l) => [
    l.license_key,
    l.nama_klien,
    l.status,
    l.expired_date,
    l.slot_1_id,
    l.slot_1_info,
    l.slot_2_id,
    l.slot_2_info,
    l.last_seen,
    serializeAllowedLabs(l.allowed_labs),
    l.kode_modul || extractModuleCodeFromKey(l.license_key),
    String(getLicenseMaxSlots(l)),
    l.email_klien || '',
    l.no_whatsapp || '',
  ]);

  const csvContent =
    '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');

  triggerDownload(csvContent, `Export_Lisensi_AHA_MATH_LAB_v2_${formatTodayDate()}.csv`, 'text/csv;charset=utf-8;');
}

// ============================================================================
// Manajemen Pembelian Lisensi, Pembayaran & Konfirmasi Admin
// ============================================================================

function normalizeOrderRecord(raw: Partial<PurchaseOrder>): PurchaseOrder {
  const validStatuses: OrderStatus[] = [
    'Menunggu Pembayaran',
    'Menunggu Konfirmasi Admin',
    'Pembayaran Valid',
    'Dikonfirmasi',
    'Ditolak',
  ];
  const status = validStatuses.includes(raw.status as OrderStatus)
    ? (raw.status as OrderStatus)
    : 'Menunggu Pembayaran';

  return {
    order_id: String(raw.order_id || '').trim(),
    nama_pembeli: String(raw.nama_pembeli || '').trim(),
    email_pembeli: String(raw.email_pembeli || '').trim(),
    no_whatsapp: normalizeWhatsappNumber(raw.no_whatsapp),
    instansi: String(raw.instansi || '').trim(),
    paket_id: (raw.paket_id || 'satuan_1') as PurchasePackageId,
    paket_nama: String(raw.paket_nama || 'Lisensi Per Modul').trim(),
    durasi_hari: String(raw.durasi_hari ?? '365'),
    allowed_labs: normalizeAllowedLabs(raw.allowed_labs),
    kode_modul: String(raw.kode_modul || (raw.license_key ? extractModuleCodeFromKey(raw.license_key) : '')).trim().toUpperCase(),
    nama_modul: String(raw.nama_modul || '').trim(),
    total_harga: Number(raw.total_harga || 0),
    metode_pembayaran: (String(raw.metode_pembayaran || 'Transfer Bank BCA').trim() || 'Transfer Bank BCA') as PaymentMethod,
    status,
    nama_pengirim: String(raw.nama_pengirim || '').trim(),
    referensi_pembayaran: String(raw.referensi_pembayaran || '').trim(),
    bukti_bayar: String(raw.bukti_bayar || ''),
    bukti_bayar_nama: String(raw.bukti_bayar_nama || '').trim(),
    catatan_pembeli: String(raw.catatan_pembeli || '').trim(),
    waktu_dibuat: String(raw.waktu_dibuat || formatNowTimestamp()),
    waktu_bayar: String(raw.waktu_bayar || ''),
    waktu_konfirmasi: String(raw.waktu_konfirmasi || ''),
    dikonfirmasi_oleh: String(raw.dikonfirmasi_oleh || '').trim(),
    catatan_admin: String(raw.catatan_admin || '').trim(),
    license_key: String(raw.license_key || '').trim().toUpperCase(),
    file_modul_url: String(raw.file_modul_url || '').trim(),
    email_sent: raw.email_sent,
    email_error: raw.email_error ? String(raw.email_error).trim() : undefined,
    admin_notified: raw.admin_notified,
    admin_notify_error: raw.admin_notify_error ? String(raw.admin_notify_error).trim() : undefined,
    order_type:
      raw.order_type === 'renewal' || raw.order_type === 'add_slot' ? raw.order_type : 'new',
    target_license_key: String(raw.target_license_key || '').trim().toUpperCase(),
    extra_slots: Math.max(0, Number(raw.extra_slots || 0) || 0),
    promo_code: String(raw.promo_code || '').trim().toUpperCase(),
    subtotal_harga:
      raw.subtotal_harga !== undefined ? Number(raw.subtotal_harga || 0) : undefined,
    discount_amount: Math.max(0, Number(raw.discount_amount || 0) || 0),
  };
}

function getLocalOrders(): PurchaseOrder[] {
  try {
    const cached = readSnapshot<Partial<PurchaseOrder>[]>('orders');
    if (Array.isArray(cached)) {
      return cached.map(normalizeOrderRecord);
    }
    const raw = localStorage.getItem(STORAGE_KEYS.ORDERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<PurchaseOrder>[];
    const normalized = Array.isArray(parsed) ? parsed.map(normalizeOrderRecord) : [];
    writeSnapshot('orders', normalized);
    return normalized;
  } catch {
    return [];
  }
}

function saveLocalOrders(orders: PurchaseOrder[]): void {
  writeSnapshot('orders', orders);
  try {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  } catch {
    // Abaikan jika kuota localStorage penuh — sudah tersimpan di IndexedDB
  }
}

function upsertLocalOrder(order: PurchaseOrder): PurchaseOrder[] {
  const existing = getLocalOrders();
  const idx = existing.findIndex((o) => o.order_id === order.order_id);
  const next = [...existing];
  if (idx >= 0) {
    next[idx] = order;
  } else {
    next.unshift(order);
  }
  saveLocalOrders(next);
  return next;
}

function mergeOrderLists(primary: PurchaseOrder[], secondary: PurchaseOrder[]): PurchaseOrder[] {
  const byId = new Map<string, PurchaseOrder>();
  for (const o of secondary) {
    if (o.order_id) byId.set(o.order_id, normalizeOrderRecord(o));
  }
  for (const o of primary) {
    if (!o.order_id) continue;
    const norm = normalizeOrderRecord(o);
    const prev = byId.get(o.order_id);
    if (prev) {
      if (norm.email_sent === undefined && prev.email_sent !== undefined) {
        norm.email_sent = prev.email_sent;
      }
      if (!norm.email_error && norm.email_sent !== true && prev.email_error) {
        norm.email_error = prev.email_error;
      }
      if (norm.admin_notified === undefined && prev.admin_notified !== undefined) {
        norm.admin_notified = prev.admin_notified;
      }
      if (!norm.admin_notify_error && norm.admin_notified !== true && prev.admin_notify_error) {
        norm.admin_notify_error = prev.admin_notify_error;
      }
    }
    byId.set(o.order_id, norm);
  }
  return Array.from(byId.values()).sort((a, b) =>
    b.waktu_dibuat.localeCompare(a.waktu_dibuat)
  );
}

interface GasOrderResponseBase {
  success?: boolean;
  message?: string;
  email_sent?: boolean;
  email_error?: string;
  admin_notified?: boolean;
  admin_notify_error?: string;
}

type GasActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function resolveEffectiveOrderGasUrl(mode: 'gas' | 'demo', gasUrl: string): string {
  if (mode !== 'gas') return '';
  return (gasUrl || getSavedGasUrl() || DEFAULT_GAS_URL).trim();
}

async function tryGasOrderAction<T extends GasOrderResponseBase>(
  gasUrl: string,
  payload: Record<string, unknown>
): Promise<GasActionResult<T>> {
  const cleanGas = gasUrl.trim();
  if (!cleanGas) {
    return { ok: false, error: 'URL Web App Google Apps Script belum diisi.' };
  }
  try {
    const res = await postToGas<T>(cleanGas, payload);
    if (res && res.success === false) {
      return {
        ok: false,
        error: String(res.message || 'Server Google Apps Script menolak permintaan.'),
      };
    }
    return { ok: true, data: res };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menghubungi server Google Apps Script.',
    };
  }
}

export async function fetchOrders(
  mode: 'gas' | 'demo',
  gasUrl: string
): Promise<PurchaseOrder[]> {
  let serverOrders: PurchaseOrder[] = [];
  try {
    const resp = await fetch('/api/orders', { cache: 'no-store' });
    if (resp.ok) {
      const data = (await resp.json()) as { success?: boolean; orders?: Partial<PurchaseOrder>[] };
      if (data.success && Array.isArray(data.orders)) {
        serverOrders = data.orders.map(normalizeOrderRecord);
      }
    }
  } catch {
    // Gunakan cache lokal jika server API belum tersedia
  }

  let gasOrders: PurchaseOrder[] = [];
  const effectiveGas = resolveEffectiveOrderGasUrl(mode, gasUrl);
  if (effectiveGas) {
    const gasRes = await tryGasOrderAction<{ success: boolean; orders?: Partial<PurchaseOrder>[] }>(
      effectiveGas,
      {
        action: 'get_orders',
        spreadsheet_url: getSavedSpreadsheetUrl(),
      }
    );
    if (gasRes.ok && gasRes.data?.success && Array.isArray(gasRes.data.orders)) {
      gasOrders = gasRes.data.orders.map(normalizeOrderRecord);
    }
  }

  const localOrders = getLocalOrders();
  const merged = mergeOrderLists(
    mergeOrderLists(gasOrders, serverOrders),
    localOrders
  );
  saveLocalOrders(merged);
  return merged;
}

export async function lookupBuyerOrders(
  query: string,
  mode: 'gas' | 'demo' = 'gas',
  gasUrl: string = getSavedGasUrl()
): Promise<PurchaseOrder[]> {
  const q = query.trim().toLowerCase();
  const all = await fetchOrders(mode, gasUrl);
  if (!q) return all.slice(0, 5);
  const qDigits = normalizeWhatsappNumber(q).replace(/\D/g, '');
  return all.filter(
    (o) =>
      o.order_id.toLowerCase() === q ||
      o.order_id.toLowerCase().includes(q) ||
      o.email_pembeli.toLowerCase() === q ||
      (qDigits.length >= 6 &&
        normalizeWhatsappNumber(o.no_whatsapp).replace(/\D/g, '').includes(qDigits))
  );
}

export async function createPurchaseOrder(
  mode: 'gas' | 'demo',
  gasUrl: string,
  payload: {
    nama_pembeli: string;
    email_pembeli: string;
    no_whatsapp: string;
    instansi?: string;
    paket_id: PurchasePackageId;
    paket_nama: string;
    durasi_hari: string;
    allowed_labs: LabId[];
    kode_modul?: string;
    nama_modul?: string;
    total_harga: number;
    metode_pembayaran: PaymentMethod;
    catatan_pembeli?: string;
    order_type?: 'new' | 'renewal' | 'add_slot';
    target_license_key?: string;
    extra_slots?: number;
    promo_code?: string;
    subtotal_harga?: number;
    discount_amount?: number;
  }
): Promise<{
  success: boolean;
  order: PurchaseOrder;
  message: string;
  emailSent?: boolean;
  emailError?: string;
  adminNotified?: boolean;
}> {
  const now = formatNowTimestamp();
  const orderId = generateOrderId(now);
  const kodeModul = (payload.kode_modul || 'AHA111').trim().toUpperCase();
  const namaModul = (payload.nama_modul || getModuleByCode(kodeModul)?.legacyLabel || '').trim();
  const metodePembayaran = String(payload.metode_pembayaran || 'Transfer Bank BCA').trim() || 'Transfer Bank BCA';
  const siteCfg = loadSiteConfig();
  const paymentMeta = (siteCfg.paymentMethods || []).find((m) => m.id === metodePembayaran);

  let order = normalizeOrderRecord({
    order_id: orderId,
    nama_pembeli: payload.nama_pembeli,
    email_pembeli: payload.email_pembeli,
    no_whatsapp: normalizeWhatsappNumber(payload.no_whatsapp),
    instansi: payload.instansi || '',
    paket_id: payload.paket_id,
    paket_nama: payload.paket_nama,
    durasi_hari: payload.durasi_hari,
    allowed_labs: payload.allowed_labs,
    kode_modul: kodeModul,
    nama_modul: namaModul,
    total_harga: payload.total_harga,
    metode_pembayaran: metodePembayaran,
    status: 'Menunggu Pembayaran',
    nama_pengirim: '',
    referensi_pembayaran: '',
    bukti_bayar: '',
    bukti_bayar_nama: '',
    catatan_pembeli: payload.catatan_pembeli || '',
    waktu_dibuat: now,
    waktu_bayar: '',
    waktu_konfirmasi: '',
    dikonfirmasi_oleh: '',
    catatan_admin: '',
    license_key: '',
    order_type: payload.order_type || 'new',
    target_license_key: (payload.target_license_key || '').trim().toUpperCase(),
    extra_slots: Math.max(0, Number(payload.extra_slots || 0) || 0),
    promo_code: (payload.promo_code || '').trim().toUpperCase(),
    subtotal_harga: payload.subtotal_harga,
    discount_amount: Math.max(0, Number(payload.discount_amount || 0) || 0),
  });

  try {
    const resp = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
    });
    if (resp.ok) {
      const data = (await resp.json()) as { success?: boolean; order?: Partial<PurchaseOrder> };
      if (data.success && data.order) {
        order = normalizeOrderRecord(data.order);
      }
    }
  } catch {
    // Tetap simpan ke localStorage
  }

  let emailSent = false;
  let emailError = '';
  let adminNotified = false;
  let adminNotifyError = '';

  const effectiveGas = resolveEffectiveOrderGasUrl(mode, gasUrl);
  if (effectiveGas) {
    const gasRes = await tryGasOrderAction<GasOrderResponseBase>(effectiveGas, {
      action: 'create_order',
      spreadsheet_url: getSavedSpreadsheetUrl(),
      admin_email: OFFICIAL_ADMIN_EMAIL,
      admin_notify_emails: [...ADMIN_NOTIFY_EMAILS],
      payment_target_number: paymentMeta?.nomorTujuan || OFFICIAL_BANK_BCA.nomorTujuan,
      payment_target_name: paymentMeta?.atasNama || OFFICIAL_BANK_BCA.atasNama,
      ...order,
      allowed_labs: serializeAllowedLabs(order.allowed_labs),
    });
    if (gasRes.ok) {
      emailSent = Boolean(gasRes.data.email_sent);
      emailError = String(gasRes.data.email_error || '').trim();
      adminNotified = Boolean(gasRes.data.admin_notified);
      adminNotifyError = String(gasRes.data.admin_notify_error || '').trim();
      if (!emailSent && !emailError) {
        emailError =
          'Email tidak terkirim oleh server Apps Script. Pastikan Code.gs v1.8.0 sudah di-deploy dan izin MailApp disetujui (jalankan setupDatabase).';
      }
    } else {
      emailError = gasRes.error;
    }
  } else {
    emailError = 'Mode Demo Lokal aktif — pengiriman email otomatis memerlukan koneksi Google Apps Script.';
  }

  order.email_sent = emailSent;
  order.email_error = emailError || undefined;
  order.admin_notified = adminNotified;
  order.admin_notify_error = adminNotifyError || undefined;
  upsertLocalOrder(order);

  return {
    success: true,
    order,
    emailSent,
    emailError: emailError || undefined,
    adminNotified,
    message: emailSent
      ? `Pesanan ${order.order_id} dibuat. Bukti hasil pemesanan dikirim ke ${order.email_pembeli} dan notifikasi pesanan baru dikirim ke ${ADMIN_NOTIFY_EMAILS.join(' & ')}.`
      : `Pesanan ${order.order_id} berhasil dibuat dan tersimpan. Simpan atau unduh Bukti PDF di bawah (catatan email: ${emailError}).`,
  };
}

export async function submitOrderPayment(
  mode: 'gas' | 'demo',
  gasUrl: string,
  payload: {
    order_id: string;
    metode_pembayaran: PaymentMethod;
    nama_pengirim: string;
    referensi_pembayaran: string;
    bukti_bayar?: string;
    bukti_bayar_nama?: string;
    catatan_pembeli?: string;
  }
): Promise<{
  success: boolean;
  order: PurchaseOrder;
  message: string;
  emailSent?: boolean;
  emailError?: string;
  adminNotified?: boolean;
}> {
  const existing = getLocalOrders().find((o) => o.order_id === payload.order_id);
  const now = formatNowTimestamp();
  const metode = String(payload.metode_pembayaran || existing?.metode_pembayaran || 'Transfer Bank BCA').trim();

  let updatedOrder: PurchaseOrder | null = existing
    ? normalizeOrderRecord({
        ...existing,
        metode_pembayaran: metode,
        nama_pengirim: payload.nama_pengirim,
        referensi_pembayaran: payload.referensi_pembayaran,
        bukti_bayar: payload.bukti_bayar ?? existing.bukti_bayar ?? '',
        bukti_bayar_nama: payload.bukti_bayar_nama ?? existing.bukti_bayar_nama ?? '',
        catatan_pembeli: payload.catatan_pembeli ?? existing.catatan_pembeli,
        status: 'Menunggu Konfirmasi Admin',
        waktu_bayar: now,
      })
    : null;

  try {
    const resp = await fetch('/api/orders/pay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        metode_pembayaran: metode,
      }),
    });
    if (resp.ok) {
      const data = (await resp.json()) as { success?: boolean; order?: Partial<PurchaseOrder> };
      if (data.success && data.order) {
        updatedOrder = normalizeOrderRecord(data.order);
      }
    }
  } catch {
    // Fallback local
  }

  if (!updatedOrder) {
    throw new Error('Pesanan tidak ditemukan di database.');
  }

  let emailSent = false;
  let emailError = '';
  let adminNotified = false;
  let adminNotifyError = '';

  const effectiveGas = resolveEffectiveOrderGasUrl(mode, gasUrl);
  if (effectiveGas) {
    const gasRes = await tryGasOrderAction<GasOrderResponseBase>(effectiveGas, {
      action: 'submit_payment',
      spreadsheet_url: getSavedSpreadsheetUrl(),
      admin_email: OFFICIAL_ADMIN_EMAIL,
      admin_notify_emails: [...ADMIN_NOTIFY_EMAILS],
      order_id: updatedOrder.order_id,
      email_pembeli: updatedOrder.email_pembeli,
      nama_pembeli: updatedOrder.nama_pembeli,
      no_whatsapp: updatedOrder.no_whatsapp,
      instansi: updatedOrder.instansi,
      paket_id: updatedOrder.paket_id,
      paket_nama: updatedOrder.paket_nama,
      durasi_hari: updatedOrder.durasi_hari,
      allowed_labs: serializeAllowedLabs(updatedOrder.allowed_labs),
      nama_modul: updatedOrder.nama_modul || updatedOrder.paket_nama,
      kode_modul: updatedOrder.kode_modul || '',
      total_harga: updatedOrder.total_harga,
      metode_pembayaran: updatedOrder.metode_pembayaran,
      nama_pengirim: updatedOrder.nama_pengirim,
      referensi_pembayaran: updatedOrder.referensi_pembayaran,
      bukti_bayar: updatedOrder.bukti_bayar || '',
      bukti_bayar_nama: updatedOrder.bukti_bayar_nama || '',
      catatan_pembeli: updatedOrder.catatan_pembeli,
      waktu_dibuat: updatedOrder.waktu_dibuat,
      waktu_bayar: updatedOrder.waktu_bayar,
    });
    if (gasRes.ok) {
      emailSent = Boolean(gasRes.data.email_sent);
      emailError = String(gasRes.data.email_error || '').trim();
      adminNotified = Boolean(gasRes.data.admin_notified);
      adminNotifyError = String(gasRes.data.admin_notify_error || '').trim();
      if (!emailSent && !emailError) {
        emailError =
          'Email konfirmasi tidak terkirim oleh server Apps Script. Pastikan Code.gs v1.8.0 sudah di-deploy dan izin MailApp disetujui.';
      }
    } else {
      emailError = gasRes.error;
    }
  } else {
    emailError = 'Mode Demo Lokal aktif — pengiriman email otomatis memerlukan koneksi Google Apps Script.';
  }

  updatedOrder.email_sent = emailSent;
  updatedOrder.email_error = emailError || undefined;
  updatedOrder.admin_notified = adminNotified;
  updatedOrder.admin_notify_error = adminNotifyError || undefined;
  upsertLocalOrder(updatedOrder);
  return {
    success: true,
    order: updatedOrder,
    emailSent,
    emailError: emailError || undefined,
    adminNotified,
    message: emailSent
      ? `Bukti bayar terkirim. Email konfirmasi dikirim ke ${updatedOrder.email_pembeli}.`
      : `Konfirmasi pembayaran & bukti bayar tersimpan di sistem, namun notifikasi email belum terkirim (${emailError}).`,
  };
}

/**
 * Tombol Admin 1: Konfirmasi Pesanan & Pembayaran Valid (belum menerbitkan file/lisensi).
 * Mengirim email ke pembeli bahwa pemesanan & pembayaran sudah dinyatakan valid.
 */
export async function confirmOrderPaymentOnlyByAdmin(
  mode: 'gas' | 'demo',
  gasUrl: string,
  payload: {
    order: PurchaseOrder;
    adminUsername: string;
    catatan_admin?: string;
  }
): Promise<{
  success: boolean;
  order: PurchaseOrder;
  message: string;
  emailSent?: boolean;
  emailError?: string;
}> {
  const now = formatNowTimestamp();
  const catatan =
    (payload.catatan_admin || '').trim() ||
    'Pemesanan dan pembayaran Anda telah diverifikasi VALID oleh Admin. Kode lisensi & file Excel VBA (.xlsm) sedang disiapkan.';

  let validatedOrder = normalizeOrderRecord({
    ...payload.order,
    status: 'Pembayaran Valid',
    dikonfirmasi_oleh: payload.adminUsername,
    catatan_admin: catatan,
    waktu_konfirmasi: now,
  });

  try {
    const resp = await fetch('/api/orders/validate-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_id: payload.order.order_id,
        dikonfirmasi_oleh: payload.adminUsername,
        catatan_admin: catatan,
      }),
    });
    if (resp.ok) {
      const data = (await resp.json()) as { success?: boolean; order?: Partial<PurchaseOrder> };
      if (data.success && data.order) {
        validatedOrder = normalizeOrderRecord(data.order);
      }
    }
  } catch {
    // Tetap simpan cache lokal
  }

  let emailSent = false;
  let emailError = '';
  const effectiveGas = resolveEffectiveOrderGasUrl(mode, gasUrl);
  if (effectiveGas) {
    const gasRes = await tryGasOrderAction<GasOrderResponseBase>(effectiveGas, {
      action: 'confirm_order_payment',
      spreadsheet_url: getSavedSpreadsheetUrl(),
      admin_email: OFFICIAL_ADMIN_EMAIL,
      admin_notify_emails: [...ADMIN_NOTIFY_EMAILS],
      order_id: validatedOrder.order_id,
      email_pembeli: validatedOrder.email_pembeli,
      nama_pembeli: validatedOrder.nama_pembeli,
      no_whatsapp: validatedOrder.no_whatsapp,
      instansi: validatedOrder.instansi,
      paket_id: validatedOrder.paket_id,
      paket_nama: validatedOrder.paket_nama,
      durasi_hari: validatedOrder.durasi_hari,
      allowed_labs: serializeAllowedLabs(validatedOrder.allowed_labs),
      kode_modul: validatedOrder.kode_modul || '',
      nama_modul: validatedOrder.nama_modul || validatedOrder.paket_nama,
      total_harga: validatedOrder.total_harga,
      metode_pembayaran: validatedOrder.metode_pembayaran,
      dikonfirmasi_oleh: payload.adminUsername,
      catatan_admin: catatan,
      waktu_dibuat: validatedOrder.waktu_dibuat,
      waktu_konfirmasi: now,
    });
    if (gasRes.ok) {
      emailSent = Boolean(gasRes.data.email_sent);
      emailError = String(gasRes.data.email_error || '').trim();
      if (!emailSent && !emailError) {
        emailError = 'Email validasi tidak terkirim. Pastikan Code.gs v1.8.0 di-deploy & MailApp diizinkan.';
      }
    } else {
      emailError = gasRes.error;
    }
  } else {
    emailError = 'Mode Demo Lokal aktif — email tidak dikirim.';
  }

  validatedOrder.email_sent = emailSent;
  validatedOrder.email_error = emailError || undefined;
  upsertLocalOrder(validatedOrder);
  return {
    success: true,
    order: validatedOrder,
    emailSent,
    emailError: emailError || undefined,
    message: emailSent
      ? `Pesanan ${validatedOrder.order_id} dikonfirmasi VALID & notifikasi dikirim ke ${validatedOrder.email_pembeli}.`
      : `Pesanan ${validatedOrder.order_id} ditandai Pembayaran Valid, tetapi email gagal dikirim (${emailError}).`,
  };
}

export async function confirmOrderByAdmin(
  mode: 'gas' | 'demo',
  gasUrl: string,
  payload: {
    order: PurchaseOrder;
    adminUsername: string;
    catatan_admin?: string;
    customLicenseKey?: string;
    fileModulUrl?: string;
    expiredDate?: string;
    attachExcelVba?: boolean;
    deliveryMode?: 'attach' | 'drive' | 'hostinger';
    deliveryModes?: ('attach' | 'drive' | 'hostinger')[];
    driveModulUrl?: string;
    hostingerModulUrl?: string;
    driveModulFiles?: { filename: string; url: string }[];
    hostingerModulFiles?: { filename: string; url: string }[];
  }
): Promise<{
  success: boolean;
  order: PurchaseOrder;
  licenseKey: string;
  excelAttachments: OrderExcelAttachment[];
  message: string;
  emailSent?: boolean;
  emailError?: string;
}> {
  const {
    extractGoogleDriveFolderId,
    isDirectServerFileUrl,
    isGoogleDriveFileUrl,
    parseFileUrlsText,
    uploadFileToGoogleDrive,
    uploadFileToHostinger,
  } = await import('./moduleUploadService');

  const orderType = payload.order.order_type || 'new';
  const isRenewalOrAddSlot =
    (orderType === 'renewal' || orderType === 'add_slot') &&
    Boolean(payload.order.target_license_key);
  const firstCode = (payload.order.kode_modul || 'AHA111').split(',')[0].trim().toUpperCase();
  const newKey = isRenewalOrAddSlot
    ? String(payload.order.target_license_key || '').trim().toUpperCase()
    : (payload.customLicenseKey || generateLicenseKey(firstCode)).trim().toUpperCase();
  const rawFileModulUrl = (payload.fileModulUrl || '').trim();
  const safeLegacyFileModulUrl =
    isGoogleDriveFileUrl(rawFileModulUrl) || isDirectServerFileUrl(rawFileModulUrl)
      ? rawFileModulUrl
      : '';
  const clientLabel = payload.order.instansi
    ? `${payload.order.nama_pembeli} (${payload.order.instansi})`
    : payload.order.nama_pembeli;
  const extraSlotsAdd = Math.max(0, Number(payload.order.extra_slots || 0) || 0);

  let expiredDate =
    payload.expiredDate !== undefined
      ? payload.expiredDate.trim()
      : addDaysToToday(payload.order.durasi_hari);
  const kodeModul = payload.order.kode_modul || extractModuleCodeFromKey(newKey);
  const namaModul = payload.order.nama_modul || getModuleByCode(kodeModul)?.legacyLabel || '';

  const siteCfg = loadSiteConfig();
  const selectedModes: ('attach' | 'drive' | 'hostinger')[] =
    Array.isArray(payload.deliveryModes) && payload.deliveryModes.length > 0
      ? Array.from(new Set(payload.deliveryModes))
      : payload.deliveryMode === 'drive' || payload.deliveryMode === 'hostinger' || payload.deliveryMode === 'attach'
      ? [payload.deliveryMode]
      : payload.attachExcelVba === false && safeLegacyFileModulUrl
      ? [isGoogleDriveFileUrl(safeLegacyFileModulUrl) ? 'drive' : 'hostinger']
      : ['attach'];

  const wantsAttach = selectedModes.includes('attach');
  const wantsDrive = selectedModes.includes('drive');
  const wantsHostinger = selectedModes.includes('hostinger');
  const skipAttachment = !wantsAttach;

  let resolvedDriveFiles: { filename: string; url: string }[] = Array.isArray(payload.driveModulFiles)
    ? payload.driveModulFiles.filter((f) => f && isGoogleDriveFileUrl(f.url))
    : [];
  if (wantsDrive && resolvedDriveFiles.length === 0 && payload.driveModulUrl) {
    resolvedDriveFiles = parseFileUrlsText(payload.driveModulUrl)
      .filter((u) => isGoogleDriveFileUrl(u))
      .map((url) => ({ filename: '', url }));
  }

  let resolvedHostingerFiles: { filename: string; url: string }[] = Array.isArray(payload.hostingerModulFiles)
    ? payload.hostingerModulFiles.filter((f) => f && isDirectServerFileUrl(f.url))
    : [];
  if (wantsHostinger && resolvedHostingerFiles.length === 0 && payload.hostingerModulUrl) {
    resolvedHostingerFiles = parseFileUrlsText(payload.hostingerModulUrl)
      .filter((u) => isDirectServerFileUrl(u))
      .map((url) => ({ filename: '', url }));
  }

  const needsDriveUpload = wantsDrive && resolvedDriveFiles.length === 0;
  const needsHostingerUpload = wantsHostinger && resolvedHostingerFiles.length === 0;
  const shouldBuildExcel =
    (wantsAttach && payload.attachExcelVba !== false) ||
    needsDriveUpload ||
    needsHostingerUpload;

  // Pembeli WAJIB memasukkan kode lisensi sendiri di Excel (tanpa auto-isi / auto-aktivasi)
  const builtExcelFiles: OrderExcelAttachment[] = shouldBuildExcel
    ? await buildPersonalizedOrderExcelAttachments(
        kodeModul,
        payload.order.allowed_labs,
        siteCfg.catalogGroups,
        gasUrl || getSavedGasUrl(),
        {
          licenseKey: '',
          clientName: '',
          expiredDate: '',
          adminPassword: siteCfg.excelAdminPassword,
        }
      )
    : [];

  // Upload file terlebih dahulu SEBELUM menerbitkan lisensi baru agar kegagalan upload tidak membuat lisensi yatim/ganda
  if (needsDriveUpload) {
    const effectiveUploadGas = (gasUrl || getSavedGasUrl() || DEFAULT_GAS_URL).trim();
    if (!effectiveUploadGas || !/^https:\/\//i.test(effectiveUploadGas)) {
      throw new Error('URL Google Apps Script belum terhubung untuk mengunggah file pesanan ke Google Drive.');
    }
    if (builtExcelFiles.length === 0) {
      throw new Error('Tidak ada file Excel (.xlsm) yang dapat diunggah ke Google Drive untuk pesanan ini.');
    }
    const session = getSavedSession();
    const configuredFolderId = extractGoogleDriveFolderId(siteCfg.defaultModuleFileBaseUrl);
    for (const file of builtExcelFiles) {
      const uploadRes = await uploadFileToGoogleDrive(
        effectiveUploadGas,
        session?.username || payload.adminUsername || '',
        file,
        configuredFolderId
      );
      const fileLink = (uploadRes.directDownloadUrl || uploadRes.fileUrl || '').trim();
      if (!uploadRes.success || !isGoogleDriveFileUrl(fileLink)) {
        throw new Error(
          uploadRes.message ||
            `Gagal mengunggah file ${file.filename} ke Google Drive Admin (link file langsung tidak tersedia).`
        );
      }
      resolvedDriveFiles.push({
        filename: uploadRes.filename || file.filename,
        url: fileLink,
      });
    }
  }

  if (needsHostingerUpload) {
    const endpoint = String(siteCfg.hostingerUploadEndpointUrl || '').trim();
    const secret = String(siteCfg.hostingerUploadSecret || '').trim();
    if (!endpoint || !secret) {
      throw new Error(
        'Koneksi Server Resmi belum diatur. Buka Pengaturan Lanjutan > Metode & Link Pengiriman untuk mengatur endpoint upload.'
      );
    }
    if (builtExcelFiles.length === 0) {
      throw new Error('Tidak ada file Excel (.xlsm) yang dapat diunggah ke Server Resmi untuk pesanan ini.');
    }
    for (const file of builtExcelFiles) {
      const uploadRes = await uploadFileToHostinger(endpoint, secret, file);
      const fileLink = String(uploadRes.url || '').trim();
      if (!uploadRes.success || !isDirectServerFileUrl(fileLink)) {
        throw new Error(
          uploadRes.message ||
            `Gagal mengunggah file ${file.filename} ke Server Resmi (link file langsung tidak tersedia).`
        );
      }
      resolvedHostingerFiles.push({
        filename: uploadRes.filename || file.filename,
        url: fileLink,
      });
    }
  }

  // Setelah seluruh file siap/terunggah, barulah perpanjang atau terbitkan lisensi (anti-duplikat)
  if (!isRenewalOrAddSlot) {
    const addRes = await addLicense(mode, gasUrl, {
      license_key: newKey,
      nama_klien: clientLabel,
      expired_date: expiredDate,
      allowed_labs: payload.order.allowed_labs,
      kode_modul: kodeModul,
      nama_modul: namaModul,
      max_slots: 2 + extraSlotsAdd,
      email_klien: payload.order.email_pembeli,
      no_whatsapp: payload.order.no_whatsapp,
    });

    if (!addRes.success) {
      const alreadyExists = /sudah terdaftar|duplikat|already exists/i.test(String(addRes.message || ''));
      if (!alreadyExists) {
        throw new Error(addRes.message || 'Gagal menerbitkan kode lisensi baru.');
      }
    }
  } else {
    if (mode === 'demo') {
      const store = getDemoStore();
      const targetLic = store.licenses.find(
        (l) => l.license_key.trim().toUpperCase() === newKey
      );
      if (targetLic) {
        if (Number(payload.order.durasi_hari || 0) > 0) {
          expiredDate =
            payload.expiredDate !== undefined
              ? payload.expiredDate.trim()
              : addDaysToBaseIso(targetLic.expired_date || '', payload.order.durasi_hari);
          targetLic.expired_date = expiredDate;
        } else {
          expiredDate = targetLic.expired_date || expiredDate;
        }
        targetLic.status = 'Aktif';
        targetLic.max_slots = getLicenseMaxSlots(targetLic) + extraSlotsAdd;
        if (payload.order.email_pembeli) targetLic.email_klien = payload.order.email_pembeli;
        if (payload.order.no_whatsapp) targetLic.no_whatsapp = payload.order.no_whatsapp;
        saveDemoStore(store);
      }
    }
  }

  const excelAttachments: OrderExcelAttachment[] =
    wantsAttach && payload.attachExcelVba !== false ? builtExcelFiles : [];

  const driveModulUrl = resolvedDriveFiles.map((f) => f.url).join('\n');
  const hostingerModulUrl = resolvedHostingerFiles.map((f) => f.url).join('\n');
  const effectiveDeliveryMode: 'attach' | 'drive' | 'hostinger' = selectedModes.includes('attach')
    ? 'attach'
    : selectedModes.includes('drive')
    ? 'drive'
    : 'hostinger';
  const allSavedFileUrls = Array.from(
    new Set(
      [
        ...resolvedDriveFiles.map((f) => f.url),
        ...resolvedHostingerFiles.map((f) => f.url),
        ...parseFileUrlsText(safeLegacyFileModulUrl),
      ]
        .map((u) => String(u || '').trim())
        .filter(Boolean)
    )
  );
  const primaryFileUrl = allSavedFileUrls.join('\n');

  const now = formatNowTimestamp();
  let confirmedOrder = normalizeOrderRecord({
    ...payload.order,
    status: 'Dikonfirmasi',
    license_key: newKey,
    file_modul_url: primaryFileUrl,
    kode_modul: kodeModul,
    nama_modul: namaModul,
    dikonfirmasi_oleh: payload.adminUsername,
    catatan_admin:
      payload.catatan_admin ||
      (isRenewalOrAddSlot
        ? `Perpanjangan masa aktif lisensi ${newKey} berhasil dikonfirmasi.`
        : 'Lisensi diterbitkan dan file Excel VBA (.xlsm) dikirim ke email pembeli.'),
    waktu_konfirmasi: now,
  });

  try {
    const resp = await fetch('/api/orders/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_id: payload.order.order_id,
        license_key: newKey,
        file_modul_url: primaryFileUrl,
        dikonfirmasi_oleh: payload.adminUsername,
        catatan_admin: confirmedOrder.catatan_admin,
      }),
    });
    if (resp.ok) {
      const data = (await resp.json()) as { success?: boolean; order?: Partial<PurchaseOrder> };
      if (data.success && data.order) {
        confirmedOrder = normalizeOrderRecord({ ...confirmedOrder, ...data.order });
      }
    }
  } catch {
    // Tetap update cache lokal
  }

  let emailSent = false;
  let emailError = '';
  const effectiveGas = resolveEffectiveOrderGasUrl(mode, gasUrl);
  if (effectiveGas) {
    const gasRes = await tryGasOrderAction<GasOrderResponseBase & { expired_date?: string }>(
      effectiveGas,
      {
        action: 'confirm_order',
        spreadsheet_url: getSavedSpreadsheetUrl(),
        admin_email: OFFICIAL_ADMIN_EMAIL,
        admin_notify_emails: [...ADMIN_NOTIFY_EMAILS],
        order_id: confirmedOrder.order_id,
        email_pembeli: confirmedOrder.email_pembeli,
        nama_pembeli: confirmedOrder.nama_pembeli,
        no_whatsapp: confirmedOrder.no_whatsapp,
        instansi: confirmedOrder.instansi,
        paket_id: confirmedOrder.paket_id,
        paket_nama: confirmedOrder.paket_nama,
        durasi_hari: confirmedOrder.durasi_hari,
        allowed_labs: serializeAllowedLabs(confirmedOrder.allowed_labs),
        total_harga: confirmedOrder.total_harga,
        metode_pembayaran: confirmedOrder.metode_pembayaran,
        kode_modul: kodeModul,
        nama_modul: namaModul,
        license_key: newKey,
        file_modul_url: primaryFileUrl,
        drive_modul_url: driveModulUrl,
        drive_modul_files: resolvedDriveFiles,
        hostinger_modul_url: hostingerModulUrl,
        hostinger_modul_files: resolvedHostingerFiles,
        expired_date: isRenewalOrAddSlot && !payload.expiredDate ? '' : expiredDate,
        order_type: orderType,
        target_license_key: confirmedOrder.target_license_key || newKey,
        extra_slots: extraSlotsAdd,
        promo_code: confirmedOrder.promo_code || '',
        discount_amount: confirmedOrder.discount_amount || 0,
        dikonfirmasi_oleh: payload.adminUsername,
        catatan_admin: confirmedOrder.catatan_admin,
        waktu_dibuat: confirmedOrder.waktu_dibuat,
        waktu_konfirmasi: confirmedOrder.waktu_konfirmasi,
        delivery_mode: effectiveDeliveryMode,
        delivery_modes: selectedModes,
        skip_excel_attachment: skipAttachment,
        excel_attachments: excelAttachments,
      }
    );
    if (gasRes.ok) {
      emailSent = Boolean(gasRes.data.email_sent);
      emailError = String(gasRes.data.email_error || '').trim();
      if (!emailSent && !emailError) {
        emailError = 'Email lisensi tidak terkirim. Pastikan Code.gs v1.8.0 sudah di-deploy & MailApp diizinkan.';
      }
    } else {
      emailError = gasRes.error;
    }
  } else {
    emailError = 'Mode Demo Lokal aktif — email tidak dikirim.';
  }

  confirmedOrder.email_sent = emailSent;
  confirmedOrder.email_error = emailError || undefined;
  upsertLocalOrder(confirmedOrder);
  return {
    success: true,
    order: confirmedOrder,
    licenseKey: newKey,
    excelAttachments,
    emailSent,
    emailError: emailError || undefined,
    message: emailSent
      ? `Lisensi ${newKey} aktif & ${excelAttachments.length > 0 ? 'file Excel VBA (.xlsm) ' : ''}dikirim ke ${confirmedOrder.email_pembeli}.`
      : `Lisensi ${newKey} aktif untuk pesanan ${confirmedOrder.order_id}, tetapi email gagal dikirim (${emailError}).`,
  };
}

export async function testGasEmailDelivery(
  gasUrl: string,
  targetEmail?: string
): Promise<{
  success: boolean;
  authorized?: boolean;
  remainingQuota?: number;
  method?: string;
  error?: string;
  message: string;
}> {
  const effectiveGas = (gasUrl || getSavedGasUrl() || DEFAULT_GAS_URL).trim();
  const recipient = (targetEmail || OFFICIAL_ADMIN_EMAIL).trim();
  if (!effectiveGas) {
    return {
      success: false,
      message: 'URL Web App Google Apps Script (/exec) belum diisi.',
    };
  }
  try {
    const res = await postToGas<{
      success?: boolean;
      authorized?: boolean;
      remaining_quota?: number;
      method?: string;
      error?: string;
      message?: string;
    }>(effectiveGas, {
      action: 'test_email',
      target_email: recipient,
      spreadsheet_url: getSavedSpreadsheetUrl(),
    });
    const ok = Boolean(res?.success);
    return {
      success: ok,
      authorized: res?.authorized,
      remainingQuota: res?.remaining_quota,
      method: res?.method,
      error: res?.error,
      message:
        res?.message ||
        (ok
          ? `Email uji berhasil dikirim ke ${recipient}.`
          : `Gagal mengirim email uji: ${res?.error || 'Pastikan Code.gs v1.8.0 sudah di-deploy dan izin MailApp disetujui.'}`),
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
      message:
        err instanceof Error
          ? err.message
          : 'Gagal menghubungi Web App Google Apps Script.',
    };
  }
}

export async function resendOrderEmail(
  mode: 'gas' | 'demo',
  gasUrl: string,
  order: PurchaseOrder,
  includeExcelAttachments: boolean = true
): Promise<{
  success: boolean;
  order: PurchaseOrder;
  emailSent: boolean;
  emailError?: string;
  message: string;
}> {
  const effectiveGas = resolveEffectiveOrderGasUrl(mode, gasUrl);
  if (!effectiveGas) {
    const errMsg = 'Pengiriman ulang email membutuhkan koneksi Google Apps Script aktif.';
    return {
      success: false,
      order: { ...order, email_sent: false, email_error: errMsg },
      emailSent: false,
      emailError: errMsg,
      message: errMsg,
    };
  }

  const siteCfg = loadSiteConfig();
  const paymentMeta = (siteCfg.paymentMethods || []).find((m) => m.id === order.metode_pembayaran);
  const clientLabel = order.instansi
    ? `${order.nama_pembeli} (${order.instansi})`
    : order.nama_pembeli;
  const expiredDate = addDaysToToday(order.durasi_hari);

  const { isDirectServerFileUrl, isGoogleDriveFileUrl } = await import('./moduleUploadService');
  const savedFileUrl = String(order.file_modul_url || '').trim();
  const safeSavedFileUrl =
    isGoogleDriveFileUrl(savedFileUrl) || isDirectServerFileUrl(savedFileUrl)
      ? savedFileUrl
      : '';
  const inferLinkMode =
    includeExcelAttachments && safeSavedFileUrl && siteCfg.defaultExcelDeliveryMode !== 'attach'
      ? isGoogleDriveFileUrl(safeSavedFileUrl)
        ? 'drive'
        : 'hostinger'
      : 'attach';
  const resendSkipAttachment = inferLinkMode === 'drive' || inferLinkMode === 'hostinger';

  let excelAttachments: OrderExcelAttachment[] = [];
  if (!resendSkipAttachment && includeExcelAttachments && order.status === 'Dikonfirmasi' && order.license_key) {
    excelAttachments = await buildPersonalizedOrderExcelAttachments(
      order.kode_modul || 'AHA111',
      order.allowed_labs,
      siteCfg.catalogGroups,
      effectiveGas,
      {
        licenseKey: '',
        clientName: '',
        expiredDate: '',
        adminPassword: siteCfg.excelAdminPassword,
      }
    );
  }

  const gasRes = await tryGasOrderAction<GasOrderResponseBase>(effectiveGas, {
    action: 'resend_order_email',
    spreadsheet_url: getSavedSpreadsheetUrl(),
    admin_email: OFFICIAL_ADMIN_EMAIL,
    admin_notify_emails: [...ADMIN_NOTIFY_EMAILS],
    payment_target_number: paymentMeta?.nomorTujuan || OFFICIAL_BANK_BCA.nomorTujuan,
    payment_target_name: paymentMeta?.atasNama || OFFICIAL_BANK_BCA.atasNama,
    ...order,
    allowed_labs: serializeAllowedLabs(order.allowed_labs),
    expired_date: expiredDate,
    delivery_mode: inferLinkMode,
    skip_excel_attachment: resendSkipAttachment,
    excel_attachments: excelAttachments,
  });

  const emailSent = gasRes.ok ? Boolean(gasRes.data.email_sent) : false;
  const emailError = gasRes.ok
    ? String(gasRes.data.email_error || '').trim()
    : gasRes.error;
  const adminNotified = gasRes.ok ? Boolean(gasRes.data.admin_notified) : order.admin_notified;

  const updated = normalizeOrderRecord({
    ...order,
    email_sent: emailSent,
    email_error: emailError || undefined,
    admin_notified: adminNotified,
  });
  upsertLocalOrder(updated);

  return {
    success: emailSent,
    order: updated,
    emailSent,
    emailError: emailError || undefined,
    message: emailSent
      ? `Email untuk ${order.order_id} berhasil dikirim ulang ke ${order.email_pembeli}.`
      : `Gagal mengirim ulang email: ${emailError || 'Periksa izin MailApp dan deploy ulang Code.gs v1.8.0.'}`,
  };
}

export async function rejectOrderByAdmin(
  mode: 'gas' | 'demo',
  gasUrl: string,
  payload: {
    order: PurchaseOrder;
    adminUsername: string;
    catatan_admin: string;
  }
): Promise<{ success: boolean; order: PurchaseOrder; message: string }> {
  const now = formatNowTimestamp();
  let rejectedOrder = normalizeOrderRecord({
    ...payload.order,
    status: 'Ditolak',
    dikonfirmasi_oleh: payload.adminUsername,
    catatan_admin: payload.catatan_admin.trim() || 'Pembayaran tidak ditemukan atau belum sesuai.',
    waktu_konfirmasi: now,
  });

  try {
    const resp = await fetch('/api/orders/reject', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_id: payload.order.order_id,
        dikonfirmasi_oleh: payload.adminUsername,
        catatan_admin: rejectedOrder.catatan_admin,
      }),
    });
    if (resp.ok) {
      const data = (await resp.json()) as { success?: boolean; order?: Partial<PurchaseOrder> };
      if (data.success && data.order) {
        rejectedOrder = normalizeOrderRecord(data.order);
      }
    }
  } catch {
    // Tetap simpan ke cache lokal
  }

  let emailSent: boolean | undefined;
  let emailError: string | undefined;
  const effectiveGas = resolveEffectiveOrderGasUrl(mode, gasUrl);
  if (effectiveGas) {
    const gasRes = await tryGasOrderAction<GasOrderResponseBase>(effectiveGas, {
      action: 'reject_order',
      spreadsheet_url: getSavedSpreadsheetUrl(),
      admin_email: OFFICIAL_ADMIN_EMAIL,
      order_id: rejectedOrder.order_id,
      nama_pembeli: rejectedOrder.nama_pembeli,
      email_pembeli: rejectedOrder.email_pembeli,
      instansi: rejectedOrder.instansi,
      nama_modul: rejectedOrder.nama_modul || rejectedOrder.paket_nama,
      total_harga: rejectedOrder.total_harga,
      metode_pembayaran: rejectedOrder.metode_pembayaran,
      dikonfirmasi_oleh: payload.adminUsername,
      catatan_admin: rejectedOrder.catatan_admin,
      waktu_konfirmasi: rejectedOrder.waktu_konfirmasi,
    });
    if (gasRes.ok) {
      emailSent = typeof gasRes.data.email_sent === 'boolean' ? gasRes.data.email_sent : undefined;
      emailError = String(gasRes.data.email_error || '').trim() || undefined;
    } else {
      emailSent = false;
      emailError = gasRes.error || 'Gagal menghubungi Google Apps Script untuk mengirim email.';
    }
  }

  if (emailSent !== undefined || emailError !== undefined) {
    rejectedOrder = normalizeOrderRecord({
      ...rejectedOrder,
      email_sent: emailSent,
      email_error: emailError,
    });
  }

  upsertLocalOrder(rejectedOrder);
  const msg =
    emailSent === true
      ? `Pesanan ${rejectedOrder.order_id} ditolak & email penjelasan terkirim ke ${rejectedOrder.email_pembeli}.`
      : emailSent === false
      ? `Pesanan ${rejectedOrder.order_id} ditolak, namun email gagal dikirim${emailError ? `: ${emailError}` : '.'}`
      : `Pesanan ${rejectedOrder.order_id} ditolak.`;

  return {
    success: true,
    order: rejectedOrder,
    message: msg,
  };
}

export async function cancelOrderConfirmByAdmin(
  mode: 'gas' | 'demo',
  gasUrl: string,
  payload: {
    order: PurchaseOrder;
    adminUsername: string;
    catatan_admin: string;
    revokeLicense: boolean;
    notifyBuyer: boolean;
  }
): Promise<{
  success: boolean;
  order: PurchaseOrder;
  gasSynced: boolean;
  emailSent?: boolean;
  emailError?: string;
  message: string;
}> {
  const hasPaymentProof = Boolean(
    String(payload.order.referensi_pembayaran || '').trim() ||
    String(payload.order.waktu_bayar || '').trim() ||
    String(payload.order.bukti_bayar || '').trim()
  );
  const nextStatus: PurchaseOrder['status'] = hasPaymentProof
    ? 'Menunggu Konfirmasi Admin'
    : 'Menunggu Pembayaran';
  const now = formatNowTimestamp();
  const reason =
    payload.catatan_admin.trim() ||
    'Konfirmasi pembayaran dibatalkan oleh admin untuk verifikasi ulang.';
  const existingKey = String(payload.order.license_key || '').trim().toUpperCase();
  const shouldRevoke = Boolean(payload.revokeLicense && existingKey);

  if (shouldRevoke && mode === 'demo') {
    const store = getDemoStore();
    store.licenses = store.licenses.filter((l) => l.license_key.toUpperCase() !== existingKey);
    saveDemoStore(store);
  }

  let revertedOrder = normalizeOrderRecord({
    ...payload.order,
    status: nextStatus,
    license_key: shouldRevoke ? '' : payload.order.license_key,
    file_modul_url: shouldRevoke ? '' : payload.order.file_modul_url,
    dikonfirmasi_oleh: payload.adminUsername,
    catatan_admin: reason,
    waktu_konfirmasi: now,
  });

  try {
    const resp = await fetch('/api/orders/cancel-confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_id: payload.order.order_id,
        next_status: nextStatus,
        revoke_license: shouldRevoke,
        dikonfirmasi_oleh: payload.adminUsername,
        catatan_admin: reason,
      }),
    });
    if (resp.ok) {
      const data = (await resp.json()) as { success?: boolean; order?: Partial<PurchaseOrder> };
      if (data.success && data.order) {
        revertedOrder = normalizeOrderRecord({ ...revertedOrder, ...data.order });
      }
    }
  } catch {
    // Tetap simpan ke cache lokal
  }

  let gasSynced = mode !== 'gas';
  let emailSent: boolean | undefined;
  let emailError: string | undefined;
  const effectiveGas = resolveEffectiveOrderGasUrl(mode, gasUrl);
  if (effectiveGas) {
    const gasRes = await tryGasOrderAction<GasOrderResponseBase & { next_status?: string }>(
      effectiveGas,
      {
        action: 'cancel_confirm_order',
        spreadsheet_url: getSavedSpreadsheetUrl(),
        admin_email: OFFICIAL_ADMIN_EMAIL,
        order_id: revertedOrder.order_id,
        nama_pembeli: revertedOrder.nama_pembeli,
        email_pembeli: revertedOrder.email_pembeli,
        instansi: revertedOrder.instansi,
        nama_modul: revertedOrder.nama_modul || revertedOrder.paket_nama,
        total_harga: revertedOrder.total_harga,
        metode_pembayaran: revertedOrder.metode_pembayaran,
        referensi_pembayaran: revertedOrder.referensi_pembayaran,
        waktu_bayar: revertedOrder.waktu_bayar,
        license_key: existingKey,
        next_status: nextStatus,
        revoke_license: shouldRevoke,
        notify_buyer: Boolean(payload.notifyBuyer),
        dikonfirmasi_oleh: payload.adminUsername,
        catatan_admin: reason,
        waktu_konfirmasi: now,
      }
    );
    if (gasRes.ok) {
      gasSynced = true;
      if (
        gasRes.data.next_status === 'Menunggu Pembayaran' ||
        gasRes.data.next_status === 'Menunggu Konfirmasi Admin'
      ) {
        revertedOrder = normalizeOrderRecord({
          ...revertedOrder,
          status: gasRes.data.next_status,
        });
      }
      if (payload.notifyBuyer) {
        emailSent = typeof gasRes.data.email_sent === 'boolean' ? gasRes.data.email_sent : false;
        emailError = String(gasRes.data.email_error || '').trim() || undefined;
      }
    } else {
      gasSynced = false;
      const rawErr = String(gasRes.error || '').trim();
      const isOutdatedGas = /Parameter action tidak valid|tidak dikenal|unknown/i.test(rawErr);
      emailError = isOutdatedGas
        ? 'Skrip Google Apps Script (Code.gs) belum diperbarui. Salin Code.gs terbaru lalu klik Deploy > Manage deployments > Edit > New version.'
        : rawErr || 'Gagal menghubungi Google Apps Script untuk membatalkan konfirmasi & mengirim email.';
      if (payload.notifyBuyer) {
        emailSent = false;
      }
    }
  } else if (payload.notifyBuyer) {
    emailSent = false;
    emailError = 'Mode Demo Lokal aktif — email tidak dikirim.';
  }

  revertedOrder = normalizeOrderRecord({
    ...revertedOrder,
    email_sent: emailSent,
    email_error: emailError,
  });

  upsertLocalOrder(revertedOrder);
  const baseMsg = gasSynced
    ? `Konfirmasi pembayaran ${revertedOrder.order_id} dibatalkan (kembali ke ${revertedOrder.status})${
        shouldRevoke ? ` & lisensi ${existingKey} dicabut` : ''
      }.`
    : `Konfirmasi pembayaran ${revertedOrder.order_id} hanya berubah lokal (belum tersinkron ke Google Sheets): ${emailError || 'Periksa deployment Code.gs.'}`;
  const msg =
    gasSynced && payload.notifyBuyer
      ? emailSent === true
        ? `${baseMsg} Email pemberitahuan terkirim ke ${revertedOrder.email_pembeli}.`
        : `${baseMsg} Namun email gagal dikirim${emailError ? `: ${emailError}` : '.'}`
      : baseMsg;

  return {
    success: true,
    order: revertedOrder,
    gasSynced,
    emailSent,
    emailError,
    message: msg,
  };
}

export async function deleteOrderByAdmin(
  mode: 'gas' | 'demo',
  gasUrl: string,
  orderId: string,
  orderHint?: Partial<Pick<PurchaseOrder, 'license_key' | 'order_type' | 'target_license_key'>>
): Promise<{
  success: boolean;
  message: string;
  deletedLicenseKey?: string;
  deletedLicenses?: number;
  deletedUsageLogs?: number;
  deletedActivityLogs?: number;
  gasSynced?: boolean;
}> {
  const localOrders = getLocalOrders();
  const matchedOrder = localOrders.find((o) => o.order_id === orderId);
  const licenseKey = String(orderHint?.license_key || matchedOrder?.license_key || '')
    .trim()
    .toUpperCase();
  const orderType = String(orderHint?.order_type || matchedOrder?.order_type || '')
    .trim()
    .toLowerCase();
  const targetKey = String(
    orderHint?.target_license_key || matchedOrder?.target_license_key || ''
  )
    .trim()
    .toUpperCase();
  const isRenewalOrSlot =
    orderType === 'renewal' ||
    orderType === 'add_slot' ||
    (Boolean(targetKey) && targetKey === licenseKey);
  const sharedByOtherLocalOrder = Boolean(
    licenseKey &&
      localOrders.some(
        (o) =>
          o.order_id !== orderId &&
          String(o.license_key || '').trim().toUpperCase() === licenseKey
      )
  );
  const shouldCascade = Boolean(licenseKey && !isRenewalOrSlot && !sharedByOtherLocalOrder);

  try {
    await fetch(`/api/orders?order_id=${encodeURIComponent(orderId)}`, {
      method: 'DELETE',
    });
  } catch {
    // Abaikan jika server lokal tidak aktif
  }

  let gasSynced = mode !== 'gas';
  let gasMessage = '';
  let deletedLicenseKey = shouldCascade ? licenseKey : undefined;
  let deletedLicenses = 0;
  let deletedUsageLogs = 0;
  let deletedActivityLogs = 0;

  const effectiveGas = resolveEffectiveOrderGasUrl(mode, gasUrl);
  if (effectiveGas) {
    const gasRes = await tryGasOrderAction<
      GasOrderResponseBase & {
        deleted_license_key?: string;
        deleted_licenses?: number;
        deleted_usage_logs?: number;
        deleted_activity_logs?: number;
      }
    >(effectiveGas, {
      action: 'delete_order',
      spreadsheet_url: getSavedSpreadsheetUrl(),
      order_id: orderId,
      license_key: licenseKey,
      order_type: orderType,
      target_license_key: targetKey,
      delete_license_and_logs: !isRenewalOrSlot && !sharedByOtherLocalOrder,
    });
    if (gasRes.ok) {
      gasSynced = true;
      if (gasRes.data.message) gasMessage = String(gasRes.data.message);
      if (typeof gasRes.data.deleted_license_key === 'string') {
        deletedLicenseKey = gasRes.data.deleted_license_key || undefined;
      }
      if (typeof gasRes.data.deleted_licenses === 'number') {
        deletedLicenses = gasRes.data.deleted_licenses;
      }
      if (typeof gasRes.data.deleted_usage_logs === 'number') {
        deletedUsageLogs = gasRes.data.deleted_usage_logs;
      }
      if (typeof gasRes.data.deleted_activity_logs === 'number') {
        deletedActivityLogs = gasRes.data.deleted_activity_logs;
      }
    } else {
      gasSynced = false;
    }
  }

  const nextOrders = localOrders.filter((o) => o.order_id !== orderId);
  saveLocalOrders(nextOrders);

  if (shouldCascade && licenseKey) {
    const store = getDemoStore();
    const beforeLic = store.licenses.length;
    const beforeUsage = (store.usageHistory || []).length;
    const beforeLogs = store.logs.length;

    store.licenses = store.licenses.filter(
      (l) => String(l.license_key || '').trim().toUpperCase() !== licenseKey
    );
    store.usageHistory = (store.usageHistory || []).filter(
      (h) => String(h.license_key || '').trim().toUpperCase() !== licenseKey
    );
    store.logs = store.logs.filter(
      (l) => String(l.license_key || '').trim().toUpperCase() !== licenseKey
    );
    saveDemoStore(store);

    try {
      const rawPortalLogs = localStorage.getItem(PORTAL_LOGS_STORAGE_KEY);
      if (rawPortalLogs) {
        const parsed = JSON.parse(rawPortalLogs) as Array<{ license_key?: string }>;
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter(
            (r) => String(r?.license_key || '').trim().toUpperCase() !== licenseKey
          );
          localStorage.setItem(PORTAL_LOGS_STORAGE_KEY, JSON.stringify(filtered));
        }
      }
    } catch {
      // Abaikan jika gagal membersihkan cache log portal
    }

    if (mode === 'demo' || !gasSynced) {
      deletedLicenses = beforeLic - store.licenses.length;
      deletedUsageLogs = beforeUsage - (store.usageHistory || []).length;
      deletedActivityLogs = beforeLogs - store.logs.length;
    }
  }

  let message = gasMessage;
  if (!message) {
    if (shouldCascade && licenseKey) {
      message = `Pesanan ${orderId} dihapus beserta lisensi ${licenseKey} (${deletedLicenses} lisensi, ${deletedUsageLogs} Log Lisensi, ${deletedActivityLogs} Log Aktivitas).`;
    } else if (isRenewalOrSlot && licenseKey) {
      message = `Pesanan ${orderId} dihapus. Lisensi perpanjangan ${licenseKey} tetap aman.`;
    } else if (sharedByOtherLocalOrder && licenseKey) {
      message = `Pesanan ${orderId} dihapus. Lisensi ${licenseKey} tetap disimpan karena masih terkait pesanan lain.`;
    } else {
      message = `Pesanan ${orderId} dihapus.`;
    }
  }

  return {
    success: true,
    message,
    deletedLicenseKey,
    deletedLicenses,
    deletedUsageLogs,
    deletedActivityLogs,
    gasSynced,
  };
}

export interface LicenseLookupInfo {
  found: boolean;
  license_key: string;
  nama_klien: string;
  status: string;
  expired_date: string;
  used_slots: number;
  max_slots: number;
  allowed_labs: LabId[];
  kode_modul: string;
}

export async function lookupLicenseForRenewal(
  mode: 'gas' | 'demo',
  gasUrl: string,
  licenseKey: string
): Promise<{ success: boolean; info?: LicenseLookupInfo; message: string }> {
  const key = licenseKey.trim().toUpperCase();
  if (!key) return { success: false, message: 'Masukkan kode lisensi terlebih dahulu.' };

  if (mode === 'demo' || !gasUrl.trim()) {
    const store = getDemoStore();
    const found = store.licenses.find((l) => l.license_key.toUpperCase() === key);
    if (!found) {
      return { success: false, message: 'Kode lisensi tidak ditemukan di database lokal.' };
    }
    return {
      success: true,
      message: 'Lisensi ditemukan.',
      info: {
        found: true,
        license_key: found.license_key,
        nama_klien: found.nama_klien,
        status: found.status,
        expired_date: found.expired_date,
        used_slots: getLicenseUsedSlotsCount(found),
        max_slots: getLicenseMaxSlots(found),
        allowed_labs: normalizeAllowedLabs(found.allowed_labs),
        kode_modul: found.kode_modul || extractModuleCodeFromKey(found.license_key),
      },
    };
  }

  const res = await postToGas<{
    success: boolean;
    found?: boolean;
    license_key?: string;
    nama_klien?: string;
    status?: string;
    expired_date?: string;
    used_slots?: number;
    max_slots?: number;
    allowed_labs?: LabId[];
    kode_modul?: string;
    message?: string;
  }>(gasUrl, {
    action: 'lookup_license',
    license_key: key,
    spreadsheet_url: getSavedSpreadsheetUrl(),
  });

  if (!res.success || !res.found) {
    return { success: false, message: res.message || 'Kode lisensi tidak ditemukan.' };
  }

  return {
    success: true,
    message: 'Lisensi ditemukan.',
    info: {
      found: true,
      license_key: res.license_key || key,
      nama_klien: res.nama_klien || '',
      status: res.status || 'Aktif',
      expired_date: res.expired_date || '',
      used_slots: Number(res.used_slots || 0),
      max_slots: Math.max(2, Number(res.max_slots || 2) || 2),
      allowed_labs: normalizeAllowedLabs(res.allowed_labs),
      kode_modul: res.kode_modul || extractModuleCodeFromKey(key),
    },
  };
}

export async function sendLicenseReminderEmail(
  mode: 'gas' | 'demo',
  gasUrl: string,
  payload: { license_key: string; email_klien?: string; custom_message?: string }
): Promise<{ success: boolean; message: string; email_to?: string }> {
  const key = payload.license_key.trim().toUpperCase();
  if (mode === 'demo') {
    const store = getDemoStore();
    const target = store.licenses.find((l) => l.license_key.toUpperCase() === key);
    if (!target) return { success: false, message: 'Lisensi tidak ditemukan.' };
    const emailTo = (payload.email_klien || target.email_klien || '').trim();
    if (!emailTo || !emailTo.includes('@')) {
      return { success: false, message: 'Isi alamat Email Klien pada lisensi ini terlebih dahulu.' };
    }
    target.last_reminder_at = formatNowTimestamp();
    saveDemoStore(store);
    return {
      success: true,
      email_to: emailTo,
      message: `Simulasi Demo: Pengingat perpanjangan untuk ${key} dicatat menuju ${emailTo}.`,
    };
  }

  const res = await postToGas<{
    success: boolean;
    email_sent?: boolean;
    email_to?: string;
    message?: string;
  }>(gasUrl, {
    action: 'send_license_reminder',
    license_key: key,
    email_klien: payload.email_klien || '',
    custom_message: payload.custom_message || '',
    spreadsheet_url: getSavedSpreadsheetUrl(),
  });
  return {
    success: Boolean(res.success),
    email_to: res.email_to,
    message: res.message || (res.success ? 'Email pengingat terkirim.' : 'Gagal mengirim email pengingat.'),
  };
}

export async function triggerAutoExpiryReminders(
  mode: 'gas' | 'demo',
  gasUrl: string,
  options:
    | number
    | {
        daysAhead?: number;
        channel?: 'both' | 'email' | 'whatsapp';
        actorUsername?: string;
        forceResend?: boolean;
      } = 14
): Promise<{
  success: boolean;
  sent_count: number;
  email_sent?: number;
  wa_sent?: number;
  skipped_count?: number;
  message: string;
}> {
  const opts = typeof options === 'number' ? { daysAhead: options } : options;
  const siteCfg = typeof window !== 'undefined' ? loadSiteConfig() : null;
  const daysAhead = Math.max(
    1,
    Number(opts.daysAhead ?? siteCfg?.expiryReminder?.daysBefore ?? 14) || 14
  );
  const channel = opts.channel || 'both';
  const forceResend = Boolean(opts.forceResend);

  if (mode === 'demo') {
    const store = getDemoStore();
    let emailSent = 0;
    let waSent = 0;
    let skipped = 0;
    const nowStr = formatNowTimestamp();
    const todayDate = nowStr.slice(0, 10);
    const wantEmail =
      channel === 'both' || channel === 'email'
        ? siteCfg?.expiryReminder?.autoEmailEnabled !== false
        : false;
    const wantWa =
      channel === 'both' || channel === 'whatsapp'
        ? Boolean(siteCfg?.expiryReminder?.autoWhatsappEnabled)
        : false;

    store.licenses.forEach((l) => {
      if (l.status !== 'Aktif') return;
      const days = getLicenseDaysRemaining(l.expired_date);
      if (days === null || days > daysAhead || days < -3) return;
      if (!forceResend && l.last_reminder_at && l.last_reminder_at.slice(0, 10) === todayDate) {
        skipped++;
        return;
      }
      let touched = false;
      if (wantEmail && l.email_klien && l.email_klien.includes('@')) {
        emailSent++;
        touched = true;
      }
      if (wantWa && toWhatsappWaMeNumber(l.no_whatsapp)) {
        waSent++;
        touched = true;
      }
      if (touched) {
        l.last_reminder_at = nowStr;
      } else {
        skipped++;
      }
    });
    saveDemoStore(store);
    const total = emailSent + waSent;
    return {
      success: true,
      sent_count: total,
      email_sent: emailSent,
      wa_sent: waSent,
      skipped_count: skipped,
      message: `Mode Demo (H-${daysAhead}): ${emailSent} Email & ${waSent} WhatsApp pengingat diproses (${skipped} dilewati).`,
    };
  }

  const res = await postToGas<{
    success: boolean;
    sent_count?: number;
    email_sent?: number;
    wa_sent?: number;
    skipped_count?: number;
    message?: string;
  }>(gasUrl, {
    action: 'send_expiry_reminders',
    actor_username: opts.actorUsername || '',
    days_ahead: daysAhead,
    channel,
    force_resend: forceResend,
    manual: true,
    spreadsheet_url: getSavedSpreadsheetUrl(),
  });
  return {
    success: Boolean(res.success),
    sent_count: Number(res.sent_count || 0),
    email_sent: Number(res.email_sent || 0),
    wa_sent: Number(res.wa_sent || 0),
    skipped_count: Number(res.skipped_count || 0),
    message: res.message || 'Proses pengingat otomatis selesai.',
  };
}

export async function installExpiryReminderTriggerRemote(
  mode: 'gas' | 'demo',
  gasUrl: string,
  actorUsername: string,
  dailyHour = 8,
  enabled = true
): Promise<{ success: boolean; message: string }> {
  if (mode === 'demo') {
    return {
      success: true,
      message: enabled
        ? `Mode Demo: Jadwal pengingat otomatis harian disetel pukul ${String(dailyHour).padStart(2, '0')}:00 WIB.`
        : 'Mode Demo: Pengingat otomatis harian dinonaktifkan.',
    };
  }
  const res = await postToGas<{ success: boolean; message?: string }>(gasUrl, {
    action: 'install_expiry_trigger',
    actor_username: actorUsername,
    daily_hour: dailyHour,
    enabled,
    spreadsheet_url: getSavedSpreadsheetUrl(),
  });
  return {
    success: Boolean(res.success),
    message:
      res.message ||
      (res.success
        ? 'Jadwal trigger harian pengingat otomatis berhasil diperbarui.'
        : 'Gagal memperbarui trigger harian di Google Apps Script.'),
  };
}

export interface BuyerRedownloadItem {
  url: string;
  source: 'Google Drive' | 'Server Resmi';
  filename: string;
}

export interface BuyerRedownloadResult {
  success: boolean;
  found: boolean;
  message: string;
  rate_limited?: boolean;
  retry_after_seconds?: number;
  failed_attempts?: number;
  remaining_attempts?: number;
  order_id?: string;
  module_name?: string;
  license?: {
    license_key: string;
    nama_klien: string;
    status: string;
    expired_date: string;
    allowed_labs: LabId[];
    kode_modul: string;
    used_slots: number;
    max_slots: number;
  };
  downloads: BuyerRedownloadItem[];
}

export interface BuyerRedownloadSecurityOptions {
  rateLimitEnabled?: boolean;
  maxFailedAttempts?: number;
  lockoutMinutes?: number;
  logRedownloads?: boolean;
}

export interface RedownloadLogEntry {
  waktu: string;
  license_key: string;
  device_id: string;
  masked_email: string;
  hasil: string;
}

const PORTAL_RL_STORAGE_KEY = 'aha_portal_redownload_rl_v1';
const PORTAL_LOGS_STORAGE_KEY = 'aha_portal_redownload_logs_v1';

export function maskEmailForLog(email: string): string {
  const clean = String(email || '').trim().toLowerCase();
  const parts = clean.split('@');
  if (parts.length !== 2) return clean ? '***' : '-';
  const [local, domain] = parts;
  const vis = local.length <= 2 ? local.charAt(0) : local.slice(0, 2);
  return `${vis}***@${domain}`;
}

function getPortalAttemptKey(licenseKey: string, email: string): string {
  return `${licenseKey.trim().toUpperCase()}|${email.trim().toLowerCase()}`;
}

interface PortalRateRecord {
  count: number;
  lockedUntilMs: number;
  updatedAtMs: number;
}

function readPortalRateMap(): Record<string, PortalRateRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PORTAL_RL_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, PortalRateRecord>) : {};
  } catch {
    return {};
  }
}

function writePortalRateMap(map: Record<string, PortalRateRecord>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PORTAL_RL_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Abaikan jika penyimpanan penuh
  }
}

function formatNowLogTime(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function getLocalRedownloadLogs(): RedownloadLogEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PORTAL_LOGS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as RedownloadLogEntry[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function appendLocalRedownloadLog(
  licenseKey: string,
  email: string,
  hasil: string
): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getLocalRedownloadLogs();
    const next: RedownloadLogEntry[] = [
      {
        waktu: formatNowLogTime(),
        license_key: licenseKey.trim().toUpperCase() || '-',
        device_id: 'PORTAL-UNDUH',
        masked_email: maskEmailForLog(email),
        hasil,
      },
      ...current,
    ].slice(0, 100);
    window.localStorage.setItem(PORTAL_LOGS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Abaikan jika penyimpanan penuh
  }
}

export async function fetchPortalRedownloadLogs(
  mode: 'gas' | 'demo',
  gasUrl: string,
  limit = 50
): Promise<{ logs: RedownloadLogEntry[]; source: 'gas' | 'local' }> {
  const localLogs = getLocalRedownloadLogs();
  if (mode === 'gas' && gasUrl.trim()) {
    try {
      const res = await postToGas<{
        success?: boolean;
        logs?: RedownloadLogEntry[];
      }>(gasUrl.trim(), {
        action: 'get_redownload_logs',
        limit,
        spreadsheet_url: getSavedSpreadsheetUrl(),
      });
      if (res?.success && Array.isArray(res.logs)) {
        return { logs: res.logs.slice(0, limit), source: 'gas' };
      }
    } catch {
      // Fallback ke log lokal bila endpoint belum di-deploy
    }
  }
  return { logs: localLogs.slice(0, limit), source: 'local' };
}

function isSafeClientDownloadUrl(url: string): boolean {
  const s = String(url || '').trim();
  if (!/^https?:\/\//i.test(s)) return false;
  if (/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\//i.test(s)) return false;
  if (
    /drive\.google\.com\/file\/d\/[A-Za-z0-9_-]{10,}/i.test(s) ||
    /drive\.google\.com\/uc\?.*id=[A-Za-z0-9_-]{10,}/i.test(s) ||
    /drive\.google\.com\/open\?.*id=[A-Za-z0-9_-]{10,}/i.test(s)
  ) {
    return true;
  }
  const pathPart = s.split(/[?#]/)[0];
  if (pathPart && !pathPart.endsWith('/') && /\.(xlsm|xlsx|zip)$/i.test(pathPart)) {
    return true;
  }
  return /[?&](file|download|filename)=[^&#]*\.(xlsm|xlsx|zip)(?:&|$)/i.test(s);
}

function extractClientDownloadLabel(url: string, fallback = 'File Modul (.xlsm)'): string {
  const s = String(url || '').trim();
  if (/drive\.google\.com/i.test(s)) return fallback;
  try {
    const pathPart = s.split(/[?#]/)[0];
    const last = decodeURIComponent(pathPart.split('/').pop() || '');
    if (last && /\.(xlsm|xlsx|zip)$/i.test(last)) return last;
  } catch {
    // ignore decode error
  }
  return fallback;
}

export async function buyerRedownloadByLicenseAndEmail(
  licenseKey: string,
  email: string,
  mode: 'gas' | 'demo',
  gasUrl: string,
  securityOptions?: BuyerRedownloadSecurityOptions
): Promise<BuyerRedownloadResult> {
  const cleanKey = licenseKey.trim().toUpperCase();
  const cleanEmail = email.trim().toLowerCase();
  const rateLimitEnabled = securityOptions?.rateLimitEnabled !== false;
  const maxFailed = Math.max(2, Math.min(20, Math.round(securityOptions?.maxFailedAttempts ?? 5)));
  const lockoutMinutes = Math.max(1, Math.min(120, Math.round(securityOptions?.lockoutMinutes ?? 15)));
  const logRedownloads = securityOptions?.logRedownloads !== false;

  if (!cleanKey || !cleanEmail) {
    return {
      success: false,
      found: false,
      message: 'Kode Lisensi dan Email pembeli wajib diisi keduanya.',
      downloads: [],
    };
  }
  if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
    return {
      success: false,
      found: false,
      message: 'Format email pembeli tidak valid.',
      downloads: [],
    };
  }

  // Pemeriksaan rate limit lokal agar percobaan berulang langsung ditahan
  const attemptKey = getPortalAttemptKey(cleanKey, cleanEmail);
  const nowMs = Date.now();
  const rateMap = readPortalRateMap();
  const existingRec = rateMap[attemptKey];
  if (rateLimitEnabled && existingRec?.lockedUntilMs && existingRec.lockedUntilMs > nowMs) {
    const retryAfterSec = Math.max(1, Math.ceil((existingRec.lockedUntilMs - nowMs) / 1000));
    const remainMin = Math.max(1, Math.ceil(retryAfterSec / 60));
    if (logRedownloads) {
      appendLocalRedownloadLog(
        cleanKey,
        cleanEmail,
        `DIBATASI: Terlalu banyak percobaan gagal (tunggu ${remainMin} menit)`
      );
    }
    return {
      success: false,
      found: false,
      rate_limited: true,
      retry_after_seconds: retryAfterSec,
      message: `Terlalu banyak percobaan verifikasi gagal. Silakan tunggu sekitar ${remainMin} menit sebelum mencoba lagi.`,
      downloads: [],
    };
  }

  const recordFailureLocal = (): {
    locked: boolean;
    failedCount: number;
    remaining: number;
    retryAfterSec: number;
  } => {
    const map = readPortalRateMap();
    const prev = map[attemptKey];
    const windowMs = lockoutMinutes * 60 * 1000;
    const baseCount = prev && nowMs - prev.updatedAtMs < windowMs ? prev.count : 0;
    const failedCount = baseCount + 1;
    const locked = rateLimitEnabled && failedCount >= maxFailed;
    map[attemptKey] = {
      count: locked ? 0 : failedCount,
      lockedUntilMs: locked ? nowMs + windowMs : 0,
      updatedAtMs: nowMs,
    };
    writePortalRateMap(map);
    return {
      locked,
      failedCount,
      remaining: Math.max(0, maxFailed - failedCount),
      retryAfterSec: lockoutMinutes * 60,
    };
  };

  const clearFailureLocal = (): void => {
    const map = readPortalRateMap();
    if (map[attemptKey]) {
      delete map[attemptKey];
      writePortalRateMap(map);
    }
  };

  if (mode === 'gas' && gasUrl.trim()) {
    const res = await postToGas<{
      success: boolean;
      found?: boolean;
      message?: string;
      rate_limited?: boolean;
      retry_after_seconds?: number;
      failed_attempts?: number;
      remaining_attempts?: number;
      order_id?: string;
      module_name?: string;
      license?: BuyerRedownloadResult['license'];
      downloads?: Array<{ url?: string; source?: string; filename?: string }>;
    }>(gasUrl.trim(), {
      action: 'buyer_redownload',
      license_key: cleanKey,
      email: cleanEmail,
      rate_limit_enabled: rateLimitEnabled,
      max_failed_attempts: maxFailed,
      lockout_minutes: lockoutMinutes,
      log_redownloads: logRedownloads,
      spreadsheet_url: getSavedSpreadsheetUrl(),
    });

    if (res && !res.success && (res.message || '').toLowerCase().includes('action tidak valid')) {
      return {
        success: false,
        found: false,
        message:
          'Endpoint Portal Unduh Ulang belum aktif di Google Apps Script. Mohon perbarui & Deploy Code.gs v1.8.0.',
        downloads: [],
      };
    }

    if (!res?.success) {
      if (res?.rate_limited) {
        const retrySec = Number(res.retry_after_seconds || lockoutMinutes * 60);
        const map = readPortalRateMap();
        map[attemptKey] = {
          count: 0,
          lockedUntilMs: Date.now() + retrySec * 1000,
          updatedAtMs: Date.now(),
        };
        writePortalRateMap(map);
        if (logRedownloads) {
          appendLocalRedownloadLog(
            cleanKey,
            cleanEmail,
            `DIBATASI: Terkunci sementara (${Math.max(1, Math.ceil(retrySec / 60))} menit)`
          );
        }
        return {
          success: false,
          found: false,
          rate_limited: true,
          retry_after_seconds: retrySec,
          failed_attempts: res.failed_attempts,
          remaining_attempts: 0,
          message:
            res.message ||
            `Terlalu banyak percobaan verifikasi gagal. Silakan tunggu ${Math.max(1, Math.ceil(retrySec / 60))} menit.`,
          downloads: [],
        };
      }

      const failState = recordFailureLocal();
      if (logRedownloads) {
        appendLocalRedownloadLog(
          cleanKey,
          cleanEmail,
          failState.locked
            ? `DIBATASI: ${failState.failedCount}x gagal, terkunci ${lockoutMinutes} menit`
            : `GAGAL: Verifikasi portal tidak cocok (percobaan ke-${failState.failedCount})`
        );
      }
      return {
        success: false,
        found: false,
        rate_limited: failState.locked,
        retry_after_seconds: failState.locked ? failState.retryAfterSec : undefined,
        failed_attempts: res?.failed_attempts ?? failState.failedCount,
        remaining_attempts: res?.remaining_attempts ?? failState.remaining,
        message:
          res?.message ||
          (failState.locked
            ? `Terlalu banyak percobaan verifikasi gagal (${maxFailed}x). Akses dikunci sementara selama ${lockoutMinutes} menit.`
            : `Kombinasi Kode Lisensi dan Email pembeli tidak cocok atau belum terkonfirmasi.${rateLimitEnabled ? ` Sisa percobaan: ${failState.remaining}x.` : ''}`),
        downloads: [],
      };
    }

    clearFailureLocal();

    const safeDownloads: BuyerRedownloadItem[] = [];
    const seen = new Set<string>();
    for (const item of res?.downloads || []) {
      const u = String(item?.url || '').trim();
      if (!u || seen.has(u) || !isSafeClientDownloadUrl(u)) continue;
      seen.add(u);
      safeDownloads.push({
        url: u,
        source: /drive\.google\.com/i.test(u) ? 'Google Drive' : 'Server Resmi',
        filename: String(item?.filename || '').trim() || extractClientDownloadLabel(u),
      });
    }

    if (logRedownloads && res.license) {
      const stLow = String(res.license.status || '').trim().toLowerCase();
      const blocked = stLow === 'diblokir' || stLow === 'nonaktif' || stLow === 'blokir';
      appendLocalRedownloadLog(
        res.license.license_key,
        cleanEmail,
        blocked
          ? `DITOLAK: Status lisensi ${res.license.status}`
          : `UNDUH ULANG BERHASIL${res.module_name ? ` (${res.module_name})` : ''}`
      );
    }

    return {
      success: Boolean(res?.success),
      found: Boolean(res?.found),
      message: res?.message || 'Verifikasi berhasil.',
      order_id: res?.order_id,
      module_name: res?.module_name,
      license: res?.license,
      downloads: safeDownloads,
    };
  }

  const store = getDemoStore();
  const lic = store.licenses.find((l) => l.license_key.trim().toUpperCase() === cleanKey);
  const localOrders = getLocalOrders().filter((o) => {
    const k1 = (o.license_key || '').trim().toUpperCase();
    const k2 = (o.target_license_key || '').trim().toUpperCase();
    return (k1 === cleanKey || k2 === cleanKey) && o.status === 'Dikonfirmasi';
  });

  const licEmail = (lic?.email_klien || '').trim().toLowerCase();
  const emailMatches =
    (Boolean(licEmail) && licEmail === cleanEmail) ||
    localOrders.some((o) => (o.email_pembeli || '').trim().toLowerCase() === cleanEmail);

  if (!lic || !emailMatches) {
    const failState = recordFailureLocal();
    if (logRedownloads) {
      appendLocalRedownloadLog(
        cleanKey,
        cleanEmail,
        failState.locked
          ? `DIBATASI: ${failState.failedCount}x gagal, terkunci ${lockoutMinutes} menit`
          : `GAGAL: Verifikasi portal tidak cocok (percobaan ke-${failState.failedCount})`
      );
    }
    return {
      success: false,
      found: false,
      rate_limited: failState.locked,
      retry_after_seconds: failState.locked ? failState.retryAfterSec : undefined,
      failed_attempts: failState.failedCount,
      remaining_attempts: failState.remaining,
      message: failState.locked
        ? `Terlalu banyak percobaan verifikasi gagal (${maxFailed}x). Akses dikunci sementara selama ${lockoutMinutes} menit.`
        : `Kombinasi Kode Lisensi dan Email pembeli tidak cocok atau belum terkonfirmasi.${rateLimitEnabled ? ` Sisa percobaan: ${failState.remaining}x.` : ''}`,
      downloads: [],
    };
  }

  clearFailureLocal();

  const downloads: BuyerRedownloadItem[] = [];
  const seen = new Set<string>();
  let moduleName = '';
  let orderId = '';

  for (const ord of localOrders) {
    if (!orderId) orderId = ord.order_id;
    if (!moduleName) moduleName = ord.nama_modul || ord.paket_nama || '';
    const lines = String(ord.file_modul_url || '').split(/[\r\n]+/);
    for (const raw of lines) {
      const u = raw.trim();
      if (!u || seen.has(u) || !isSafeClientDownloadUrl(u)) continue;
      seen.add(u);
      downloads.push({
        url: u,
        source: /drive\.google\.com/i.test(u) ? 'Google Drive' : 'Server Resmi',
        filename: extractClientDownloadLabel(u, moduleName ? `${moduleName} (.xlsm)` : 'File Modul (.xlsm)'),
      });
    }
  }

  if (logRedownloads) {
    const stLow = String(lic.status || '').trim().toLowerCase();
    const blocked = stLow === 'diblokir' || stLow === 'nonaktif' || stLow === 'blokir';
    appendLocalRedownloadLog(
      lic.license_key,
      cleanEmail,
      blocked
        ? `DITOLAK: Status lisensi ${lic.status}`
        : `UNDUH ULANG BERHASIL${moduleName ? ` (${moduleName})` : ''}`
    );
  }

  return {
    success: true,
    found: true,
    order_id: orderId || undefined,
    module_name: moduleName || undefined,
    license: {
      license_key: lic.license_key,
      nama_klien: lic.nama_klien,
      status: lic.status,
      expired_date: lic.expired_date || '',
      allowed_labs: normalizeAllowedLabs(lic.allowed_labs),
      kode_modul: lic.kode_modul || extractModuleCodeFromKey(lic.license_key),
      used_slots: getLicenseUsedSlotsCount(lic),
      max_slots: getLicenseMaxSlots(lic),
    },
    downloads,
    message:
      downloads.length > 0
        ? 'Verifikasi berhasil. Silakan pilih tautan unduhan file modul Anda di bawah ini.'
        : 'Lisensi terverifikasi, namun tautan file modul belum terlampir pada riwayat pesanan lokal ini. Hubungi admin@aha-mathlab.com jika memerlukan file ulang.',
  };
}

export interface SystemHealthTabStatus {
  name: string;
  exists: boolean;
  rows: number;
  cols: number;
  expectedCols: number;
  ok: boolean;
}

export interface ServerHealthStatus {
  online: boolean;
  appVersion?: string;
  codeGsVersion?: string;
  uptimeSeconds?: number;
  tokenConfigured?: boolean;
  storage?: {
    persistentReady: boolean;
    publicHtmlModulReady: boolean;
    persistentFileCount: number;
    publicHtmlFileCount: number;
    inSync: boolean;
  };
  message: string;
}

export interface SystemHealthReport {
  checkedAt: string;
  mode: 'gas' | 'demo';
  gasReachable: boolean;
  endpointUpToDate: boolean;
  expectedAppVersion: string;
  expectedCodeGsVersion: string;
  liveCodeGsVersion?: string;
  liveAppVersion?: string;
  sheetAppVersion?: string;
  sheetScriptVersion?: string;
  versionSynced: boolean;
  spreadsheetName?: string;
  allTabsOk: boolean;
  tabs: SystemHealthTabStatus[];
  mailAuthorized?: boolean;
  mailRemainingQuota?: number;
  mailError?: string;
  driveOk?: boolean;
  driveError?: string;
  lastBackupAt?: string;
  lastBackupName?: string;
  lastBackupUrl?: string;
  lastBackupBy?: string;
  server: ServerHealthStatus;
  message: string;
}

function compareSemverEq(a?: string, b?: string): boolean {
  const norm = (v?: string) => String(v || '').trim().replace(/^v/i, '');
  const na = norm(a);
  const nb = norm(b);
  return Boolean(na && nb && na === nb);
}

async function fetchServerHealthStatus(): Promise<ServerHealthStatus> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch('/api/health', { cache: 'no-store', signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) {
      return { online: false, message: `Endpoint /api/health mengembalikan HTTP ${res.status}.` };
    }
    const data = (await res.json()) as {
      status?: string;
      appVersion?: string;
      codeGsVersion?: string;
      uptimeSeconds?: number;
      tokenConfigured?: boolean;
      storage?: ServerHealthStatus['storage'];
    };
    return {
      online: data.status === 'ok',
      appVersion: data.appVersion,
      codeGsVersion: data.codeGsVersion,
      uptimeSeconds: data.uptimeSeconds,
      tokenConfigured: data.tokenConfigured,
      storage: data.storage,
      message:
        data.status === 'ok'
          ? 'Server Resmi aktif dan merespons normal.'
          : 'Server Resmi merespons status tidak normal.',
    };
  } catch {
    return {
      online: false,
      message: 'Server lokal/Node tidak terdeteksi di domain ini (normal jika memakai hosting statis + PHP).',
    };
  }
}

export async function fetchSystemHealth(
  mode: 'gas' | 'demo',
  gasUrl: string,
  spreadsheetUrl?: string
): Promise<SystemHealthReport> {
  const checkedAt = formatNowTimestamp();
  const server = await fetchServerHealthStatus();
  const base: SystemHealthReport = {
    checkedAt,
    mode,
    gasReachable: false,
    endpointUpToDate: false,
    expectedAppVersion: APP_VERSION,
    expectedCodeGsVersion: CODE_GS_VERSION,
    versionSynced: false,
    allTabsOk: false,
    tabs: [],
    server,
    message: '',
  };

  if (mode !== 'gas' || !gasUrl.trim()) {
    return {
      ...base,
      message: 'Mode Demo Lokal aktif — pemeriksaan Google Sheets dilewati.',
    };
  }

  const targetSheet = spreadsheetUrl || getSavedSpreadsheetUrl();
  try {
    const res = await postToGas<{
      success: boolean;
      checked_at?: string;
      script_version?: string;
      app_version?: string;
      sheet_app_version?: string;
      sheet_script_version?: string;
      spreadsheet_name?: string;
      all_tabs_ok?: boolean;
      tabs?: SystemHealthTabStatus[];
      mail?: { authorized?: boolean; remainingQuota?: number; error?: string };
      drive_ok?: boolean;
      drive_error?: string;
      last_backup_at?: string;
      last_backup_name?: string;
      last_backup_url?: string;
      last_backup_by?: string;
      message?: string;
    }>(gasUrl.trim(), {
      action: 'system_health',
      spreadsheet_url: targetSheet,
    });

    if (res && res.success) {
      const liveCodeGs = res.script_version || '';
      const synced = compareSemverEq(liveCodeGs, CODE_GS_VERSION);
      return {
        ...base,
        checkedAt: res.checked_at || checkedAt,
        gasReachable: true,
        endpointUpToDate: true,
        liveCodeGsVersion: liveCodeGs,
        liveAppVersion: res.app_version,
        sheetAppVersion: res.sheet_app_version,
        sheetScriptVersion: res.sheet_script_version,
        versionSynced: synced,
        spreadsheetName: res.spreadsheet_name,
        allTabsOk: Boolean(res.all_tabs_ok),
        tabs: Array.isArray(res.tabs) ? res.tabs : [],
        mailAuthorized: res.mail?.authorized,
        mailRemainingQuota: res.mail?.remainingQuota,
        mailError: res.mail?.error,
        driveOk: res.drive_ok,
        driveError: res.drive_error,
        lastBackupAt: res.last_backup_at,
        lastBackupName: res.last_backup_name,
        lastBackupUrl: res.last_backup_url,
        lastBackupBy: res.last_backup_by,
        message: synced
          ? `Sistem sehat & versi Code.gs v${liveCodeGs} sudah sinkron dengan aplikasi ${APP_VERSION}.`
          : `Versi Code.gs live (v${liveCodeGs || '?'}) berbeda dengan versi aplikasi (v${CODE_GS_VERSION}). Perbarui & Deploy New Version.`,
      };
    }

    const ping = await checkDatabaseConnection(gasUrl.trim(), targetSheet);
    if (ping.status === 'connected') {
      const liveCodeGs = ping.scriptVersion || '';
      const synced = compareSemverEq(liveCodeGs, CODE_GS_VERSION);
      return {
        ...base,
        gasReachable: true,
        endpointUpToDate: false,
        liveCodeGsVersion: liveCodeGs || undefined,
        liveAppVersion: ping.appVersion,
        versionSynced: synced,
        spreadsheetName: ping.spreadsheetName,
        message: liveCodeGs
          ? `Google Sheets terhubung, namun Code.gs masih versi v${liveCodeGs}. Perbarui & Deploy Code.gs v${CODE_GS_VERSION} untuk mengaktifkan panel kesehatan penuh, backup Drive, & portal unduh ulang.`
          : `Google Sheets terhubung, namun Code.gs belum versi ${CODE_GS_VERSION}. Salin & Deploy New Version Code.gs v${CODE_GS_VERSION}.`,
      };
    }

    return {
      ...base,
      message: res?.message || ping.message || 'Gagal memeriksa kesehatan Google Apps Script.',
    };
  } catch (err) {
    return {
      ...base,
      message: err instanceof Error ? err.message : 'Gagal menghubungi server Google Apps Script.',
    };
  }
}

export interface BackupSpreadsheetResult {
  success: boolean;
  message: string;
  backupName?: string;
  backupUrl?: string;
  backupAt?: string;
  folderName?: string;
}

export async function backupGoogleSheetsNow(
  mode: 'gas' | 'demo',
  gasUrl: string,
  spreadsheetUrl: string,
  adminUsername: string
): Promise<BackupSpreadsheetResult> {
  if (mode !== 'gas' || !gasUrl.trim()) {
    return {
      success: false,
      message: 'Mode Demo Lokal aktif. Gunakan tombol "Backup Full Database (.xlsx)" untuk mengunduh cadangan lokal.',
    };
  }

  try {
    const res = await postToGas<{
      success: boolean;
      backup_name?: string;
      backup_url?: string;
      backup_at?: string;
      folder_name?: string;
      message?: string;
    }>(gasUrl.trim(), {
      action: 'backup_spreadsheet',
      username: adminUsername,
      spreadsheet_url: spreadsheetUrl || getSavedSpreadsheetUrl(),
    });

    if (res && !res.success && (res.message || '').toLowerCase().includes('action tidak valid')) {
      return {
        success: false,
        message:
          'Endpoint backup_spreadsheet belum tersedia di Code.gs yang sedang aktif. Salin & Deploy New Version Code.gs v1.8.0 terlebih dahulu.',
      };
    }

    const safeUrl =
      res?.backup_url && /^https:\/\/(?:docs|drive)\.google\.com\//i.test(res.backup_url.trim())
        ? res.backup_url.trim()
        : undefined;

    return {
      success: Boolean(res?.success),
      backupName: res?.backup_name,
      backupUrl: safeUrl,
      backupAt: res?.backup_at,
      folderName: res?.folder_name,
      message:
        res?.message ||
        (res?.success
          ? 'Backup Google Sheets berhasil dibuat di Google Drive.'
          : 'Gagal membuat backup Google Sheets.'),
    };
  } catch (err) {
    return {
      success: false,
      message: err instanceof Error ? err.message : 'Gagal menghubungi server untuk backup Google Sheets.',
    };
  }
}


