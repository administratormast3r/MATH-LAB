import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Code2,
  Copy,
  CreditCard,
  Database,
  ExternalLink,
  DownloadCloud,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  HardDrive,
  History,
  Image as ImageIcon,
  KeyRound,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Store,
  Sun,
  Table2,
  Tag,
  UploadCloud,
  UserCircle2,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import bgImage from '../assets/images/aha_math_bg_1797102624571.jpg';
import {
  AUTO_SYNC_INTERVAL_MS,
  addAppUser,
  addLicense,
  bulkCreateLicenses,
  type BulkCreateLicenseInput,
  bulkLicensesAction,
  changeOwnPassword,
  clearActivityLogs,
  clearUsageHistory,
  confirmOrderByAdmin,
  confirmOrderPaymentOnlyByAdmin,
  DEFAULT_GAS_URL,
  deleteActivityLogItem,
  deleteAppUser,
  deleteLicense,
  deleteOrderByAdmin,
  deleteUsageHistoryByLicenseKey,
  deleteUsageHistoryItem,
  fetchDashboardData,
  fetchOrders,
  formatTodayDate,
  getLastSyncTimestamp,
  getLicenseDaysRemaining,
  getLicenseMaxSlots,
  getLicenseUsedSlotsCount,
  getSavedGasUrl,
  getSavedRolePermissions,
  getSavedSpreadsheetUrl,
  isLabEnabledForLicense,
  loadLocalCachedDashboardData,
  pullDataFromDatabase,
  pushDataToDatabase,
  cancelOrderConfirmByAdmin,
  rejectOrderByAdmin,
  resendOrderEmail,
  resetConnectionDefaults,
  resetLicenseSlot,
  saveDashboardSnapshotToIndexedDb,
  saveGasUrl,
  saveRolePermissionsLocal,
  saveRolePermissionsSettings,
  saveSpreadsheetUrl,
  saveValiditySettings,
  sendLicenseReminderEmail,
  syncDatabaseStructure,
  toggleLicenseLabAccess,
  toggleLicenseStatus,
  toWhatsappWaMeNumber,
  triggerAutoExpiryReminders,
  updateAppUser,
  updateAppUserRole,
  updateLicense,
} from '../services/licenseApi';
import {
  flushSyncQueue,
  getLocalSyncState,
  setLocalSyncState,
  subscribeLocalSyncState,
  type LocalSyncState,
} from '../services/localIndexedDb';
import { syncAppliedVbaManifestToSheets } from '../services/appliedVbaStore';
import { APP_VERSION } from '../data/versionHistory';
import { SELLABLE_MODULES, getModuleByCode } from '../data/productCatalog';
import {
  exportLicensesReportPdf,
  printBulkLicensesPdf,
  printSingleLicensePdf,
} from '../services/pdfExport';
import {
  type ActiveTab,
  type ActivityLog,
  type AppSettings,
  type AppUser,
  type LabId,
  type LicenseFilter,
  type LicenseItem,
  type LicenseStatus,
  type LicenseUsageHistoryEntry,
  type LicenseViewMode,
  type PurchaseOrder,
  type RolePermissionsMap,
  type UserRole,
  type UserSession,
} from '../types/license';
import type { SettingsTabId } from './SiteAppearanceSettingsView';
import { AddLicenseModal } from './AddLicenseModal';
import { BrandLogo } from './BrandLogo';
import { BulkAddLicenseModal } from './BulkAddLicenseModal';
import { DeviceHistoryModal } from './DeviceHistoryModal';
import { EditLicenseModal } from './EditLicenseModal';
import {
  deriveAllowedLabsFromModuleCodes,
  formatModuleNamesFromCodes,
  parseSellableModuleCodes,
} from './LabAccessMatrix';
import { LicenseCard } from './LicenseCard';
import { LicenseExcelDownloadModal } from './LicenseExcelDownloadModal';
import { LicenseLogModal } from './LicenseLogModal';
import { LicenseTableView } from './LicenseTableView';
import { PaginationBar } from './PaginationBar';
import {
  getAccentPalette,
  loadSiteConfig,
  saveSidebarHidden,
  syncAllSettingsToSpreadsheet,
  syncSiteConfigToSpreadsheet,
  useSiteConfig,
} from '../services/siteConfig';

const SalesOverviewView = React.lazy(() =>
  import('./SalesOverviewView').then((m) => ({ default: m.SalesOverviewView }))
);
const OrdersManagementView = React.lazy(() =>
  import('./OrdersManagementView').then((m) => ({ default: m.OrdersManagementView }))
);
const UnifiedLogsView = React.lazy(() =>
  import('./UnifiedLogsView').then((m) => ({ default: m.UnifiedLogsView }))
);
const UsersManagementView = React.lazy(() =>
  import('./UsersManagementView').then((m) => ({ default: m.UsersManagementView }))
);
const ScriptsVaultView = React.lazy(() =>
  import('./ScriptsVaultView').then((m) => ({ default: m.ScriptsVaultView }))
);
const SiteAppearanceSettingsView = React.lazy(() =>
  import('./SiteAppearanceSettingsView').then((m) => ({ default: m.SiteAppearanceSettingsView }))
);
const DatabaseSettingsView = React.lazy(() =>
  import('./DatabaseSettingsView').then((m) => ({ default: m.DatabaseSettingsView }))
);
const AdminChatInboxView = React.lazy(() =>
  import('./AdminChatInboxView').then((m) => ({ default: m.AdminChatInboxView }))
);
const RoleGuideAndAboutView = React.lazy(() =>
  import('./RoleGuideAndAboutView').then((m) => ({ default: m.RoleGuideAndAboutView }))
);
const DeliverySettingsView = React.lazy(() =>
  import('./DeliverySettingsView').then((m) => ({ default: m.DeliverySettingsView }))
);
import {
  getLocalUnreadAdminCount,
  subscribeChatUpdates,
} from '../services/chatService';

