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
  | 'logs'
  | 'users'
  | 'scripts'
  | 'database'
  | 'guide';