interface DashboardScreenProps {
  session: UserSession;
  onUpdateSessionMode: (mode: 'gas' | 'demo') => void;
  onUpdateSessionUsername: (username: string) => void;
  onSwitchUser: (user: { username: string; role: UserRole }) => void;
  onLogout: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const LICENSE_PAGE_SIZE = 10;

type DashboardView = 'overview' | 'appearance' | 'chat' | 'delivery' | ActiveTab;

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  session,
  onUpdateSessionMode,
  onUpdateSessionUsername,
  onSwitchUser,
  onLogout,
  theme,
  onToggleTheme,
}) => {
  const siteConfig = useSiteConfig();
  const accent = getAccentPalette(siteConfig.accentTheme);
  const [activeTab, setActiveTab] = useState<DashboardView>('overview');
  const [appearanceTab, setAppearanceTab] = useState<SettingsTabId>('umum');
  const [settingsMenuExpanded, setSettingsMenuExpanded] = useState<boolean>(true);
  const [advancedMenuExpanded, setAdvancedMenuExpanded] = useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarHidden, setSidebarHidden] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<LicenseViewMode>('grid');
  const [licensePage, setLicensePage] = useState(1);
  const [unreadChatCount, setUnreadChatCount] = useState<number>(() => getLocalUnreadAdminCount());

  useEffect(() => {
    setUnreadChatCount(getLocalUnreadAdminCount());
    return subscribeChatUpdates(() => {
      setUnreadChatCount(getLocalUnreadAdminCount());
    });
  }, []);

  const toggleSidebarHidden = () => {
    setSidebarHidden((prev) => {
      const next = !prev;
      saveSidebarHidden(next);
      return next;
    });
  };

  const [gasUrl, setGasUrl] = useState<string>(() => getSavedGasUrl());
  const [spreadsheetUrl, setSpreadsheetUrl] = useState<string>(() => getSavedSpreadsheetUrl());
  const [licenses, setLicenses] = useState<LicenseItem[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [usageHistory, setUsageHistory] = useState<LicenseUsageHistoryEntry[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [rolePermissions, setRolePermissions] = useState<RolePermissionsMap>(() =>
    getSavedRolePermissions()
  );
  const [settings, setSettings] = useState<AppSettings>(() => ({
    default_validity_days: '365',
    spreadsheet_url: getSavedSpreadsheetUrl(),
    role_permissions: getSavedRolePermissions(),
  }));

  const [loading, setLoading] = useState(true);
  const [dbStatus, setDbStatus] = useState<'checking' | 'connected' | 'error' | 'demo'>(() =>
    session.mode === 'gas' ? 'checking' : 'demo'
  );
  const [syncBusy, setSyncBusy] = useState<'push' | 'pull' | null>(null);
  const [lastSyncAt, setLastSyncAt] = useState<string>(() => getLastSyncTimestamp());
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  const [errorBanner, setErrorBanner] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [emailFailurePopup, setEmailFailurePopup] = useState<{
    title: string;
    order: PurchaseOrder;
    licenseKey?: string;
    errorDetail: string;
    orderConfirmed: boolean;
    fileUrls: string[];
  } | null>(null);
  const [emailFailureCopied, setEmailFailureCopied] = useState(false);
  const [emailFailureResending, setEmailFailureResending] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<LicenseFilter>('all');
  const [labFilter, setLabFilter] = useState<string>('all');
  const [expiringOnly, setExpiringOnly] = useState<boolean>(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [editingLicense, setEditingLicense] = useState<LicenseItem | null>(null);
  const [excelModalLicense, setExcelModalLicense] = useState<LicenseItem | null>(null);
  const [historyLicense, setHistoryLicense] = useState<LicenseItem | null>(null);
  const [logModalLicense, setLogModalLicense] = useState<LicenseItem | null>(null);
  const [reminderBatchBusy, setReminderBatchBusy] = useState(false);

  // Menu Informasi Pengguna di pojok kanan atas & modal Reset Password mandiri
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showSettingsSyncMenu, setShowSettingsSyncMenu] = useState(false);
  const [localSyncState, setLocalSyncStateView] = useState<LocalSyncState>(() => getLocalSyncState());
  const [syncingSettingsNow, setSyncingSettingsNow] = useState(false);
  const [showResetOwnPwModal, setShowResetOwnPwModal] = useState(false);
  const [oldPwInput, setOldPwInput] = useState('');
  const [newPwInput, setNewPwInput] = useState('');
  const [confirmPwInput, setConfirmPwInput] = useState('');
  const [showOldPw, setShowOldPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [resetPwBusy, setResetPwBusy] = useState(false);
  const [resetPwError, setResetPwError] = useState('');

  const userMenuRef = useRef<HTMLDivElement>(null);
  const settingsSyncMenuRef = useRef<HTMLDivElement>(null);
  const latestLicensesRef = useRef<LicenseItem[]>(licenses);
  const latestLogsRef = useRef<ActivityLog[]>(logs);
  const latestUsageHistoryRef = useRef<LicenseUsageHistoryEntry[]>(usageHistory);
  const latestUsersRef = useRef<AppUser[]>(users);
  const latestSettingsRef = useRef<AppSettings>(settings);
  const autoSyncLockRef = useRef(false);
  const lastMutationAtRef = useRef(0);

  useEffect(() => {
    return subscribeLocalSyncState(setLocalSyncStateView);
  }, []);

  useEffect(() => {
    if (!showUserMenu && !showSettingsSyncMenu) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (showUserMenu && userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
      if (
        showSettingsSyncMenu &&
        settingsSyncMenuRef.current &&
        !settingsSyncMenuRef.current.contains(event.target as Node)
      ) {
        setShowSettingsSyncMenu(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowUserMenu(false);
        setShowSettingsSyncMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [showUserMenu, showSettingsSyncMenu]);

  useEffect(() => {
    latestLicensesRef.current = licenses;
  }, [licenses]);

  useEffect(() => {
    latestLogsRef.current = logs;
  }, [logs]);

  useEffect(() => {
    latestUsageHistoryRef.current = usageHistory;
  }, [usageHistory]);

  useEffect(() => {
    latestUsersRef.current = users;
  }, [users]);

  useEffect(() => {
    latestSettingsRef.current = settings;
  }, [settings]);

  const currentRolePerms = rolePermissions[session.role];
  const tabPerms = currentRolePerms.tabs;
  const actionPerms = currentRolePerms.actions;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3200);
  }, []);

  const isPushingData = syncBusy === 'push';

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

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrorBanner('');
    setDbStatus(session.mode === 'gas' ? 'checking' : 'demo');
    try {
      const [data, fetchedOrders] = await Promise.all([
        fetchDashboardData(session.mode, gasUrl, session.username, session.role),
        fetchOrders(session.mode, gasUrl).catch(() => [] as PurchaseOrder[]),
      ]);
      setLicenses(data.licenses);
      setLogs(data.logs);
      setUsageHistory(data.usageHistory || []);
      setUsers(data.users);
      setOrders(fetchedOrders);
      setSettings(data.settings);
      if (data.settings.role_permissions) {
        setRolePermissions(saveRolePermissionsLocal(data.settings.role_permissions));
      }
      if (data.settings.spreadsheet_url) {
        setSpreadsheetUrl(data.settings.spreadsheet_url);
      }
      saveDashboardSnapshotToIndexedDb({
        licenses: data.licenses,
        logs: data.logs,
        usageHistory: data.usageHistory || [],
        orders: fetchedOrders,
        settings: data.settings,
      });
      setLastSyncAt(getLastSyncTimestamp());
      setDbStatus(session.mode === 'gas' ? 'connected' : 'demo');
      setLocalSyncState({ phase: session.mode === 'gas' ? 'synced' : 'idle', lastError: '' });
    } catch (err) {
      setDbStatus(session.mode === 'gas' ? 'error' : 'demo');
      const errMsg = err instanceof Error ? err.message : 'Gagal memuat data dashboard.';
      setLocalSyncState({
        phase: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error',
        lastError: errMsg,
      });
      setErrorBanner(errMsg);
    } finally {
      setLoading(false);
    }
  }, [session.mode, session.username, session.role, gasUrl]);

  // Hidrasi instan dari IndexedDB sebelum permintaan jaringan selesai agar cepat & tahan offline
  useEffect(() => {
    let active = true;
    void loadLocalCachedDashboardData(session.role).then((cached) => {
      if (!active || !cached) return;
      if (cached.dashboard.licenses.length > 0 || cached.orders.length > 0) {
        setLicenses((prev) => (prev.length === 0 ? cached.dashboard.licenses : prev));
        setLogs((prev) => (prev.length === 0 ? cached.dashboard.logs : prev));
        setUsageHistory((prev) => (prev.length === 0 ? cached.dashboard.usageHistory || [] : prev));
        if (cached.orders.length > 0) {
          setOrders((prev) => (prev.length === 0 ? cached.orders : prev));
        }
        if (session.role === 'Super Admin' && cached.dashboard.users.length > 0) {
          setUsers((prev) => (prev.length === 0 ? cached.dashboard.users : prev));
        }
        if (cached.dashboard.settings.role_permissions) {
          setRolePermissions(cached.dashboard.settings.role_permissions);
        }
      }
    });
    return () => {
      active = false;
    };
  }, [session.role]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Sinkronisasi latar belakang otomatis (IndexedDB <-> Google Sheets):
  // - Menjalankan antrian perubahan lokal tertunda (push) lebih dulu agar data offline aman
  // - Lalu menarik pembaruan terbaru dari Google Sheets dan menyimpannya kembali ke IndexedDB
  // - Berjalan berkala tiap 1 menit, saat koneksi kembali online, dan saat tab kembali aktif
  useEffect(() => {
    if (session.mode !== 'gas' || !gasUrl.trim()) return;

    const runBackgroundSync = async () => {
      if (autoSyncLockRef.current) return;
      if (Date.now() - lastMutationAtRef.current < 8000) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setLocalSyncState({ phase: 'offline' });
        return;
      }

      autoSyncLockRef.current = true;
      try {
        // 1. Kirim ulang antrian lokal tertunda di IndexedDB terlebih dahulu
        await flushSyncQueue(async (task) => {
          if (task.kind === 'push_snapshot') {
            await pushDataToDatabase(gasUrl, spreadsheetUrl, {
              licenses: latestLicensesRef.current,
              logs: latestLogsRef.current,
              usageHistory: latestUsageHistoryRef.current,
              users: latestUsersRef.current,
              settings: latestSettingsRef.current,
              actorUsername: session.username,
            });
          } else if (task.kind === 'save_site_config') {
            const res = await syncSiteConfigToSpreadsheet(loadSiteConfig(), session.username, {
              gasUrl,
              spreadsheetUrl,
            });
            if (!res.synced) throw new Error(res.message);
          } else if (task.kind === 'sync_vba_manifest') {
            const res = await syncAppliedVbaManifestToSheets(gasUrl);
            if (!res.success) throw new Error(res.message);
          }
        });

        // 2. Tarik data terbaru dari Google Sheets & simpan snapshot terbaru ke IndexedDB
        const [fresh, freshOrders] = await Promise.all([
          fetchDashboardData('gas', gasUrl, session.username, session.role),
          fetchOrders('gas', gasUrl).catch(() => null),
        ]);
        if (Date.now() - lastMutationAtRef.current < 8000) return;
        setLicenses(fresh.licenses);
        setLogs(fresh.logs);
        setUsageHistory(fresh.usageHistory || []);
        if (freshOrders) {
          setOrders(freshOrders);
        }
        if (session.role === 'Super Admin' || fresh.users.length > 0) {
          setUsers(fresh.users);
        }
        setSettings(fresh.settings);
        if (fresh.settings.role_permissions) {
          setRolePermissions(saveRolePermissionsLocal(fresh.settings.role_permissions));
        }
        saveDashboardSnapshotToIndexedDb({
          licenses: fresh.licenses,
          logs: fresh.logs,
          usageHistory: fresh.usageHistory || [],
          orders: freshOrders || undefined,
          settings: fresh.settings,
        });
        setDbStatus('connected');
        setLastSyncAt(getLastSyncTimestamp());
        setLocalSyncState({ phase: 'synced', lastError: '' });
      } catch {
        // Tarik data latar belakang gagal diam-diam agar tidak mengganggu aktivitas user
      } finally {
        autoSyncLockRef.current = false;
      }
    };

    const timer = window.setInterval(() => {
      void runBackgroundSync();
    }, AUTO_SYNC_INTERVAL_MS);

    const handleOnline = () => {
      void runBackgroundSync();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void runBackgroundSync();
      }
    };

    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [session.mode, session.username, session.role, gasUrl, spreadsheetUrl]);

  useEffect(() => {
    const canSeeOverview = Boolean(tabPerms.orders || tabPerms.licenses);
    const canSeeAppearance = session.role === 'Super Admin' || Boolean(tabPerms.appearance);
    if (activeTab === 'overview') {
      if (!canSeeOverview) {
        const order: ActiveTab[] = ['users', 'scripts', 'logs', 'license_usage', 'database', 'guide'];
        const fallback = order.find((tab) => tabPerms[tab]) || 'guide';
        setActiveTab(fallback);
      }
      return;
    }
    if (activeTab === 'appearance') {
      if (!canSeeAppearance) {
        setActiveTab(canSeeOverview ? 'overview' : 'guide');
      }
      return;
    }
    if (activeTab === 'chat' || activeTab === 'delivery') {
      return;
    }
    if (activeTab === 'logs' || activeTab === 'license_usage') {
      const canSeeLogsPage =
        session.role === 'Super Admin' || Boolean(tabPerms.logs) || Boolean(tabPerms.license_usage);
      if (!canSeeLogsPage) {
        setActiveTab(canSeeOverview ? 'overview' : 'guide');
      }
      return;
    }
    if (!tabPerms[activeTab]) {
      if (canSeeOverview) {
        setActiveTab('overview');
        return;
      }
      const order: ActiveTab[] = [
        'licenses',
        'orders',
        'users',
        'scripts',
        'logs',
        'license_usage',
        'database',
        'guide',
      ];
      const fallback = order.find((tab) => tabPerms[tab]) || 'licenses';
      setActiveTab(fallback);
    }
  }, [tabPerms, activeTab]);

  // Bersihkan pilihan yang tidak lagi ada di data lisensi
  useEffect(() => {
    const available = new Set(licenses.map((l) => l.license_key));
    setSelectedKeys((prev) => {
      const next = new Set<string>();
      prev.forEach((k) => {
        if (available.has(k)) next.add(k);
      });
      return next.size === prev.size ? prev : next;
    });
  }, [licenses]);

  const reminderDaysWindow = Math.max(1, Number(siteConfig.expiryReminder?.daysBefore || 14) || 14);

  const expiringLicenses = useMemo(() => {
    return licenses.filter((item) => {
      if (item.status !== 'Aktif') return false;
      const days = getLicenseDaysRemaining(item.expired_date);
      return days !== null && days <= reminderDaysWindow;
    });
  }, [licenses, reminderDaysWindow]);

  const stats = useMemo(() => {
    const today = formatTodayDate();
    const total = licenses.length;
    const active = licenses.filter((l) => l.status === 'Aktif').length;
    const full = licenses.filter(
      (l) => getLicenseUsedSlotsCount(l) >= getLicenseMaxSlots(l)
    ).length;
    const todayAccess = logs.filter((log) => String(log.waktu || '').startsWith(today)).length;
    return { total, active, full, todayAccess };
  }, [licenses, logs]);

  const filteredLicenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return licenses.filter((item) => {
      const isFull = getLicenseUsedSlotsCount(item) >= getLicenseMaxSlots(item);
      if (filter === 'active' && item.status !== 'Aktif') return false;
      if (filter === 'inactive' && item.status !== 'Nonaktif') return false;
      if (filter === 'full' && !isFull) return false;
      if (expiringOnly) {
        const days = getLicenseDaysRemaining(item.expired_date);
        if (item.status !== 'Aktif' || days === null || days > reminderDaysWindow) return false;
      }
      if (labFilter !== 'all') {
        const activeCodes = parseSellableModuleCodes(
          item.kode_modul,
          item.license_key,
          isLabEnabledForLicense(item, 'FUNCTION_LAB') ? item.allowed_labs : []
        );
        if (!activeCodes.includes(labFilter)) return false;
      }

      if (!q) return true;
      return (
        item.license_key.toLowerCase().includes(q) ||
        item.nama_klien.toLowerCase().includes(q) ||
        item.slot_1_id.toLowerCase().includes(q) ||
        item.slot_1_info.toLowerCase().includes(q) ||
        item.slot_2_id.toLowerCase().includes(q) ||
        item.slot_2_info.toLowerCase().includes(q) ||
        (item.email_klien || '').toLowerCase().includes(q) ||
        (item.no_whatsapp || '').toLowerCase().includes(q) ||
        Boolean(
          item.extra_slots?.some(
            (s) =>
              s.id.toLowerCase().includes(q) ||
              (s.info || '').toLowerCase().includes(q)
          )
        )
      );
    });
  }, [licenses, searchQuery, filter, labFilter, expiringOnly]);

  useEffect(() => {
    setLicensePage(1);
  }, [searchQuery, filter, labFilter, expiringOnly]);

  const totalLicensePages = Math.max(1, Math.ceil(filteredLicenses.length / LICENSE_PAGE_SIZE));
  useEffect(() => {
    if (licensePage > totalLicensePages) setLicensePage(totalLicensePages);
  }, [licensePage, totalLicensePages]);

  const paginatedLicenses = filteredLicenses.slice(
    (licensePage - 1) * LICENSE_PAGE_SIZE,
    licensePage * LICENSE_PAGE_SIZE
  );

  const selectedItems = useMemo(
    () => licenses.filter((l) => selectedKeys.has(l.license_key)),
    [licenses, selectedKeys]
  );

  const pageKeys = useMemo(() => paginatedLicenses.map((l) => l.license_key), [paginatedLicenses]);
  const allOnPageSelected = pageKeys.length > 0 && pageKeys.every((k) => selectedKeys.has(k));

  const toggleSelectKey = (key: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleSelectPage = (keys: string[], checked: boolean) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      keys.forEach((k) => {
        if (checked) next.add(k);
        else next.delete(k);
      });
      return next;
    });
  };

  const handleAddLicense = async (payload: {
    license_key: string;
    nama_klien: string;
    expired_date: string;
    allowed_labs?: LabId[];
    kode_modul?: string;
    nama_modul?: string;
    max_slots?: number;
    email_klien?: string;
    no_whatsapp?: string;
  }) => {
    lastMutationAtRef.current = Date.now();
    const res = await addLicense(session.mode, gasUrl, payload);
    if (!res.success) {
      throw new Error(res.message || 'Gagal menyimpan lisensi.');
    }
    showToast(`Lisensi ${payload.license_key} ditambahkan.`);
    await loadDashboard();
  };

  const handleBulkAddLicenses = async (items: BulkCreateLicenseInput[]) => {
    lastMutationAtRef.current = Date.now();
    const res = await bulkCreateLicenses(session.mode, gasUrl, items);
    if (!res.success) {
      throw new Error(res.message || 'Gagal menambahkan lisensi massal.');
    }
    showToast(res.message);
    await loadDashboard();
    return res;
  };

  const handleSaveEditLicense = async (payload: {
    license_key: string;
    nama_klien: string;
    status: LicenseStatus;
    expired_date: string;
    allowed_labs?: LabId[];
    kode_modul?: string;
    nama_modul?: string;
    max_slots?: number;
    email_klien?: string;
    no_whatsapp?: string;
  }) => {
    lastMutationAtRef.current = Date.now();
    const res = await updateLicense(session.mode, gasUrl, payload);
    if (!res.success) {
      throw new Error(res.message || 'Gagal memperbarui lisensi.');
    }
    showToast(res.message);
    await loadDashboard();
  };

  const handleToggleStatus = async (key: string) => {
    setBusyKey(key);
    lastMutationAtRef.current = Date.now();
    try {
      const res = await toggleLicenseStatus(session.mode, gasUrl, key);
      if (!res.success) {
        setErrorBanner(res.message);
        return;
      }
      showToast(res.message);
      await loadDashboard();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal mengubah status.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleModuleCode = async (key: string, moduleCode: string, enabled: boolean) => {
    const target = licenses.find((l) => l.license_key.toUpperCase() === key.toUpperCase());
    if (!target) return;
    setBusyKey(key);
    try {
      const currentCodes = parseSellableModuleCodes(
        target.kode_modul,
        target.license_key,
        target.allowed_labs
      );
      const nextCodes = enabled
        ? Array.from(new Set([...currentCodes, moduleCode]))
        : currentCodes.filter((c) => c !== moduleCode);
      const nextLabs = deriveAllowedLabsFromModuleCodes(nextCodes);
      const nextNames = formatModuleNamesFromCodes(nextCodes);
      const nextKodeStr = nextCodes.join(',');

      const res = await updateLicense(session.mode, gasUrl, {
        license_key: target.license_key,
        nama_klien: target.nama_klien,
        status: target.status,
        expired_date: target.expired_date,
        allowed_labs: nextLabs,
        kode_modul: nextKodeStr,
        nama_modul: nextNames,
      });
      if (!res.success) {
        setErrorBanner(res.message);
        return;
      }
      setLicenses((prev) =>
        prev.map((item) =>
          item.license_key.toUpperCase() === key.toUpperCase()
            ? {
                ...item,
                allowed_labs: nextLabs,
                kode_modul: nextKodeStr,
                nama_modul: nextNames,
              }
            : item
        )
      );
      const modName = getModuleByCode(moduleCode)?.name || moduleCode;
      showToast(`${modName} ${enabled ? 'diaktifkan' : 'dinonaktifkan'} pada ${key}.`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal memperbarui sub-modul LAB.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleLabAccess = async (key: string, labId: LabId, enabled: boolean) => {
    setBusyKey(key);
    try {
      const res = await toggleLicenseLabAccess(session.mode, gasUrl, key, labId, enabled);
      if (!res.success) {
        setErrorBanner(res.message);
        return;
      }
      if (res.allowed_labs) {
        setLicenses((prev) =>
          prev.map((item) =>
            item.license_key.toUpperCase() === key.toUpperCase()
              ? { ...item, allowed_labs: res.allowed_labs }
              : item
          )
        );
      }
      showToast(res.message);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal memperbarui izin LAB.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleResetSlot = async (key: string, slot: string) => {
    setBusyKey(key);
    lastMutationAtRef.current = Date.now();
    try {
      const res = await resetLicenseSlot(session.mode, gasUrl, key, slot);
      if (!res.success) {
        setErrorBanner(res.message);
        return;
      }
      showToast(slot === 'all' ? 'Semua slot perangkat direset.' : `Slot ${slot} berhasil direset.`);
      await loadDashboard();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal mereset slot.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleSendReminderEmail = async (item: LicenseItem) => {
    setBusyKey(item.license_key);
    try {
      const res = await sendLicenseReminderEmail(session.mode, gasUrl, {
        license_key: item.license_key,
        email_klien: item.email_klien,
      });
      if (!res.success) {
        setErrorBanner(res.message);
        return;
      }
      showToast(res.message);
      await loadDashboard();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal mengirim email pengingat.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleTriggerAutoReminders = async () => {
    setReminderBatchBusy(true);
    try {
      const res = await triggerAutoExpiryReminders(session.mode, gasUrl, {
        daysAhead: reminderDaysWindow,
        channel: 'both',
        actorUsername: session.username,
      });
      if (!res.success) {
        setErrorBanner(res.message);
        return;
      }
      showToast(res.message);
      await loadDashboard();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal mengirim pengingat otomatis.');
    } finally {
      setReminderBatchBusy(false);
    }
  };

  const handleDeleteLicense = async (key: string) => {
    const keyUpper = key.trim().toUpperCase();
    setBusyKey(key);
    lastMutationAtRef.current = Date.now();
    autoSyncLockRef.current = true;
    try {
      const res = await deleteLicense(session.mode, gasUrl, keyUpper);
      if (!res.success) {
        setErrorBanner(res.message);
        return;
      }
      const remaining = latestLicensesRef.current.filter(
        (l) => l.license_key.toUpperCase() !== keyUpper
      );
      latestLicensesRef.current = remaining;
      setLicenses(remaining);

      if (session.mode === 'gas') {
        const fresh = await fetchDashboardData('gas', gasUrl, session.username, session.role);
        if (fresh.licenses.some((l) => l.license_key.toUpperCase() === keyUpper)) {
          await pushDataToDatabase(gasUrl, spreadsheetUrl, {
            licenses: remaining,
            logs: fresh.logs,
            usageHistory: fresh.usageHistory,
            users: session.role === 'Super Admin' ? latestUsersRef.current : undefined,
            settings: latestSettingsRef.current,
            actorUsername: session.username,
            replaceLicenses: true,
          });
        }
      }

      showToast(`Lisensi ${keyUpper} dihapus permanen dari database.`);
      await loadDashboard();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal menghapus lisensi.');
    } finally {
      lastMutationAtRef.current = Date.now();
      autoSyncLockRef.current = false;
      setBusyKey(null);
    }
  };

  const handleBulkOperation = async (
    operation: 'activate' | 'block' | 'reset_slots' | 'delete'
  ) => {
    const keys = Array.from(selectedKeys);
    if (keys.length === 0) return;

    setBulkBusy(true);
    lastMutationAtRef.current = Date.now();
    autoSyncLockRef.current = true;
    try {
      const res = await bulkLicensesAction(session.mode, gasUrl, keys, operation);
      if (!res.success) {
        setErrorBanner(res.message);
        return;
      }
      if (operation === 'delete') {
        const keySet = new Set(keys.map((k) => k.toUpperCase()));
        const remaining = latestLicensesRef.current.filter(
          (l) => !keySet.has(l.license_key.toUpperCase())
        );
        latestLicensesRef.current = remaining;
        setLicenses(remaining);
        setSelectedKeys(new Set());
        setConfirmBulkDelete(false);
        if (session.mode === 'gas') {
          const fresh = await fetchDashboardData('gas', gasUrl, session.username, session.role);
          if (fresh.licenses.some((l) => keySet.has(l.license_key.toUpperCase()))) {
            await pushDataToDatabase(gasUrl, spreadsheetUrl, {
              licenses: remaining,
              logs: fresh.logs,
              usageHistory: fresh.usageHistory,
              users: session.role === 'Super Admin' ? latestUsersRef.current : undefined,
              settings: latestSettingsRef.current,
              actorUsername: session.username,
              replaceLicenses: true,
            });
          }
        }
      }
      showToast(res.message);
      await loadDashboard();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal menjalankan aksi massal.');
    } finally {
      lastMutationAtRef.current = Date.now();
      autoSyncLockRef.current = false;
      setBulkBusy(false);
    }
  };

  const handleClearAllLogs = async () => {
    lastMutationAtRef.current = Date.now();
    const res = await clearActivityLogs(session.mode, gasUrl);
    if (!res.success) {
      setErrorBanner(res.message);
      return;
    }
    showToast(res.message);
    await loadDashboard();
  };

  const handleDeleteLog = async (log: ActivityLog) => {
    lastMutationAtRef.current = Date.now();
    const res = await deleteActivityLogItem(session.mode, gasUrl, log);
    if (!res.success) {
      setErrorBanner(res.message);
      return;
    }
    showToast('Log aktivitas dihapus.');
    await loadDashboard();
  };

  const handleClearAllUsageHistory = async () => {
    lastMutationAtRef.current = Date.now();
    const res = await clearUsageHistory(session.mode, gasUrl);
    if (!res.success) {
      setErrorBanner(res.message);
      return;
    }
    latestUsageHistoryRef.current = [];
    setUsageHistory([]);
    showToast(res.message);
    await loadDashboard();
  };

  const handleDeleteUsageHistoryEntry = async (entry: LicenseUsageHistoryEntry) => {
    lastMutationAtRef.current = Date.now();
    const res = await deleteUsageHistoryItem(session.mode, gasUrl, entry);
    if (!res.success) {
      setErrorBanner(res.message);
      return;
    }
    showToast(res.message);
    await loadDashboard();
  };

  const handleDeleteUsageHistoryByKey = async (licenseKey: string) => {
    lastMutationAtRef.current = Date.now();
    const res = await deleteUsageHistoryByLicenseKey(session.mode, gasUrl, licenseKey);
    if (!res.success) {
      setErrorBanner(res.message);
      return;
    }
    showToast(res.message);
    await loadDashboard();
  };

  const handleAddUser = async (payload: {
    username: string;
    password: string;
    role: UserRole;
  }) => {
    lastMutationAtRef.current = Date.now();
    const res = await addAppUser(session.mode, gasUrl, session.username, payload);
    if (!res.success) throw new Error(res.message);
    showToast(res.message);
    await loadDashboard();
  };

  const handleUpdateUserRole = async (username: string, role: UserRole) => {
    lastMutationAtRef.current = Date.now();
    const res = await updateAppUserRole(session.mode, gasUrl, session.username, username, role);
    if (!res.success) {
      setErrorBanner(res.message);
      return;
    }
    showToast(res.message);
    await loadDashboard();
  };

  const handleUpdateUser = async (payload: {
    original_username: string;
    username: string;
    password?: string;
    role: UserRole;
  }) => {
    lastMutationAtRef.current = Date.now();
    const res = await updateAppUser(session.mode, gasUrl, session.username, payload);
    if (!res.success) throw new Error(res.message);
    if (payload.original_username === session.username && payload.username !== session.username) {
      onUpdateSessionUsername(payload.username);
    }
    showToast(res.message);
    await loadDashboard();
  };

  const handleResetUserPassword = async (
    targetUsername: string,
    newPassword: string,
    currentRole: UserRole
  ) => {
    lastMutationAtRef.current = Date.now();
    const res = await updateAppUser(session.mode, gasUrl, session.username, {
      original_username: targetUsername,
      username: targetUsername,
      password: newPassword,
      role: currentRole,
    });
    if (!res.success) throw new Error(res.message);
    showToast(`Password untuk ${targetUsername} berhasil direset.`);
    await loadDashboard();
  };

  const handleLoginAsUser = (usr: AppUser) => {
    onSwitchUser({ username: usr.username, role: usr.role });
    showToast(`Masuk sebagai ${usr.username} (${usr.role}).`);
  };

  const handleDeleteUser = async (username: string) => {
    lastMutationAtRef.current = Date.now();
    const res = await deleteAppUser(session.mode, gasUrl, session.username, username);
    if (!res.success) {
      setErrorBanner(res.message);
      return;
    }
    showToast(res.message);
    await loadDashboard();
  };

  const refreshOrders = useCallback(async () => {
    const fresh = await fetchOrders(session.mode, gasUrl);
    setOrders(fresh);
  }, [session.mode, gasUrl]);

  const handleConfirmOrderPaymentOnly = async (order: PurchaseOrder, catatanAdmin: string) => {
    try {
      const res = await confirmOrderPaymentOnlyByAdmin(session.mode, gasUrl, {
        order,
        adminUsername: session.username,
        catatan_admin: catatanAdmin,
      });
      if (res.emailSent === false) {
        setEmailFailurePopup({
          title: 'Gagal Mengirim Email Validasi Pembayaran',
          order: res.order,
          licenseKey: res.order.license_key || undefined,
          errorDetail:
            res.emailError ||
            'Email konfirmasi pembayaran tidak terkirim. Periksa deployment Code.gs v1.8.0 dan izin MailApp.',
          orderConfirmed: false,
          fileUrls: String(res.order.file_modul_url || '')
            .split(/[\r\n]+/)
            .map((u) => u.trim())
            .filter(Boolean),
        });
      } else {
        showToast(res.message);
      }
      await refreshOrders();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memvalidasi pesanan dan pembayaran.';
      setErrorBanner(msg);
      setEmailFailurePopup({
        title: 'Gagal Memvalidasi & Mengirim Pesan Pembayaran',
        order,
        licenseKey: order.license_key || undefined,
        errorDetail: msg,
        orderConfirmed: false,
        fileUrls: String(order.file_modul_url || '')
          .split(/[\r\n]+/)
          .map((u) => u.trim())
          .filter(Boolean),
      });
    }
  };

  const handleConfirmOrder = async (
    order: PurchaseOrder,
    catatanAdmin: string,
    customLicenseKey?: string,
    fileModulUrl?: string,
    expiredDate?: string,
    attachExcelVba: boolean = true,
    deliveryMode?: 'attach' | 'drive' | 'hostinger',
    deliveryModes?: ('attach' | 'drive' | 'hostinger')[],
    driveModulUrl?: string,
    hostingerModulUrl?: string,
    driveModulFiles?: { filename: string; url: string }[],
    hostingerModulFiles?: { filename: string; url: string }[]
  ) => {
    try {
      const res = await confirmOrderByAdmin(session.mode, gasUrl, {
        order,
        adminUsername: session.username,
        catatan_admin: catatanAdmin,
        customLicenseKey,
        fileModulUrl,
        expiredDate,
        attachExcelVba,
        deliveryMode,
        deliveryModes,
        driveModulUrl,
        hostingerModulUrl,
        driveModulFiles,
        hostingerModulFiles,
      });
      if (!res.emailSent) {
        const mergedUrls = Array.from(
          new Set(
            [
              ...String(res.order.file_modul_url || '').split(/[\r\n]+/),
              ...String(driveModulUrl || '').split(/[\r\n]+/),
              ...String(hostingerModulUrl || '').split(/[\r\n]+/),
              ...(driveModulFiles || []).map((f) => f.url),
              ...(hostingerModulFiles || []).map((f) => f.url),
            ]
              .map((u) => u.trim())
              .filter(Boolean)
          )
        );
        setEmailFailurePopup({
          title: 'Gagal Mengirim Pesan Konfirmasi, File & Link Download',
          order: res.order,
          licenseKey: res.licenseKey || res.order.license_key || undefined,
          errorDetail:
            res.emailError ||
            'Pesan konfirmasi pembayaran beserta file & link download gagal dikirim ke pembeli.',
          orderConfirmed: true,
          fileUrls: mergedUrls,
        });
      } else {
        showToast(res.message);
      }
      await loadDashboard();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengonfirmasi pembelian.';
      setErrorBanner(msg);
      const fallbackUrls = Array.from(
        new Set(
          [
            ...String(fileModulUrl || '').split(/[\r\n]+/),
            ...String(driveModulUrl || '').split(/[\r\n]+/),
            ...String(hostingerModulUrl || '').split(/[\r\n]+/),
            ...(driveModulFiles || []).map((f) => f.url),
            ...(hostingerModulFiles || []).map((f) => f.url),
          ]
            .map((u) => u.trim())
            .filter(Boolean)
        )
      );
      setEmailFailurePopup({
        title: 'Gagal Mengirim Konfirmasi Pembayaran & File Modul',
        order,
        licenseKey: customLicenseKey || order.license_key || undefined,
        errorDetail: msg,
        orderConfirmed: false,
        fileUrls: fallbackUrls,
      });
    }
  };

  const handleRejectOrder = async (order: PurchaseOrder, catatanAdmin: string) => {
    try {
      const res = await rejectOrderByAdmin(session.mode, gasUrl, {
        order,
        adminUsername: session.username,
        catatan_admin: catatanAdmin,
      });
      showToast(res.message);
      await refreshOrders();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal menolak pembelian.');
    }
  };

  const handleCancelOrderConfirm = async (
    order: PurchaseOrder,
    catatanAdmin: string,
    revokeLicense: boolean,
    notifyBuyer: boolean
  ) => {
    try {
      const res = await cancelOrderConfirmByAdmin(session.mode, gasUrl, {
        order,
        adminUsername: session.username,
        catatan_admin: catatanAdmin,
        revokeLicense,
        notifyBuyer,
      });
      // Segera perbarui state lokal agar tombol langsung kembali ke "Konfirmasi & Terbitkan Lisensi"
      setOrders((prev) =>
        prev.map((o) => (o.order_id === res.order.order_id ? res.order : o))
      );
      if (revokeLicense && (res.gasSynced || session.mode === 'demo') && order.license_key) {
        const revokedUpper = order.license_key.trim().toUpperCase();
        setLicenses((prev) =>
          prev.filter((l) => l.license_key.trim().toUpperCase() !== revokedUpper)
        );
      }

      if (!res.gasSynced || res.emailSent === false) {
        setErrorBanner(res.message);
      } else {
        showToast(res.message);
      }

      if (res.gasSynced) {
        if (revokeLicense) {
          await loadDashboard();
        } else {
          await refreshOrders();
        }
      }
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Gagal membatalkan konfirmasi pembayaran pesanan.'
      );
    }
  };

  const handleDeleteOrder = async (orderId: string, order?: PurchaseOrder) => {
    try {
      const targetOrder = order || orders.find((o) => o.order_id === orderId);
      const res = await deleteOrderByAdmin(session.mode, gasUrl, orderId, targetOrder);
      showToast(res.message);
      if (res.deletedLicenseKey || (targetOrder?.license_key && targetOrder.order_type !== 'renewal' && targetOrder.order_type !== 'add_slot')) {
        await loadDashboard();
      } else {
        await refreshOrders();
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal menghapus pesanan.');
    }
  };

  const handleResendOrderEmail = async (order: PurchaseOrder) => {
    try {
      const res = await resendOrderEmail(session.mode, gasUrl, order, true);
      if (res.success && res.emailSent !== false) {
        showToast(res.message);
      } else {
        setErrorBanner(res.message);
        setEmailFailurePopup({
          title: 'Gagal Mengirim Ulang Email Pesanan',
          order,
          licenseKey: order.license_key || undefined,
          errorDetail: res.emailError || res.message,
          orderConfirmed: order.status === 'Dikonfirmasi',
          fileUrls: String(order.file_modul_url || '')
            .split(/[\r\n]+/)
            .map((u) => u.trim())
            .filter(Boolean),
        });
      }
      await refreshOrders();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim ulang email pesanan.';
      setErrorBanner(msg);
      setEmailFailurePopup({
        title: 'Gagal Mengirim Ulang Email Pesanan',
        order,
        licenseKey: order.license_key || undefined,
        errorDetail: msg,
        orderConfirmed: order.status === 'Dikonfirmasi',
        fileUrls: String(order.file_modul_url || '')
          .split(/[\r\n]+/)
          .map((u) => u.trim())
          .filter(Boolean),
      });
    }
  };

  const handleSaveConnection = (payload: { gasUrl: string; spreadsheetUrl: string }) => {
    setGasUrl(payload.gasUrl);
    saveGasUrl(payload.gasUrl);
    setSpreadsheetUrl(payload.spreadsheetUrl);
    saveSpreadsheetUrl(payload.spreadsheetUrl);

    if (payload.gasUrl) {
      onUpdateSessionMode('gas');
      showToast('Koneksi Google Sheets & Spreadsheet diperbarui.');
    } else {
      onUpdateSessionMode('demo');
      showToast('URL Web App dikosongkan. Menggunakan Mode Demo Lokal.');
    }
  };

  const handleResetConnectionDefaults = () => {
    const defaults = resetConnectionDefaults();
    setGasUrl(defaults.gasUrl);
    setSpreadsheetUrl(defaults.spreadsheetUrl);
    onUpdateSessionMode('gas');
    showToast('Koneksi dikembalikan ke Spreadsheet & Apps Script default AHA MATH LAB.');
  };

  const handleSyncDatabase = async (targetGasUrl: string, targetSheetUrl: string) => {
    try {
      saveSpreadsheetUrl(targetSheetUrl);
      setSpreadsheetUrl(targetSheetUrl);
      const res = await syncDatabaseStructure(targetGasUrl, targetSheetUrl);
      showToast(res.message || 'Struktur database berhasil diselaraskan.');
      await loadDashboard();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal sinkronisasi database.');
    }
  };

  const handleSaveValidityDays = async (days: string, targetSheetUrl: string) => {
    try {
      const res = await saveValiditySettings(
        session.mode,
        gasUrl,
        session.username,
        days,
        targetSheetUrl
      );
      if (!res.success) {
        setErrorBanner(res.message);
        return;
      }
      showToast(res.message);
      await loadDashboard();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    }
  };

  const handleSaveRolePermissions = async (nextPerms: RolePermissionsMap) => {
    const res = await saveRolePermissionsSettings(
      session.mode,
      gasUrl,
      session.username,
      nextPerms
    );
    setRolePermissions(res.rolePermissions);
    setSettings((prev) => ({
      ...prev,
      role_permissions: res.rolePermissions,
    }));
    showToast(res.message);
  };

  const handlePushToDatabase = async () => {
    const targetGas = gasUrl.trim() || getSavedGasUrl().trim() || DEFAULT_GAS_URL;
    setSyncBusy('push');
    setErrorBanner('');
    lastMutationAtRef.current = Date.now();
    try {
      const res = await pushDataToDatabase(targetGas, spreadsheetUrl, {
        licenses,
        logs,
        usageHistory,
        users: session.role === 'Super Admin' ? users : undefined,
        settings: {
          ...settings,
          role_permissions: rolePermissions,
        },
        actorUsername: session.username,
        replaceLicenses: true,
        replaceUsageHistory: true,
      });
      setLastSyncAt(res.syncedAt);
      if (session.mode === 'gas') {
        setDbStatus('connected');
      }
      showToast(res.message);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal mengirim data ke database.');
    } finally {
      setSyncBusy(null);
    }
  };

  const handlePullFromDatabase = async () => {
    const targetGas = gasUrl.trim() || getSavedGasUrl().trim() || DEFAULT_GAS_URL;
    setSyncBusy('pull');
    setErrorBanner('');
    try {
      const res = await pullDataFromDatabase(
        targetGas,
        spreadsheetUrl,
        session.username,
        session.role
      );
      if (res.data) {
        setLicenses(res.data.licenses);
        setLogs(res.data.logs);
        if (session.role === 'Super Admin' || res.data.users.length > 0) {
          setUsers(res.data.users);
        }
        setSettings(res.data.settings);
        if (res.data.settings.role_permissions) {
          setRolePermissions(saveRolePermissionsLocal(res.data.settings.role_permissions));
        }
      }
      setLastSyncAt(res.syncedAt);
      if (session.mode === 'gas') {
        setDbStatus('connected');
      }
      showToast(res.message);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal menarik data dari database.');
    } finally {
      setSyncBusy(null);
    }
  };

  const handleSubmitResetOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetPwError('');
    if (!oldPwInput.trim() || !newPwInput.trim()) {
      setResetPwError('Password lama dan password baru wajib diisi.');
      return;
    }
    if (newPwInput.trim().length < 4) {
      setResetPwError('Password baru minimal 4 karakter.');
      return;
    }
    if (newPwInput !== confirmPwInput) {
      setResetPwError('Konfirmasi password baru tidak cocok.');
      return;
    }
    setResetPwBusy(true);
    try {
      const res = await changeOwnPassword(
        session.mode,
        gasUrl,
        session.username,
        oldPwInput,
        newPwInput
      );
      if (!res.success) {
        setResetPwError(res.message || 'Gagal mereset password.');
        return;
      }
      setShowResetOwnPwModal(false);
      setOldPwInput('');
      setNewPwInput('');
      setConfirmPwInput('');
      showToast(res.message);
    } catch (err) {
      setResetPwError(err instanceof Error ? err.message : 'Gagal mereset password.');
    } finally {
      setResetPwBusy(false);
    }
  };

  const pendingOrderCount = useMemo(
    () => orders.filter((o) => o.status === 'Menunggu Konfirmasi Admin').length,
    [orders]
  );

  const canSeeOverview =
    session.role === 'Super Admin' ||
    ((tabPerms.licenses || tabPerms.orders) && actionPerms.can_view_overview !== false);
  const canSeeAppearance = session.role === 'Super Admin' || Boolean(tabPerms.appearance);
  const canManageBrandingMedia =
    session.role === 'Super Admin' ||
    (Boolean(tabPerms.appearance) && actionPerms.can_manage_branding_media !== false);
  const canManageThemeDashboard =
    session.role === 'Super Admin' ||
    (Boolean(tabPerms.appearance) && actionPerms.can_manage_theme_dashboard !== false);
  const canSeeModulSettings =
    session.role === 'Super Admin' ||
    (Boolean(tabPerms.appearance) && actionPerms.can_manage_catalog !== false);
  const canSeeInfoSettings =
    session.role === 'Super Admin' ||
    (Boolean(tabPerms.appearance) && actionPerms.can_manage_info_pages !== false);
  const canSeePrefixSettings =
    session.role === 'Super Admin' ||
    (Boolean(tabPerms.appearance) && actionPerms.can_manage_prefixes !== false);
  const canSeePaymentSettings =
    session.role === 'Super Admin' ||
    (Boolean(tabPerms.appearance) && actionPerms.can_manage_payments !== false);
  const canManagePromoBundle =
    session.role === 'Super Admin' ||
    (Boolean(tabPerms.appearance) && actionPerms.can_manage_promo_bundle !== false);
  const canManageReminders =
    session.role === 'Super Admin' ||
    (Boolean(tabPerms.appearance) && actionPerms.can_manage_reminders !== false);
  const canManageChatSettings =
    session.role === 'Super Admin' ||
    (Boolean(tabPerms.appearance) && actionPerms.can_manage_chat_settings !== false);
  const canManageDatabase =
    session.role === 'Super Admin' ||
    (Boolean(tabPerms.database) && actionPerms.can_manage_database !== false);
  const canSyncDatabase =
    session.role === 'Super Admin' ||
    actionPerms.can_sync_database === true ||
    canManageDatabase;
  const canManageUsers =
    session.role === 'Super Admin' ||
    (Boolean(tabPerms.users) && actionPerms.can_manage_users !== false);
  const canResetPasswordUser =
    session.role === 'Super Admin' ||
    (Boolean(tabPerms.users) &&
      (actionPerms.can_reset_password_user === true || canManageUsers));
  const canSeeTampilanToko =
    canSeeAppearance &&
    (canManageBrandingMedia ||
      canManageThemeDashboard ||
      canSeeModulSettings ||
      canSeeInfoSettings ||
      canManageChatSettings);
  const canSeeSettingsGroup =
    canSeeTampilanToko ||
    (canSeeAppearance && canManagePromoBundle) ||
    (canSeeAppearance && canSeePaymentSettings) ||
    (canSeeAppearance && canManageReminders) ||
    (canSeeAppearance && canSeePrefixSettings);

  const appearanceSubItems: {
    id: SettingsTabId;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
  }[] = [
    {
      id: 'umum',
      label: 'Tampilan & Toko',
      icon: <Store className="h-3.5 w-3.5 shrink-0 text-emerald-300/80" />,
      visible: canSeeTampilanToko,
    },
    {
      id: 'promo',
      label: 'Harga, Promo & Bundling',
      icon: <Tag className="h-3.5 w-3.5 shrink-0 text-emerald-300/80" />,
      visible: canSeeAppearance && canManagePromoBundle,
    },
    {
      id: 'pesan',
      label: 'Metode Pembayaran & Pesan',
      icon: <CreditCard className="h-3.5 w-3.5 shrink-0 text-emerald-300/80" />,
      visible: canSeeAppearance && canSeePaymentSettings,
    },
    {
      id: 'pengingat',
      label: 'Pengingat WA & Email',
      icon: <Bell className="h-3.5 w-3.5 shrink-0 text-emerald-300/80" />,
      visible: canSeeAppearance && canManageReminders,
    },
    {
      id: 'portal',
      label: 'Portal Unduh Ulang',
      icon: <DownloadCloud className="h-3.5 w-3.5 shrink-0 text-emerald-300/80" />,
      visible:
        canSeeAppearance &&
        (canManageThemeDashboard || canManageBrandingMedia || canSeeModulSettings),
    },
    {
      id: 'modul',
      label: 'Modul & Prefix',
      icon: <Layers className="h-3.5 w-3.5 shrink-0 text-emerald-300/80" />,
      visible: canSeeAppearance && (canSeeModulSettings || canSeePrefixSettings),
    },
  ];

  const appearanceMetaMap: Record<SettingsTabId, { title: string; subtitle: string }> = {
    umum: {
      title: 'Tampilan & Toko',
      subtitle: 'Atur brand, slogan, logo & gambar, tampilan katalog, halaman info, pengaturan chat, dan dashboard admin',
    },
    media: {
      title: 'Tampilan & Toko',
      subtitle: 'Upload logo, gambar showcase beranda, dan latar belakang aplikasi',
    },
    katalog: {
      title: 'Tampilan & Toko',
      subtitle: 'Atur judul, label kartu modul, watermark belum rilis, dan visibilitas katalog di toko',
    },
    modul: {
      title: 'Modul & Prefix',
      subtitle: 'Kelola judul LAB, kategori, modul aktif, sub-sub topik, dan prefix lisensi rahasia admin',
    },
    promo: {
      title: 'Harga, Promo & Bundling',
      subtitle: 'Atur harga per modul & durasi tahunan, paket lisensi, kode promo diskon, paket bundel otomatis, dan validator promo',
    },
    pesan: {
      title: 'Metode Pembayaran & Pesan',
      subtitle: 'Kelola rekening / QRIS / E-Wallet yang tampil di toko, kalimat pengiriman, dan langkah cara pesan',
    },
    info: {
      title: 'Tampilan & Toko',
      subtitle: 'Edit isi Tentang, Profil, Kontak, Privasi, dan Ketentuan di footer',
    },
    chat: {
      title: 'Tampilan & Toko',
      subtitle: 'Atur nama admin chat (Mas AHA), kalimat pembuka otomatis, dan ucapan terima kasih sudahi chat',
    },
    portal: {
      title: 'Portal Unduh Ulang',
      subtitle: 'Atur status aktif, unduh otomatis, izin lisensi kedaluwarsa, tautan arsip, dan teks Portal Unduh Ulang (/unduh)',
    },
    prefix: {
      title: 'Modul & Prefix',
      subtitle: 'Atur hierarki nomor prefix lisensi rahasia (Modul Utama → Modul Induk → Sub Modul)',
    },
    pengingat: {
      title: 'Pengingat WA & Email',
      subtitle: 'Jadwalkan pengingat masa aktif lisensi otomatis via WhatsApp Gateway dan Email sebelum expired',
    },
    dashboard: {
      title: 'Tampilan & Toko',
      subtitle: 'Atur tampilan tema warna, layout, dan kartu dashboard admin',
    },
  };

  const navGroups: {
    groupLabel: string;
    items: {
      id: DashboardView;
      label: string;
      icon: React.ReactNode;
      badge?: number;
      visible: boolean;
    }[];
  }[] = [
    {
      groupLabel: 'Operasional Harian',
      items: [
        {
          id: 'overview',
          label: 'Ringkasan',
          icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
          visible: canSeeOverview,
        },
        {
          id: 'orders',
          label: 'Pesanan',
          icon: <ShoppingBag className="h-4 w-4 shrink-0" />,
          badge: pendingOrderCount > 0 ? pendingOrderCount : undefined,
          visible: tabPerms.orders,
        },
        {
          id: 'licenses',
          label: 'Produk & Lisensi',
          icon: <KeyRound className="h-4 w-4 shrink-0" />,
          badge: expiringLicenses.length > 0 ? expiringLicenses.length : undefined,
          visible: tabPerms.licenses,
        },
        {
          id: 'logs',
          label: 'Log Lisensi & Aktivitas',
          icon: <History className="h-4 w-4 shrink-0" />,
          visible: session.role === 'Super Admin' || Boolean(tabPerms.logs) || Boolean(tabPerms.license_usage),
        },
        {
          id: 'chat',
          label: 'Chat Pengunjung',
          icon: <MessageCircle className="h-4 w-4 shrink-0" />,
          badge: unreadChatCount > 0 ? unreadChatCount : undefined,
          visible: session.role === 'Super Admin' || Boolean(tabPerms.chat),
        },
      ],
    },
  ];

  const advancedNavItems: {
    id: DashboardView;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
  }[] = [
    {
      id: 'delivery',
      label: 'Metode & Link Pengiriman',
      icon: <Send className="h-3.5 w-3.5 shrink-0 text-emerald-300/80" />,
      visible:
        session.role === 'Super Admin' ||
        canSeePrefixSettings ||
        canManageDatabase ||
        Boolean(tabPerms.orders),
    },
    {
      id: 'users',
      label: 'Pengguna & Peran',
      icon: <Users className="h-3.5 w-3.5 shrink-0 text-emerald-300/80" />,
      visible: tabPerms.users,
    },
    {
      id: 'scripts',
      label: 'Brankas Modul LAB',
      icon: <Code2 className="h-3.5 w-3.5 shrink-0 text-emerald-300/80" />,
      visible: tabPerms.scripts,
    },
    {
      id: 'database',
      label: 'Database & Code.gs',
      icon: <Database className="h-3.5 w-3.5 shrink-0 text-emerald-300/80" />,
      visible: tabPerms.database,
    },
    {
      id: 'guide',
      label: 'Panduan & Dokumentasi',
      icon: <BookOpen className="h-3.5 w-3.5 shrink-0 text-emerald-300/80" />,
      visible: tabPerms.guide,
    },
  ];

  const canSeeAdvancedGroup = advancedNavItems.some((item) => item.visible);
  const isAdvancedActive =
    activeTab === 'delivery' ||
    activeTab === 'users' ||
    activeTab === 'scripts' ||
    activeTab === 'database' ||
    activeTab === 'guide';

  const pageMeta: Record<DashboardView, { title: string; subtitle: string }> = {
    overview: {
      title: 'Dashboard Penjualan',
      subtitle: 'Ringkasan omzet, pesanan, dan lisensi aktif',
    },
    orders: {
      title: 'Pesanan & Pembelian',
      subtitle: 'Konfirmasi pembayaran valid dan terbitkan lisensi + Excel VBA',
    },
    licenses: {
      title: 'Produk & Lisensi',
      subtitle: 'Kelola kode lisensi, siklus tahunan, kuota perangkat, dan unduh Excel VBA',
    },
    users: {
      title: 'Manajemen Pengguna',
      subtitle: 'Atur akun admin dan hak akses setiap peran',
    },
    scripts: {
      title: 'Modul & Skrip LAB',
      subtitle: 'Unduh sheet satuan dan skrip VBA per sub-sub menu',
    },
    logs: {
      title: 'Log Lisensi & Aktivitas',
      subtitle: 'Histori penggunaan per kode lisensi serta riwayat verifikasi perangkat & akses masuk dalam 1 halaman',
    },
    license_usage: {
      title: 'Log Lisensi & Aktivitas',
      subtitle: 'Histori penggunaan per kode lisensi serta riwayat verifikasi perangkat & akses masuk dalam 1 halaman',
    },
    appearance: appearanceMetaMap[appearanceTab] || appearanceMetaMap.umum,
    delivery: {
      title: 'Metode & Link Pengiriman',
      subtitle: 'Atur metode default pengiriman Excel (.xlsm), Google Drive Admin, dan Server Resmi',
    },
    database: {
      title: 'Pengaturan · Database',
      subtitle: 'Koneksi Google Sheets 10 tab, Code.gs v1.8.0, kesehatan sistem & backup manual',
    },
    chat: {
      title: 'Chat Pengunjung AHA-MathLab',
      subtitle: 'Balas pertanyaan pengunjung dari beranda toko secara langsung',
    },
    guide: {
      title: 'Panduan & Informasi',
      subtitle: 'Dokumentasi peran admin, tangkapan layar, dan profil AHA MATH LAB',
    },
  };

  const getFirstTampilanTokoTab = (): SettingsTabId => {
    if (canManageBrandingMedia || canManageThemeDashboard) return 'umum';
    if (canSeeModulSettings) return 'katalog';
    if (canSeeInfoSettings) return 'info';
    if (canManageChatSettings) return 'chat';
    return 'umum';
  };

  const handleSelectView = (view: DashboardView, subTab?: SettingsTabId) => {
    if (view === 'appearance' && subTab) {
      if (subTab === 'umum') {
        setAppearanceTab(getFirstTampilanTokoTab());
      } else if (subTab === 'modul' && !canSeeModulSettings && canSeePrefixSettings) {
        setAppearanceTab('prefix');
      } else {
        setAppearanceTab(subTab);
      }
    }
    if (
      view === 'delivery' ||
      view === 'users' ||
      view === 'scripts' ||
      view === 'database' ||
      view === 'guide'
    ) {
      setAdvancedMenuExpanded(true);
    }
    setActiveTab(view);
    setMobileMenuOpen(false);
  };

  const mobileBottomItems: {
    id: DashboardView;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    ...(canSeeOverview
      ? [{ id: 'overview' as const, label: 'Ringkasan', icon: <LayoutDashboard className="h-4 w-4" /> }]
      : []),
    ...(tabPerms.orders
      ? [
          {
            id: 'orders' as const,
            label: 'Pesanan',
            icon: <ShoppingBag className="h-4 w-4" />,
            badge: pendingOrderCount > 0 ? pendingOrderCount : undefined,
          },
        ]
      : []),
    ...(tabPerms.licenses
      ? [{ id: 'licenses' as const, label: 'Lisensi', icon: <KeyRound className="h-4 w-4" /> }]
      : []),
  ];

  const renderDbConnectionBadge = () => {
    const commonClass =
      'inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors shrink-0';

    if (dbStatus === 'checking') {
      return (
        <button
          type="button"
          onClick={loadDashboard}
          title="Menghubungkan ke Google Sheets..."
          aria-label="Menghubungkan ke Google Sheets"
          className={`${commonClass} border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300`}
        >
          <Loader2 className="h-4 w-4 animate-spin" />
        </button>
      );
    }

    if (dbStatus === 'connected') {
      return (
        <button
          type="button"
          onClick={() => (tabPerms.database ? setActiveTab('database') : loadDashboard())}
          title={
            lastSyncAt
              ? `Google Sheets Aktif (Sync terakhir: ${lastSyncAt})`
              : 'Google Sheets Aktif (Auto-Sync 1 Menit)'
          }
          aria-label="Google Sheets Aktif"
          className={`${commonClass} border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-300`}
        >
          <CheckCircle2 className="h-4 w-4" />
        </button>
      );
    }

    if (dbStatus === 'error') {
      return (
        <button
          type="button"
          onClick={loadDashboard}
          title="Koneksi ke Google Sheets gagal — klik untuk muat ulang"
          aria-label="Koneksi Google Sheets Terputus"
          className={`${commonClass} border-red-200 bg-red-50 text-red-800 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-300`}
        >
          <WifiOff className="h-4 w-4" />
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => (tabPerms.database ? setActiveTab('database') : loadDashboard())}
        title="Mode Demo Lokal — klik untuk pengaturan database"
        aria-label="Mode Demo Lokal"
        className={`${commonClass} border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200`}
      >
        <HardDrive className="h-4 w-4" />
      </button>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-[#F2F7F4] pb-20 text-slate-900 md:pb-10 dark:bg-[#031A12] dark:text-emerald-50">
        <img
          src={siteConfig.backgroundImageUrl || bgImage}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none fixed inset-0 h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 bg-[#F2F7F4]/90 backdrop-blur-[2px] dark:bg-[#031A12]/90"
        />
        <div
          aria-hidden="true"
          className="aha-math-pattern pointer-events-none fixed inset-0 z-[1]"
        />

        <div
          aria-hidden={isPushingData}
          className={`relative z-10 min-h-screen ${isPushingData ? 'pointer-events-none select-none' : ''}`}
        >
          {/* Sidebar Desktop (Dapat Di-minimize menjadi Rail Ikon) */}
          <aside
            className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-emerald-950/10 text-emerald-50 transition-all duration-200 lg:flex dark:border-emerald-900/70 ${
              sidebarHidden ? 'w-[72px]' : 'w-72'
            }`}
            style={{ backgroundColor: theme === 'dark' ? accent.sidebarBgDark : accent.sidebarBg }}
          >
            <div
              className={`flex shrink-0 items-center border-b border-white/10 py-3 ${
                sidebarHidden ? 'justify-center px-2' : 'justify-between gap-2 px-4'
              }`}
            >
              {!sidebarHidden && (
                <div className="min-w-0 flex-1">
                  <BrandLogo
                    customLogoUrl={siteConfig.logoDataUrl}
                    brandName={siteConfig.brandName}
                    slogan={siteConfig.slogan}
                    variant="dark-bg"
                    size="sm"
                    showSlogan={true}
                  />
                </div>
              )}
              <button
                type="button"
                onClick={toggleSidebarHidden}
                title={sidebarHidden ? 'Perluas side menu' : 'Perkecil side menu'}
                aria-label={sidebarHidden ? 'Perluas side menu' : 'Perkecil side menu'}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-emerald-200/80 transition-colors hover:bg-white/10 hover:text-white"
              >
                {sidebarHidden ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            </div>

            <nav
              aria-label="Menu utama dashboard"
              className={`flex-1 overflow-y-auto py-4 ${
                sidebarHidden ? 'space-y-3 px-2' : 'space-y-5 px-3 py-5'
              }`}
            >
              {navGroups.map((group) => {
                const items = group.items.filter((it) => it.visible);
                if (items.length === 0) return null;
                return (
                  <div key={group.groupLabel}>
                    {!sidebarHidden && (
                      <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-emerald-300/55">
                        {group.groupLabel}
                      </p>
                    )}
                    <ul className={sidebarHidden ? 'flex flex-col items-center space-y-1.5' : 'mt-1.5 space-y-1'}>
                      {items.map((nav) => {
                        const isActive = activeTab === nav.id;
                        if (sidebarHidden) {
                          return (
                            <li key={nav.id}>
                              <button
                                type="button"
                                onClick={() => handleSelectView(nav.id)}
                                title={nav.badge !== undefined ? `${nav.label} (${nav.badge})` : nav.label}
                                aria-label={nav.label}
                                className={`relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
                                  isActive
                                    ? 'bg-emerald-500/25 text-emerald-300'
                                    : 'text-emerald-200/75 hover:bg-emerald-900/50 hover:text-white'
                                }`}
                              >
                                {nav.icon}
                                {nav.badge !== undefined && (
                                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 font-mono text-[9px] font-bold leading-none tabular-nums text-slate-950">
                                    {nav.badge > 99 ? '99+' : nav.badge}
                                  </span>
                                )}
                              </button>
                            </li>
                          );
                        }
                        return (
                          <li key={nav.id}>
                            <button
                              type="button"
                              onClick={() => handleSelectView(nav.id)}
                              className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                                isActive
                                  ? 'bg-emerald-500/20 font-semibold text-white'
                                  : 'text-emerald-100/75 hover:bg-emerald-900/50 hover:text-white'
                              }`}
                            >
                              <span className="flex min-w-0 items-center gap-2.5">
                                <span className={isActive ? 'text-emerald-300' : 'text-emerald-300/70'}>
                                  {nav.icon}
                                </span>
                                <span className="leading-snug whitespace-normal">{nav.label}</span>
                              </span>
                              {nav.badge !== undefined && (
                                <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-amber-300">
                                  {nav.badge}
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}

              {(canSeeSettingsGroup || canSeeAdvancedGroup) && (
                <div>
                  {sidebarHidden ? (
                    <div className="my-2 border-t border-white/10" aria-hidden="true" />
                  ) : (
                    <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-emerald-300/55">
                      Sistem
                    </p>
                  )}

                  {sidebarHidden ? (
                    <div className="flex flex-col items-center space-y-1.5">
                      {canSeeSettingsGroup &&
                        appearanceSubItems
                          .filter((item) => item.visible)
                          .map((item) => {
                            const isSubActive =
                              activeTab === 'appearance' &&
                              (item.id === 'modul'
                                ? appearanceTab === 'modul' || appearanceTab === 'prefix'
                                : item.id === 'pengingat'
                                  ? appearanceTab === 'pengingat'
                                  : item.id === 'promo'
                                    ? appearanceTab === 'promo'
                                    : item.id === 'pesan'
                                      ? appearanceTab === 'pesan'
                                      : item.id === 'portal'
                                        ? appearanceTab === 'portal'
                                        : ['umum', 'media', 'katalog', 'info', 'chat', 'dashboard'].includes(appearanceTab));
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => handleSelectView('appearance', item.id)}
                                title={`Pengaturan: ${item.label}`}
                                aria-label={`Pengaturan: ${item.label}`}
                                className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
                                  isSubActive
                                    ? 'bg-emerald-500/25 text-white'
                                    : 'text-emerald-200/75 hover:bg-emerald-900/50 hover:text-white'
                                }`}
                              >
                                {item.icon}
                              </button>
                            );
                          })}

                      {canSeeSettingsGroup && canSeeAdvancedGroup && (
                        <div className="my-1 w-8 border-t border-white/10" aria-hidden="true" />
                      )}

                      {canSeeAdvancedGroup &&
                        advancedNavItems
                          .filter((item) => item.visible)
                          .map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleSelectView(item.id)}
                              title={item.label}
                              aria-label={item.label}
                              className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
                                activeTab === item.id
                                  ? 'bg-emerald-500/25 text-white'
                                  : 'text-emerald-200/75 hover:bg-emerald-900/50 hover:text-white'
                              }`}
                            >
                              {item.icon}
                            </button>
                          ))}
                    </div>
                  ) : (
                    <div className="mt-1.5 space-y-1">
                      {canSeeSettingsGroup && (
                        <>
                          <button
                            type="button"
                            onClick={() => setSettingsMenuExpanded((prev) => !prev)}
                            aria-expanded={settingsMenuExpanded}
                            className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                              activeTab === 'appearance'
                                ? 'bg-emerald-500/20 font-semibold text-white'
                                : 'text-emerald-100/75 hover:bg-emerald-900/50 hover:text-white'
                            }`}
                          >
                            <span className="flex items-center gap-2.5">
                              <Settings className="h-4 w-4 shrink-0 text-emerald-300" />
                              <span>Pengaturan</span>
                            </span>
                            <ChevronDown
                              className={`h-3.5 w-3.5 text-emerald-300/75 transition-transform duration-150 ${
                                settingsMenuExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </button>

                          {settingsMenuExpanded && (
                            <ul className="ml-3 space-y-1 border-l border-emerald-700/60 pl-2.5">
                              {appearanceSubItems
                                .filter((item) => item.visible)
                                .map((item) => {
                                  const isSubActive =
                                    activeTab === 'appearance' &&
                                    (item.id === 'modul'
                                      ? appearanceTab === 'modul' || appearanceTab === 'prefix'
                                      : item.id === 'pengingat'
                                        ? appearanceTab === 'pengingat'
                                        : item.id === 'promo'
                                          ? appearanceTab === 'promo'
                                          : item.id === 'pesan'
                                            ? appearanceTab === 'pesan'
                                            : item.id === 'portal'
                                              ? appearanceTab === 'portal'
                                              : ['umum', 'media', 'katalog', 'info', 'chat', 'dashboard'].includes(appearanceTab));
                                  return (
                                    <li key={item.id}>
                                      <button
                                        type="button"
                                        onClick={() => handleSelectView('appearance', item.id)}
                                        className={`flex min-h-[36px] w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                                          isSubActive
                                            ? 'bg-emerald-500/25 font-semibold text-white'
                                            : 'text-emerald-100/75 hover:bg-emerald-900/50 hover:text-white'
                                        }`}
                                      >
                                        {item.icon}
                                        <span className="leading-snug whitespace-normal">{item.label}</span>
                                      </button>
                                    </li>
                                  );
                                })}
                            </ul>
                          )}
                        </>
                      )}

                      {canSeeAdvancedGroup && (
                        <>
                          <button
                            type="button"
                            onClick={() => setAdvancedMenuExpanded((prev) => !prev)}
                            aria-expanded={advancedMenuExpanded}
                            className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${
                              isAdvancedActive
                                ? 'bg-emerald-500/20 font-semibold text-white'
                                : 'text-emerald-100/75 hover:bg-emerald-900/50 hover:text-white'
                            }`}
                          >
                            <span className="flex items-center gap-2.5">
                              <SlidersHorizontal className="h-4 w-4 shrink-0 text-emerald-300" />
                              <span>Pengaturan Lanjutan</span>
                            </span>
                            <ChevronDown
                              className={`h-3.5 w-3.5 text-emerald-300/75 transition-transform duration-150 ${
                                advancedMenuExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </button>

                          {advancedMenuExpanded && (
                            <ul className="ml-3 space-y-1 border-l border-emerald-700/60 pl-2.5">
                              {advancedNavItems
                                .filter((item) => item.visible)
                                .map((item) => (
                                  <li key={item.id}>
                                    <button
                                      type="button"
                                      onClick={() => handleSelectView(item.id)}
                                      className={`flex min-h-[36px] w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                                        activeTab === item.id
                                          ? 'bg-emerald-500/25 font-semibold text-white'
                                          : 'text-emerald-100/75 hover:bg-emerald-900/50 hover:text-white'
                                      }`}
                                    >
                                      {item.icon}
                                      <span className="leading-snug whitespace-normal">{item.label}</span>
                                    </button>
                                  </li>
                                ))}
                            </ul>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
            </nav>

            <div className={`shrink-0 border-t border-emerald-800/40 ${sidebarHidden ? 'flex justify-center p-2.5' : 'p-4'}`}>
              <button
                type="button"
                onClick={onLogout}
                title="Keluar"
                aria-label="Keluar"
                className={`flex items-center justify-center rounded-lg border border-emerald-800/70 font-semibold text-emerald-100/85 transition-colors hover:bg-red-950/60 hover:text-red-200 ${
                  sidebarHidden ? 'h-10 w-10' : 'min-h-[38px] w-full gap-2 px-3 py-1.5 text-xs'
                }`}
              >
                <LogOut className="h-4 w-4 shrink-0" />
                {!sidebarHidden && <span>Keluar</span>}
              </button>
            </div>
          </aside>

          {/* Drawer Navigasi Mobile */}
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <div
                aria-hidden="true"
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 bg-[#031A12]/70 backdrop-blur-xs"
              />
              <aside
                className="relative z-10 flex w-72 max-w-[82vw] flex-col text-emerald-50 shadow-2xl"
                style={{ backgroundColor: theme === 'dark' ? accent.sidebarBgDark : accent.sidebarBg }}
              >
                <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <BrandLogo
                      customLogoUrl={siteConfig.logoDataUrl}
                      brandName={siteConfig.brandName}
                      slogan={siteConfig.slogan}
                      variant="dark-bg"
                      size="sm"
                      showSlogan={true}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Tutup menu"
                    className="rounded-lg p-2 text-emerald-200 hover:bg-emerald-900/60 hover:text-white"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
                  {navGroups.map((group) => {
                    const items = group.items.filter((it) => it.visible);
                    if (items.length === 0) return null;
                    return (
                      <div key={group.groupLabel}>
                        <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-emerald-300/55">
                          {group.groupLabel}
                        </p>
                        <ul className="mt-1.5 space-y-1">
                          {items.map((nav) => {
                            const isActive = activeTab === nav.id;
                            return (
                              <li key={nav.id}>
                                <button
                                  type="button"
                                  onClick={() => handleSelectView(nav.id)}
                                  className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium ${
                                    isActive
                                      ? 'bg-emerald-500/20 font-semibold text-white'
                                      : 'text-emerald-100/80 hover:bg-emerald-900/50 hover:text-white'
                                  }`}
                                >
                                  <span className="flex items-center gap-2.5">
                                    {nav.icon}
                                    <span>{nav.label}</span>
                                  </span>
                                  {nav.badge !== undefined && (
                                    <span className="font-mono text-xs font-bold tabular-nums text-amber-300">
                                      {nav.badge}
                                    </span>
                                  )}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })}

                  {(canSeeSettingsGroup || canSeeAdvancedGroup) && (
                    <div>
                      <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-emerald-300/55">
                        Sistem
                      </p>
                      <div className="mt-1.5 space-y-1">
                        {canSeeSettingsGroup && (
                          <>
                            <button
                              type="button"
                              onClick={() => setSettingsMenuExpanded((prev) => !prev)}
                              className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium ${
                                activeTab === 'appearance'
                                  ? 'bg-emerald-500/20 font-semibold text-white'
                                  : 'text-emerald-100/80 hover:bg-emerald-900/50 hover:text-white'
                              }`}
                            >
                              <span className="flex items-center gap-2.5">
                                <Settings className="h-4 w-4 shrink-0" />
                                <span>Pengaturan</span>
                              </span>
                              <ChevronDown
                                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                                  settingsMenuExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                            {settingsMenuExpanded && (
                              <ul className="ml-3 space-y-1 border-l border-emerald-700/60 pl-2.5">
                                {appearanceSubItems
                                  .filter((item) => item.visible)
                                  .map((item) => {
                                    const isSubActive =
                                      activeTab === 'appearance' &&
                                      (item.id === 'modul'
                                        ? appearanceTab === 'modul' || appearanceTab === 'prefix'
                                        : item.id === 'pengingat'
                                          ? appearanceTab === 'pengingat'
                                          : item.id === 'promo'
                                            ? appearanceTab === 'promo'
                                            : item.id === 'pesan'
                                              ? appearanceTab === 'pesan'
                                              : item.id === 'portal'
                                                ? appearanceTab === 'portal'
                                                : ['umum', 'media', 'katalog', 'info', 'chat', 'dashboard'].includes(appearanceTab));
                                    return (
                                      <li key={item.id}>
                                        <button
                                          type="button"
                                          onClick={() => handleSelectView('appearance', item.id)}
                                          className={`flex min-h-[38px] w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium ${
                                            isSubActive
                                              ? 'bg-emerald-500/25 font-semibold text-white'
                                              : 'text-emerald-100/80 hover:bg-emerald-900/50'
                                          }`}
                                        >
                                          {item.icon}
                                          <span className="leading-snug whitespace-normal">{item.label}</span>
                                        </button>
                                      </li>
                                    );
                                  })}
                              </ul>
                            )}
                          </>
                        )}

                        {canSeeAdvancedGroup && (
                          <>
                            <button
                              type="button"
                              onClick={() => setAdvancedMenuExpanded((prev) => !prev)}
                              className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium ${
                                isAdvancedActive
                                  ? 'bg-emerald-500/20 font-semibold text-white'
                                  : 'text-emerald-100/80 hover:bg-emerald-900/50 hover:text-white'
                              }`}
                            >
                              <span className="flex items-center gap-2.5">
                                <SlidersHorizontal className="h-4 w-4 shrink-0" />
                                <span>Pengaturan Lanjutan</span>
                              </span>
                              <ChevronDown
                                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                                  advancedMenuExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                            {advancedMenuExpanded && (
                              <ul className="ml-3 space-y-1 border-l border-emerald-700/60 pl-2.5">
                                {advancedNavItems
                                  .filter((item) => item.visible)
                                  .map((item) => (
                                    <li key={item.id}>
                                      <button
                                        type="button"
                                        onClick={() => handleSelectView(item.id)}
                                        className={`flex min-h-[38px] w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium ${
                                          activeTab === item.id
                                            ? 'bg-emerald-500/25 font-semibold text-white'
                                            : 'text-emerald-100/80 hover:bg-emerald-900/50'
                                        }`}
                                      >
                                        {item.icon}
                                        <span className="leading-snug whitespace-normal">{item.label}</span>
                                      </button>
                                    </li>
                                  ))}
                              </ul>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </nav>

                <div className="border-t border-emerald-800/40 p-4">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLogout();
                    }}
                    className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-emerald-800/70 text-xs font-semibold text-emerald-100 hover:bg-red-950/60"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Keluar dari Dashboard</span>
                  </button>
                </div>
              </aside>
            </div>
          )}

          {/* Area Kanan: Header + Konten */}
          <div className={`flex min-h-screen flex-col transition-all duration-200 ${sidebarHidden ? 'lg:pl-[72px]' : 'lg:pl-72'}`}>
            <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-emerald-900/70 dark:bg-[#062117]/95">
              <div className="flex min-h-[64px] items-center justify-between gap-3 px-4 py-2 sm:px-6">
                {/* Kiri: Tombol Menu Mobile + Toggle Hide Sidebar Desktop + Judul Halaman */}
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(true)}
                    aria-label="Buka menu navigasi"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 lg:hidden dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100"
                  >
                    <Menu className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={toggleSidebarHidden}
                    title={sidebarHidden ? 'Perluas side menu' : 'Perkecil side menu'}
                    aria-label={sidebarHidden ? 'Perluas side menu' : 'Perkecil side menu'}
                    className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 lg:inline-flex dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/60"
                  >
                    {sidebarHidden ? (
                      <PanelLeftOpen className="h-4 w-4" />
                    ) : (
                      <PanelLeftClose className="h-4 w-4" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <h1 className="text-base font-bold leading-snug text-slate-900 sm:text-lg dark:text-white">
                      {pageMeta[activeTab].title}
                    </h1>
                    <p className="hidden text-xs leading-snug text-slate-500 sm:block dark:text-emerald-200/65">
                      {pageMeta[activeTab].subtitle}
                    </p>
                  </div>
                </div>

                {/* Kanan: Versi Aplikasi + Tarik/Kirim Data + Status Koneksi + Tema + Menu Akun */}
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className="hidden h-[34px] items-center rounded-lg border border-emerald-200 bg-emerald-50/90 px-2.5 font-mono text-[11px] font-bold text-emerald-900 sm:inline-flex dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-200"
                    title={`Versi Aplikasi AHA MATH LAB ${APP_VERSION}`}
                  >
                    {APP_VERSION}
                  </span>

                  {canSyncDatabase && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={syncBusy !== null}
                        onClick={() => void handlePullFromDatabase()}
                        title="Tarik Data dari Google Sheets (Pull)"
                        aria-label="Tarik Data dari Google Sheets"
                        className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/60"
                      >
                        <DownloadCloud
                          className={`h-4 w-4 ${syncBusy === 'pull' ? 'animate-pulse text-emerald-700' : ''}`}
                        />
                      </button>
                      <button
                        type="button"
                        disabled={syncBusy !== null}
                        onClick={() => void handlePushToDatabase()}
                        title="Kirim Data ke Google Sheets (Push)"
                        aria-label="Kirim Data ke Google Sheets"
                        className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/60"
                      >
                        <UploadCloud
                          className={`h-4 w-4 ${syncBusy === 'push' ? 'animate-pulse text-emerald-700' : ''}`}
                        />
                      </button>
                    </div>
                  )}

                  <div className="relative" ref={settingsSyncMenuRef}>
                    {(() => {
                      const isDemo = session.mode !== 'gas';
                      const phase = isDemo ? 'idle' : localSyncState.settingsPhase;
                      const isSpinning = syncingSettingsNow || phase === 'syncing';
                      const toneClass = isDemo
                        ? 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300'
                        : isSpinning
                        ? 'border-teal-300 bg-teal-50 text-teal-900 dark:border-teal-700 dark:bg-teal-950/60 dark:text-teal-200'
                        : phase === 'synced'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : phase === 'pending' || phase === 'offline'
                        ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200'
                        : phase === 'error'
                        ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-200'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-200';
                      const shortLabel = isDemo
                        ? 'Pengaturan Lokal'
                        : isSpinning
                        ? 'Sinkron...'
                        : phase === 'synced'
                        ? 'Tersinkron'
                        : phase === 'pending'
                        ? 'Belum Terkirim'
                        : phase === 'offline'
                        ? 'Offline (IDB)'
                        : phase === 'error'
                        ? 'Gagal Sinkron'
                        : 'Cek Sinkron';
                      const dotClass = isDemo
                        ? 'bg-slate-400'
                        : isSpinning
                        ? 'bg-teal-500 animate-pulse'
                        : phase === 'synced'
                        ? 'bg-emerald-500'
                        : phase === 'pending' || phase === 'offline'
                        ? 'bg-amber-500'
                        : phase === 'error'
                        ? 'bg-rose-500'
                        : 'bg-slate-400';

                      return (
                        <>
                          <button
                            type="button"
                            onClick={() => setShowSettingsSyncMenu((prev) => !prev)}
                            aria-expanded={showSettingsSyncMenu}
                            title={
                              localSyncState.settingsLastSyncedAt
                                ? `Status Pengaturan IndexedDB → Google Sheets: ${shortLabel} (Terakhir: ${localSyncState.settingsLastSyncedAt})`
                                : `Status Pengaturan IndexedDB → Google Sheets: ${shortLabel}`
                            }
                            className={`inline-flex h-[34px] items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${toneClass}`}
                          >
                            {isSpinning ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                            ) : (
                              <span className={`h-2 w-2 rounded-full shrink-0 ${dotClass}`} />
                            )}
                            <span className="hidden xl:inline">{shortLabel}</span>
                          </button>

                          {showSettingsSyncMenu && (
                            <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-emerald-800 dark:bg-[#062117]">
                              <div className="border-b border-slate-200 bg-emerald-50/60 px-4 py-3 dark:border-emerald-800 dark:bg-[#031A12]/80">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                                    Sinkronisasi Pengaturan
                                  </p>
                                  <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${
                                    isDemo
                                      ? 'text-slate-600 dark:text-slate-300'
                                      : phase === 'synced'
                                      ? 'text-emerald-700 dark:text-emerald-300'
                                      : phase === 'error'
                                      ? 'text-rose-700 dark:text-rose-300'
                                      : phase === 'pending' || phase === 'offline'
                                      ? 'text-amber-700 dark:text-amber-300'
                                      : 'text-teal-700 dark:text-teal-300'
                                  }`}>
                                    <span className={`h-2 w-2 rounded-full ${dotClass}`} />
                                    {shortLabel}
                                  </span>
                                </div>
                                <p className="mt-1 text-[11px] text-slate-600 dark:text-emerald-200/75">
                                  Memantau pengiriman pengaturan dari IndexedDB browser ke Google Spreadsheet secara real-time.
                                </p>
                              </div>

                              <div className="space-y-2.5 p-4 text-[11px]">
                                <dl className="space-y-1.5 text-slate-600 dark:text-slate-300">
                                  <div className="flex items-center justify-between gap-2">
                                    <dt>Antrean IndexedDB:</dt>
                                    <dd className="font-mono font-bold text-slate-900 dark:text-white">
                                      {localSyncState.pendingCount} tertunda
                                    </dd>
                                  </div>
                                  <div className="flex items-center justify-between gap-2">
                                    <dt>Sinkron Terakhir:</dt>
                                    <dd className="font-mono text-slate-900 dark:text-white">
                                      {localSyncState.settingsLastSyncedAt || 'Belum pernah'}
                                    </dd>
                                  </div>
                                </dl>

                                {localSyncState.settingsLastError && !isDemo && (
                                  <p className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-[11px] leading-relaxed text-rose-800 dark:border-rose-800/80 dark:bg-rose-950/50 dark:text-rose-200">
                                    {localSyncState.settingsLastError}
                                  </p>
                                )}

                                {!isDemo && (
                                  <button
                                    type="button"
                                    disabled={syncingSettingsNow || !gasUrl.trim()}
                                    onClick={async () => {
                                      setSyncingSettingsNow(true);
                                      try {
                                        const res = await syncAllSettingsToSpreadsheet({
                                          gasUrl,
                                          spreadsheetUrl,
                                          defaultValidityDays: settings.default_validity_days,
                                          rolePermissions,
                                          actorUsername: session.username,
                                          siteConfig: loadSiteConfig(),
                                        });
                                        if (res.synced) {
                                          showToast(res.message);
                                        } else {
                                          setErrorBanner(res.message);
                                        }
                                      } catch (err) {
                                        setErrorBanner(
                                          err instanceof Error
                                            ? err.message
                                            : 'Gagal menyinkronkan pengaturan ke Google Spreadsheet.'
                                        );
                                      } finally {
                                        setSyncingSettingsNow(false);
                                      }
                                    }}
                                    className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#064E3B] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50"
                                  >
                                    {syncingSettingsNow ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <UploadCloud className="h-3.5 w-3.5" />
                                    )}
                                    <span>
                                      {syncingSettingsNow
                                        ? 'Mengirim ke Spreadsheet...'
                                        : 'Kirim Semua Pengaturan Sekarang'}
                                    </span>
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>

                  <div>{renderDbConnectionBadge()}</div>

                  <button
                    type="button"
                    onClick={onToggleTheme}
                    aria-label={theme === 'dark' ? 'Ubah ke Mode Terang' : 'Ubah ke Mode Gelap'}
                    title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
                    className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/60"
                  >
                    {theme === 'dark' ? (
                      <Sun className="h-4 w-4 text-amber-400" />
                    ) : (
                      <Moon className="h-4 w-4" />
                    )}
                  </button>

                  <div className="relative" ref={userMenuRef}>
                    <button
                      type="button"
                      onClick={() => setShowUserMenu((prev) => !prev)}
                      aria-expanded={showUserMenu}
                      aria-haspopup="menu"
                      className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-emerald-700/40 hover:bg-emerald-50/70 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-50 dark:hover:border-emerald-500 dark:hover:bg-emerald-900/60 whitespace-nowrap shrink-0"
                    >
                      <UserCircle2 className="h-4 w-4 text-emerald-800 dark:text-emerald-300" />
                      <span className="hidden sm:inline">{session.username}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-150 ${
                          showUserMenu ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {showUserMenu && (
                      <div
                        role="menu"
                        className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-emerald-800 dark:bg-[#062117]"
                      >
                        <div className="border-b border-slate-200 bg-emerald-50/60 px-4 py-3 dark:border-emerald-800 dark:bg-[#031A12]/80">
                          <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                            Informasi Profil Akun
                          </p>
                          <div className="mt-1.5 flex items-center justify-between gap-2">
                            <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                              {session.username}
                            </span>
                            <span className="font-mono text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                              {session.role}
                            </span>
                          </div>
                          <dl className="mt-2 space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                            <div className="flex justify-between gap-2">
                              <dt>Mode Koneksi:</dt>
                              <dd className="font-semibold text-slate-800 dark:text-slate-200">
                                {session.mode === 'gas' ? 'Google Sheets' : 'Demo Lokal'}
                              </dd>
                            </div>
                            <div className="flex justify-between gap-2">
                              <dt>Waktu Login:</dt>
                              <dd className="font-mono tabular-nums">{session.loggedInAt}</dd>
                            </div>
                            <div className="flex justify-between gap-2">
                              <dt>Default Masa Berlaku:</dt>
                              <dd className="font-mono tabular-nums">
                                {settings.default_validity_days
                                  ? `${settings.default_validity_days} Hari`
                                  : 'Selamanya'}
                              </dd>
                            </div>
                          </dl>
                        </div>

                        <div className="space-y-1 p-2">
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setShowUserMenu(false);
                              setResetPwError('');
                              setOldPwInput('');
                              setNewPwInput('');
                              setConfirmPwInput('');
                              setShowResetOwnPwModal(true);
                            }}
                            className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-700 transition-colors hover:bg-emerald-50 hover:text-emerald-900 dark:text-emerald-100 dark:hover:bg-emerald-900/60"
                          >
                            <Lock className="h-4 w-4 text-emerald-800 dark:text-emerald-300" />
                            <span>Reset Password Akun</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={onToggleTheme}
                            className="flex min-h-[40px] w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-emerald-100 dark:hover:bg-emerald-900/60"
                          >
                            <span className="flex items-center gap-2.5">
                              {theme === 'dark' ? (
                                <Sun className="h-4 w-4 text-amber-500" />
                              ) : (
                                <Moon className="h-4 w-4 text-slate-600" />
                              )}
                              <span>Tampilan: {theme === 'dark' ? 'Mode Gelap' : 'Mode Terang'}</span>
                            </span>
                            <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                              Ubah
                            </span>
                          </button>

                          <div className="my-1 border-t border-slate-200 dark:border-emerald-800" />

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setShowUserMenu(false);
                              onLogout();
                            }}
                            className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
                          >
                            <LogOut className="h-4 w-4" />
                            <span>Keluar dari Dashboard</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </header>

            <main className="mx-auto w-full max-w-[1400px] flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
              {errorBanner && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/95 px-4 py-3 text-xs font-medium text-red-900 dark:border-red-900/60 dark:bg-red-950/90 dark:text-red-200"
                >
                  <span>{errorBanner}</span>
                  <button
                    type="button"
                    onClick={loadDashboard}
                    className="font-semibold underline hover:no-underline"
                  >
                    Coba Lagi
                  </button>
                </div>
              )}

              {/* Tab 0: Ringkasan Penjualan (Landing Default Seller Dashboard) */}
              {activeTab === 'overview' && canSeeOverview && (
                <React.Suspense
                  fallback={
                    <div className="flex min-h-[220px] items-center justify-center rounded-xl border border-slate-200 bg-white/80 p-8 text-xs font-medium text-slate-600 dark:border-emerald-800/70 dark:bg-[#062117]/80 dark:text-emerald-200/80">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin text-emerald-700 dark:text-emerald-400" />
                      Memuat ringkasan penjualan...
                    </div>
                  }
                >
                  <SalesOverviewView
                    orders={orders}
                    licenses={licenses}
                    logs={logs}
                    theme={theme}
                    loading={loading}
                    canViewOrders={tabPerms.orders}
                    canViewLicenses={tabPerms.licenses}
                    canAddLicense={actionPerms.can_add_license}
                    canExportPdf={actionPerms.can_export_pdf}
                    onOpenOrders={() => setActiveTab('orders')}
                    onOpenLicenses={() => setActiveTab('licenses')}
                    onAddLicense={() => setShowAddModal(true)}
                    onOpenBulk={() => setShowBulkModal(true)}
                    onExportPdf={() => exportLicensesReportPdf(licenses)}
                    siteConfig={siteConfig}
                  />
                </React.Suspense>
              )}

              {/* Tab 1: Daftar Lisensi & Produk */}
              {activeTab === 'licenses' && tabPerms.licenses && (
                <section className="space-y-4">
                  {/* Peringatan Pengingat Masa Aktif H-N */}
                  {expiringLicenses.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300/90 bg-amber-50/95 px-4 py-3 text-xs text-amber-950 backdrop-blur-md dark:border-amber-800/80 dark:bg-amber-950/50 dark:text-amber-100">
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        <div>
                          <p className="font-bold">
                            {expiringLicenses.length} lisensi aktif akan berakhir dalam &le;{reminderDaysWindow} hari atau sudah expired.
                          </p>
                          <p className="mt-0.5 text-[11px] text-amber-800/90 dark:text-amber-200/80">
                            Kirim pengingat perpanjangan via Email / WhatsApp atau saring daftar lisensi untuk tindak lanjut cepat.
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setExpiringOnly((prev) => !prev)}
                          className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            expiringOnly
                              ? 'border-amber-700 bg-amber-700 text-white'
                              : 'border-amber-300 bg-white text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-[#062117] dark:text-amber-200'
                          }`}
                        >
                          {expiringOnly
                            ? `Tampilkan Semua (${licenses.length})`
                            : `Filter H-${reminderDaysWindow} (${expiringLicenses.length})`}
                        </button>
                        {canManageReminders && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSelectView('appearance', 'pengingat')}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-700 dark:bg-[#062117] dark:text-amber-200 whitespace-nowrap"
                            >
                              <Bell className="h-3.5 w-3.5" />
                              <span>Atur Otomatis</span>
                            </button>
                            <button
                              type="button"
                              disabled={reminderBatchBusy}
                              onClick={() => void handleTriggerAutoReminders()}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                            >
                              <Mail className="h-3.5 w-3.5" />
                              <span>
                                {reminderBatchBusy
                                  ? 'Mengirim...'
                                  : 'Kirim Pengingat WA & Email'}
                              </span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Ringkasan Angka Lisensi Ringkas */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      {
                        label: 'Total Lisensi',
                        value: stats.total,
                        colorClass: 'text-slate-900 dark:text-white',
                      },
                      {
                        label: 'Lisensi Aktif',
                        value: stats.active,
                        colorClass: 'text-emerald-800 dark:text-emerald-300',
                      },
                      {
                        label: 'Kuota Penuh',
                        value: stats.full,
                        colorClass: 'text-amber-700 dark:text-amber-400',
                      },
                      {
                        label: 'Akses Hari Ini',
                        value: stats.todayAccess,
                        colorClass: 'text-emerald-900 dark:text-emerald-200',
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-xl border border-slate-200/90 bg-white px-4 py-3.5 dark:border-emerald-900/70 dark:bg-[#062117]"
                      >
                        <p className="text-xs font-medium text-slate-500 dark:text-emerald-200/65">
                          {stat.label}
                        </p>
                        <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${stat.colorClass}`}>
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3 rounded-xl border border-slate-200 bg-white/95 p-4 backdrop-blur-md transition-colors duration-200 dark:border-emerald-800/80 dark:bg-[#062117]/95">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari nama klien, kode lisensi, atau hardware ID..."
                        className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:placeholder:text-emerald-200/40"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {actionPerms.can_add_license && (
                        <>
                          <button
                            type="button"
                            onClick={() => setShowBulkModal(true)}
                            title="Buat hingga 50 kode lisensi atau impor dari file CSV / Excel"
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-200 dark:hover:bg-emerald-800/60 whitespace-nowrap shrink-0"
                          >
                            <Layers className="h-4 w-4" />
                            <span>Bulk / Import</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowAddModal(true)}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#065F46] active:scale-[0.98] whitespace-nowrap shrink-0"
                          >
                            <Plus className="h-4 w-4" />
                            <span>Tambah Lisensi</span>
                          </button>
                        </>
                      )}

                      {actionPerms.can_export_pdf && (
                        <button
                          type="button"
                          disabled={filteredLicenses.length === 0}
                          onClick={() => exportLicensesReportPdf(filteredLicenses)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200 whitespace-nowrap"
                        >
                          <FileDown className="h-3.5 w-3.5" />
                          <span>Ekspor PDF</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={loadDashboard}
                        disabled={loading}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 whitespace-nowrap"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                        <span>Refresh</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-emerald-800/80">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#031A12]">
                        {(
                          [
                            { id: 'all', label: 'Semua Status' },
                            { id: 'active', label: 'Aktif' },
                            { id: 'full', label: 'Penuh 2/2' },
                            { id: 'inactive', label: 'Nonaktif' },
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setFilter(tab.id)}
                            className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                              filter === tab.id
                                ? 'bg-white text-emerald-950 shadow-xs dark:bg-[#0B3526] dark:text-white'
                                : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/70'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <select
                        aria-label="Filter berdasarkan modul LAB aktif"
                        value={labFilter}
                        onChange={(e) => setLabFilter(e.target.value)}
                        className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                      >
                        <option value="all">Semua Sub-Modul Dijual ({SELLABLE_MODULES.length})</option>
                        {SELLABLE_MODULES.map((mod) => (
                          <option key={mod.code} value={mod.code}>
                            {mod.categoryName} · {mod.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#031A12]">
                      <button
                        type="button"
                        onClick={() => setViewMode('grid')}
                        aria-label="Tampilan Grid"
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                          viewMode === 'grid'
                            ? 'bg-white text-emerald-950 shadow-xs dark:bg-[#0B3526] dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/70'
                        }`}
                      >
                        <LayoutGrid className="h-3.5 w-3.5" />
                        <span>Grid</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('table')}
                        aria-label="Tampilan Tabel"
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                          viewMode === 'table'
                            ? 'bg-white text-emerald-950 shadow-xs dark:bg-[#0B3526] dark:text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/70'
                        }`}
                      >
                        <Table2 className="h-3.5 w-3.5" />
                        <span>Tabel</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Bar Pemilihan & Bulk Print / Bulk CRUD */}
                {filteredLicenses.length > 0 &&
                  (actionPerms.can_bulk_action || actionPerms.can_export_pdf) && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md dark:border-emerald-800/80 dark:bg-[#062117]/95">
                      <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-emerald-100">
                        <input
                          type="checkbox"
                          checked={allOnPageSelected}
                          onChange={(e) => toggleSelectPage(pageKeys, e.target.checked)}
                          className="h-4 w-4 cursor-pointer rounded border-slate-300 text-emerald-800 focus:ring-emerald-700 dark:border-emerald-700 dark:bg-[#031A12]"
                        />
                        <span>Pilih halaman ini ({selectedKeys.size} dipilih)</span>
                      </label>

                      {selectedKeys.size > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          {actionPerms.can_export_pdf && (
                            <button
                              type="button"
                              onClick={() => printBulkLicensesPdf(selectedItems)}
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#065F46] whitespace-nowrap"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              <span>Bulk Print PDF ({selectedItems.length})</span>
                            </button>
                          )}

                          {actionPerms.can_bulk_action && actionPerms.can_toggle_status && (
                            <>
                              <button
                                type="button"
                                disabled={bulkBusy}
                                onClick={() => handleBulkOperation('activate')}
                                className="min-h-[38px] rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 whitespace-nowrap"
                              >
                                Bulk Aktifkan
                              </button>

                              <button
                                type="button"
                                disabled={bulkBusy}
                                onClick={() => handleBulkOperation('block')}
                                className="min-h-[38px] rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200 whitespace-nowrap"
                              >
                                Bulk Blokir
                              </button>
                            </>
                          )}

                          {actionPerms.can_bulk_action && actionPerms.can_reset_slot && (
                            <button
                              type="button"
                              disabled={bulkBusy}
                              onClick={() => handleBulkOperation('reset_slots')}
                              className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
                            >
                              Bulk Reset Slot
                            </button>
                          )}

                          {actionPerms.can_bulk_action &&
                            actionPerms.can_delete_license &&
                            (!confirmBulkDelete ? (
                              <button
                                type="button"
                                disabled={bulkBusy}
                                onClick={() => setConfirmBulkDelete(true)}
                                className="min-h-[38px] rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-300 whitespace-nowrap"
                              >
                                Bulk Hapus
                              </button>
                            ) : (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={bulkBusy}
                                  onClick={() => handleBulkOperation('delete')}
                                  className="min-h-[38px] rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 whitespace-nowrap"
                                >
                                  Konfirmasi Hapus ({selectedKeys.size})
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmBulkDelete(false)}
                                  className="min-h-[38px] rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                                >
                                  Batal
                                </button>
                              </div>
                            ))}

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedKeys(new Set());
                              setConfirmBulkDelete(false);
                            }}
                            className="min-h-[38px] px-2 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                          >
                            Batal Pilih
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                {loading && licenses.length === 0 ? (
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white/90 p-5 dark:border-emerald-800/80 dark:bg-[#062117]/90"
                      />
                    ))}
                  </div>
                ) : filteredLicenses.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white/95 p-10 text-center backdrop-blur-md dark:border-emerald-800/80 dark:bg-[#062117]/95">
                    <p className="text-sm font-medium text-slate-700 dark:text-emerald-100">
                      Tidak ada kode lisensi yang sesuai dengan pencarian atau filter.
                    </p>
                    {actionPerms.can_add_license && (
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowBulkModal(true)}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-200"
                        >
                          <Layers className="h-4 w-4" />
                          <span>Bulk / Import CSV</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowAddModal(true)}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
                        >
                          <Plus className="h-4 w-4" />
                          <span>Buat Lisensi Pertama</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : viewMode === 'grid' ? (
                  <div className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {paginatedLicenses.map((item, idx) => (
                        <LicenseCard
                          key={item.license_key}
                          item={item}
                          index={idx}
                          selected={selectedKeys.has(item.license_key)}
                          busyKey={busyKey}
                          permissions={actionPerms}
                          siteWhatsappFallback={siteConfig.contactInfo?.whatsapp}
                          onToggleSelect={toggleSelectKey}
                          onToggleStatus={handleToggleStatus}
                          onToggleLab={handleToggleLabAccess}
                          onToggleModuleCode={handleToggleModuleCode}
                          onResetSlot={handleResetSlot}
                          onDelete={handleDeleteLicense}
                          onEditLicense={(it) => setEditingLicense(it)}
                          onPrintPdf={(it) => printSingleLicensePdf(it)}
                          onDownloadExcelVba={(it) => setExcelModalLicense(it)}
                          onViewDevices={(it) => setHistoryLicense(it)}
                          onViewLogs={(it) => setLogModalLicense(it)}
                          onSendReminderEmail={handleSendReminderEmail}
                        />
                      ))}
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
                      <PaginationBar
                        currentPage={licensePage}
                        totalItems={filteredLicenses.length}
                        pageSize={LICENSE_PAGE_SIZE}
                        onPageChange={setLicensePage}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
                    <LicenseTableView
                      items={paginatedLicenses}
                      selectedKeys={selectedKeys}
                      busyKey={busyKey}
                      permissions={actionPerms}
                      siteWhatsappFallback={siteConfig.contactInfo?.whatsapp}
                      onToggleSelect={toggleSelectKey}
                      onToggleSelectPage={toggleSelectPage}
                      onToggleStatus={handleToggleStatus}
                      onToggleLab={handleToggleLabAccess}
                      onToggleModuleCode={handleToggleModuleCode}
                      onResetSlot={handleResetSlot}
                      onDelete={handleDeleteLicense}
                      onEditLicense={(it) => setEditingLicense(it)}
                      onPrintPdf={(it) => printSingleLicensePdf(it)}
                      onDownloadExcelVba={(it) => setExcelModalLicense(it)}
                      onViewDevices={(it) => setHistoryLicense(it)}
                      onViewLogs={(it) => setLogModalLicense(it)}
                      onSendReminderEmail={handleSendReminderEmail}
                    />
                    <PaginationBar
                      currentPage={licensePage}
                      totalItems={filteredLicenses.length}
                      pageSize={LICENSE_PAGE_SIZE}
                      onPageChange={setLicensePage}
                    />
                  </div>
                )}
              </section>
            )}

            {/* Tab 1B..6 dimuat lazy agar ukuran bundle awal tetap ringan */}
            <React.Suspense
              fallback={
                <div className="flex min-h-[240px] items-center justify-center rounded-xl border border-slate-200 bg-white/80 p-8 text-xs font-medium text-slate-600 dark:border-emerald-800/70 dark:bg-[#062117]/80 dark:text-emerald-200/80">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-emerald-700 dark:text-emerald-400" />
                  Memuat halaman...
                </div>
              }
            >
              {/* Tab 1B: Manajemen Pembelian & Konfirmasi Admin */}
              {activeTab === 'orders' && tabPerms.orders && (
                <OrdersManagementView
                  orders={orders}
                  gasUrl={gasUrl}
                  loading={loading}
                  canConfirmOrder={actionPerms.can_confirm_order}
                  canRejectOrder={
                    session.role === 'Super Admin' ||
                    actionPerms.can_reject_order !== false
                  }
                  canDeleteOrder={
                    session.role === 'Super Admin' ||
                    Boolean(actionPerms.can_delete_order)
                  }
                  canResendEmail={
                    session.role === 'Super Admin' ||
                    actionPerms.can_resend_order_email !== false
                  }
                  onRefresh={refreshOrders}
                  onConfirmOrderPaymentOnly={handleConfirmOrderPaymentOnly}
                  onConfirmOrder={handleConfirmOrder}
                  onRejectOrder={handleRejectOrder}
                  onCancelOrderConfirm={handleCancelOrderConfirm}
                  onDeleteOrder={handleDeleteOrder}
                  onResendOrderEmail={handleResendOrderEmail}
                  onOpenDatabaseSettings={tabPerms.database ? () => handleSelectView('database') : undefined}
                />
              )}

              {/* Tab 2: Log Lisensi & Aktivitas (Gabungan 1 Halaman) */}
              {(activeTab === 'logs' || activeTab === 'license_usage') &&
                (session.role === 'Super Admin' || tabPerms.logs || tabPerms.license_usage) && (
                  <UnifiedLogsView
                    licenses={licenses}
                    logs={logs}
                    usageHistory={usageHistory}
                    loading={loading}
                    canViewUsage={session.role === 'Super Admin' || Boolean(tabPerms.license_usage)}
                    canViewActivity={session.role === 'Super Admin' || Boolean(tabPerms.logs)}
                    canExportPdf={actionPerms.can_export_pdf}
                    canClearLogs={session.role === 'Super Admin' || actionPerms.can_clear_logs !== false}
                    initialTab="both"
                    onRefresh={loadDashboard}
                    onClearAllLogs={handleClearAllLogs}
                    onDeleteLog={handleDeleteLog}
                    onDeleteHistoryEntry={handleDeleteUsageHistoryEntry}
                    onDeleteHistoryByKey={handleDeleteUsageHistoryByKey}
                    onClearAllHistory={handleClearAllUsageHistory}
                  />
                )}

              {/* Tab 3: Menu Pengguna & Pengaturan Hak Akses Setiap Role */}
              {activeTab === 'users' && tabPerms.users && (
                <UsersManagementView
                  users={users}
                  currentUsername={session.username}
                  rolePermissions={rolePermissions}
                  canManageUsers={canManageUsers}
                  canResetPassword={canResetPasswordUser}
                  onSaveRolePermissions={handleSaveRolePermissions}
                  onAddUser={handleAddUser}
                  onUpdateRole={handleUpdateUserRole}
                  onUpdateUser={handleUpdateUser}
                  onResetPassword={handleResetUserPassword}
                  onLoginAsUser={handleLoginAsUser}
                  onGoToLogin={onLogout}
                  onDeleteUser={handleDeleteUser}
                />
              )}

              {/* Tab 4: Menu Modul Lab (Modul Induk -> Excel VBA) */}
              {activeTab === 'scripts' && tabPerms.scripts && (
                <ScriptsVaultView
                  gasUrl={gasUrl}
                  canDownloadSheets={session.role === 'Super Admin' || actionPerms.can_download_sheets}
                  currentUserInfo={{
                    name: session.username,
                    username: session.username,
                    role: session.role,
                  }}
                />
              )}

              {/* Tab 4B: Pengaturan Tampilan, Promo/Bundel, Metode Bayar, Chat, Pengingat & Prefix Admin */}
              {activeTab === 'appearance' && canSeeSettingsGroup && (
                <SiteAppearanceSettingsView
                  initialTab={appearanceTab}
                  showTabBar={true}
                  visibleTabs={
                    appearanceTab === 'modul' || appearanceTab === 'prefix'
                      ? ['modul', 'prefix']
                      : appearanceTab === 'pengingat'
                        ? ['pengingat']
                        : appearanceTab === 'promo'
                          ? ['promo']
                          : appearanceTab === 'pesan'
                            ? ['pesan']
                            : appearanceTab === 'portal'
                              ? ['portal']
                              : ['umum', 'media', 'katalog', 'info', 'chat', 'dashboard']
                  }
                  onToast={(type, text) => {
                    if (type === 'error') {
                      setErrorBanner(text);
                    } else {
                      showToast(text);
                    }
                  }}
                  canManagePrefixes={canSeePrefixSettings}
                  canManageCatalog={canSeeModulSettings}
                  canManagePayments={canSeePaymentSettings}
                  canManageInfoPages={canSeeInfoSettings}
                  canManageBrandingMedia={canManageBrandingMedia}
                  canManageThemeDashboard={canManageThemeDashboard}
                  canManagePromoBundle={canManagePromoBundle}
                  canManageReminders={canManageReminders}
                  canManageChatSettings={canManageChatSettings}
                  pageTitle={appearanceMetaMap[appearanceTab]?.title}
                  pageSubtitle={appearanceMetaMap[appearanceTab]?.subtitle}
                />
              )}

              {/* Tab 4C: Metode Default & Link Pengiriman (Pengaturan Lanjutan) */}
              {activeTab === 'delivery' && (
                <DeliverySettingsView
                  onToast={(type, text) => {
                    if (type === 'error') {
                      setErrorBanner(text);
                    } else {
                      showToast(text);
                    }
                  }}
                />
              )}

              {/* Tab 5: Pengaturan Database, Code.gs & Masa Berlaku */}
              {activeTab === 'database' && tabPerms.database && (
                <DatabaseSettingsView
                  mode={session.mode}
                  adminUsername={session.username}
                  gasUrl={gasUrl}
                  spreadsheetUrl={spreadsheetUrl}
                  defaultValidityDays={settings.default_validity_days}
                  licenses={licenses}
                  logs={logs}
                  usageHistory={usageHistory}
                  users={users}
                  rolePermissions={rolePermissions}
                  canManageDatabase={canManageDatabase}
                  dbConnected={dbStatus === 'connected'}
                  onSaveConnection={handleSaveConnection}
                  onResetDefaults={handleResetConnectionDefaults}
                  onSyncDatabase={handleSyncDatabase}
                  onSaveValidityDays={handleSaveValidityDays}
                  onDemoReset={() => {
                    showToast('Data demo lokal direset.');
                    loadDashboard();
                  }}
                />
              )}

              {/* Chat Pengunjung ke Admin */}
              {activeTab === 'chat' && (session.role === 'Super Admin' || Boolean(tabPerms.chat)) && (
                <AdminChatInboxView
                  session={session}
                  canReplyChat={session.role === 'Super Admin' || actionPerms.can_reply_chat !== false}
                  canDeleteChat={session.role === 'Super Admin' || actionPerms.can_delete_chat !== false}
                  onToast={(_type, text) => showToast(text)}
                />
              )}

              {/* Tab 6: Buku Panduan Setiap Role & Tentang AHA MATH LAB */}
              {activeTab === 'guide' && tabPerms.guide && (
                <RoleGuideAndAboutView
                  rolePermissions={rolePermissions}
                  spreadsheetUrl={spreadsheetUrl}
                  gasUrl={gasUrl}
                />
              )}
            </React.Suspense>
          </main>
          </div>
        </div>

        {/* Bottom Tab Navigation Mobile */}
        <nav
          aria-label="Navigasi utama mobile"
          className="fixed bottom-0 left-0 right-0 z-40 flex h-14 items-center justify-around border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe lg:hidden dark:border-emerald-800 dark:bg-[#062117]/95"
        >
          {mobileBottomItems.map((nav) => (
            <button
              key={nav.id}
              type="button"
              onClick={() => handleSelectView(nav.id)}
              className={`relative flex h-full flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                activeTab === nav.id
                  ? 'font-semibold text-emerald-900 dark:text-emerald-300'
                  : 'text-slate-500 dark:text-emerald-200/70'
              }`}
            >
              {nav.icon}
              <span>{nav.label}</span>
              {nav.badge !== undefined && (
                <span className="absolute right-[24%] top-1 font-mono text-[10px] font-bold tabular-nums text-amber-600 dark:text-amber-300">
                  {nav.badge}
                </span>
              )}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex h-full flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-slate-500 dark:text-emerald-200/70"
          >
            <Menu className="h-4 w-4" />
            <span>Menu</span>
          </button>
        </nav>

        {/* Toast Umpan Balik */}
        {toastMessage && (
          <div
            role="status"
            className="fixed bottom-16 right-4 z-50 rounded-lg border border-emerald-700 bg-[#064E3B] px-4 py-2.5 text-xs font-semibold text-white shadow-lg md:bottom-5"
          >
            {toastMessage}
          </div>
        )}

        <AddLicenseModal
          isOpen={showAddModal}
          gasUrl={gasUrl}
          defaultValidityDays={settings.default_validity_days}
          onClose={() => setShowAddModal(false)}
          onOpenBulk={() => setShowBulkModal(true)}
          onSubmit={handleAddLicense}
        />

        <BulkAddLicenseModal
          isOpen={showBulkModal}
          defaultValidityDays={settings.default_validity_days}
          existingLicenses={licenses}
          onClose={() => setShowBulkModal(false)}
          onBulkSubmit={handleBulkAddLicenses}
        />

        <EditLicenseModal
          item={editingLicense}
          onClose={() => setEditingLicense(null)}
          onSave={handleSaveEditLicense}
        />

        <LicenseExcelDownloadModal
          item={excelModalLicense}
          gasUrl={gasUrl}
          onClose={() => setExcelModalLicense(null)}
        />

        <DeviceHistoryModal
          item={
            historyLicense
              ? licenses.find((l) => l.license_key === historyLicense.license_key) ||
                historyLicense
              : null
          }
          logs={logs}
          busyKey={busyKey}
          canResetSlot={actionPerms.can_reset_slot}
          siteWhatsappFallback={siteConfig.contactInfo?.whatsapp}
          onClose={() => setHistoryLicense(null)}
          onResetSlot={handleResetSlot}
          onSendReminderEmail={handleSendReminderEmail}
        />

        <LicenseLogModal
          item={
            logModalLicense
              ? licenses.find((l) => l.license_key === logModalLicense.license_key) ||
                logModalLicense
              : null
          }
          logs={logs}
          usageHistory={usageHistory}
          canClearLogs={session.role === 'Super Admin' || actionPerms.can_clear_logs !== false}
          onClose={() => setLogModalLicense(null)}
          onDeleteUsageEntry={handleDeleteUsageHistoryEntry}
          onDeleteUsageByKey={handleDeleteUsageHistoryByKey}
          onDeleteActivityLog={handleDeleteLog}
        />

        {showResetOwnPwModal && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#031A12]/75 p-0 backdrop-blur-sm transition-opacity duration-200 sm:items-center sm:p-4">
            <div className="w-full max-w-md rounded-t-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:rounded-2xl dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-50">
              <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-emerald-800">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Reset Password Akun
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-emerald-200/80">
                    Akun aktif: <span className="font-mono font-semibold">{session.username}</span> ({session.role})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowResetOwnPwModal(false)}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
                >
                  Tutup
                </button>
              </div>

              <form onSubmit={handleSubmitResetOwnPassword} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="own-old-pw"
                    className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
                  >
                    Password Lama
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="own-old-pw"
                      type={showOldPw ? 'text' : 'password'}
                      required
                      value={oldPwInput}
                      onChange={(e) => setOldPwInput(e.target.value)}
                      placeholder="Masukkan password saat ini"
                      className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-3.5 pr-11 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowOldPw((prev) => !prev)}
                      aria-label="Lihat password lama"
                      className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:text-slate-800 dark:text-emerald-200"
                    >
                      {showOldPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="own-new-pw"
                    className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
                  >
                    Password Baru (Minimal 4 Karakter)
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="own-new-pw"
                      type={showNewPw ? 'text' : 'password'}
                      required
                      value={newPwInput}
                      onChange={(e) => setNewPwInput(e.target.value)}
                      placeholder="Masukkan password baru"
                      className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-3.5 pr-11 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw((prev) => !prev)}
                      aria-label="Lihat password baru"
                      className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:text-slate-800 dark:text-emerald-200"
                    >
                      {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="own-confirm-pw"
                    className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
                  >
                    Konfirmasi Password Baru
                  </label>
                  <input
                    id="own-confirm-pw"
                    type={showNewPw ? 'text' : 'password'}
                    required
                    value={confirmPwInput}
                    onChange={(e) => setConfirmPwInput(e.target.value)}
                    placeholder="Ketik ulang password baru"
                    className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                  />
                </div>

                {resetPwError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200">
                    {resetPwError}
                  </div>
                )}

                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowResetOwnPwModal(false)}
                    className="min-h-[44px] flex-1 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:text-emerald-100 dark:hover:bg-emerald-900/60"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={resetPwBusy}
                    className="min-h-[44px] flex-1 rounded-lg bg-[#064E3B] text-sm font-semibold text-white hover:bg-[#065F46] disabled:opacity-60"
                  >
                    {resetPwBusy ? 'Menyimpan...' : 'Simpan Password'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {emailFailurePopup && (() => {
          const popupOrder = emailFailurePopup.order;
          const waPhone = toWhatsappWaMeNumber(popupOrder.no_whatsapp);
          const fallbackLines = [
            `Halo ${popupOrder.nama_pembeli},`,
            `Pesanan Anda (${popupOrder.order_id}) untuk ${popupOrder.nama_modul || popupOrder.paket_nama} telah dikonfirmasi.`,
            ...(emailFailurePopup.licenseKey ? [`Kode Lisensi: ${emailFailurePopup.licenseKey}`] : []),
            ...(emailFailurePopup.fileUrls.length > 0
              ? ['Link Download File:', ...emailFailurePopup.fileUrls]
              : []),
            `Portal Unduh Ulang: ${typeof window !== 'undefined' ? `${window.location.origin}/unduh` : 'https://aha-mathlab.com/unduh'}`,
          ].join('\n');
          return (
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="email-failure-popup-title"
              className="fixed inset-0 z-[110] flex items-center justify-center bg-[#031A12]/80 p-4 backdrop-blur-sm"
            >
              <div className="w-full max-w-lg rounded-2xl border border-rose-300 bg-white p-6 shadow-2xl dark:border-rose-800 dark:bg-[#062117]">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                    <div>
                      <h2
                        id="email-failure-popup-title"
                        className="text-base font-bold text-slate-900 dark:text-white"
                      >
                        {emailFailurePopup.title}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-emerald-100/75">
                        Pesanan <span className="font-mono font-semibold">{popupOrder.order_id}</span> ·{' '}
                        {popupOrder.nama_pembeli} ({popupOrder.email_pembeli})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Tutup peringatan"
                    onClick={() => setEmailFailurePopup(null)}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {emailFailurePopup.orderConfirmed ? (
                  <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100">
                    <strong>Penting:</strong> Pembayaran sudah berstatus <strong>Dikonfirmasi</strong>
                    {emailFailurePopup.licenseKey ? (
                      <>
                        {' '}dan kode lisensi{' '}
                        <code className="font-mono font-bold">{emailFailurePopup.licenseKey}</code>{' '}
                        sudah aktif di database. Anda tidak perlu menerbitkan lisensi ulang.
                      </>
                    ) : (
                      '.'
                    )}
                  </div>
                ) : (
                  <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-100">
                    Proses pengiriman konfirmasi pembayaran belum berhasil diselesaikan. Periksa detail kesalahan di bawah lalu coba lagi.
                  </div>
                )}

                <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-100">
                  <p className="font-bold text-rose-700 dark:text-rose-300">Detail Kegagalan:</p>
                  <p className="mt-1 break-words leading-relaxed">{emailFailurePopup.errorDetail}</p>
                </div>

                {emailFailurePopup.fileUrls.length > 0 && (
                  <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs dark:border-emerald-800 dark:bg-[#031A12]">
                    <p className="font-bold text-emerald-900 dark:text-emerald-300">
                      Link Download File Tersedia:
                    </p>
                    <ul className="mt-1.5 space-y-1">
                      {emailFailurePopup.fileUrls.map((url, idx) => (
                        <li key={`${url}-${idx}`} className="truncate">
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-emerald-800 underline hover:text-emerald-950 dark:text-emerald-300"
                          >
                            <ExternalLink className="h-3 w-3 shrink-0" />
                            <span className="truncate">{url}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(fallbackLines);
                        setEmailFailureCopied(true);
                        setTimeout(() => setEmailFailureCopied(false), 1800);
                      } catch {
                        // ignore clipboard error
                      }
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{emailFailureCopied ? 'Pesan Tersalin' : 'Salin Pesan Manual'}</span>
                  </button>
                  {waPhone && (
                    <a
                      href={`https://wa.me/${waPhone}?text=${encodeURIComponent(fallbackLines)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-600 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-200"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Kirim via WA</span>
                    </a>
                  )}
                  {emailFailurePopup.orderConfirmed && (
                    <button
                      type="button"
                      disabled={emailFailureResending}
                      onClick={async () => {
                        setEmailFailureResending(true);
                        try {
                          const resendRes = await resendOrderEmail(
                            session.mode,
                            gasUrl,
                            popupOrder,
                            true
                          );
                          await refreshOrders();
                          if (resendRes.success && resendRes.emailSent !== false) {
                            showToast(resendRes.message);
                            setEmailFailurePopup(null);
                          } else {
                            setEmailFailurePopup((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    errorDetail: resendRes.emailError || resendRes.message,
                                  }
                                : null
                            );
                          }
                        } catch (err) {
                          setEmailFailurePopup((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  errorDetail:
                                    err instanceof Error
                                      ? err.message
                                      : 'Gagal mengirim ulang email.',
                                }
                              : null
                          );
                        } finally {
                          setEmailFailureResending(false);
                        }
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-60"
                    >
                      {emailFailureResending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Mail className="h-3.5 w-3.5" />
                      )}
                      <span>{emailFailureResending ? 'Mengirim...' : 'Kirim Ulang Email'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setEmailFailurePopup(null)}
                    className="inline-flex min-h-[38px] items-center rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {isPushingData && (
          <div
            role="dialog"
            aria-modal="true"
            aria-busy="true"
            aria-labelledby="pushing-db-title"
            className="fixed inset-0 z-[100] flex cursor-wait select-none items-center justify-center bg-[#031A12]/80 p-4 backdrop-blur-md"
          >
            <div className="w-full max-w-md rounded-2xl border border-emerald-800/30 bg-white p-6 text-center shadow-2xl dark:border-emerald-700 dark:bg-[#062117]">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-300">
                <Loader2 className="h-7 w-7 animate-spin" />
              </div>
              <h2
                id="pushing-db-title"
                className="mt-4 text-base font-bold text-slate-900 dark:text-white"
              >
                Sedang Mengirim Data ke Database...
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-emerald-100/80">
                Seluruh tombol, formulir, dan navigasi dikunci sementara hingga proses pengiriman data ke Google Sheets selesai agar integritas database tetap terjaga.
              </p>
              <div className="mt-4 flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-[11px] font-semibold text-emerald-900 dark:border-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-200">
                <UploadCloud className="h-4 w-4 shrink-0 animate-pulse" />
                <span>Mohon tunggu dan jangan tutup halaman ini</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
};
