import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Layers,
  LayoutDashboard,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Package,
  Palette,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Send,
  ShieldAlert,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  fetchPortalRedownloadLogs,
  formatReminderMessage,
  getSavedGasUrl,
  getSavedSession,
  installExpiryReminderTriggerRemote,
  isExplicitDemoMode,
  triggerAutoExpiryReminders,
  type RedownloadLogEntry,
} from '../services/licenseApi';
import { getLiveAllModules } from '../data/productCatalog';
import { formatDateTimeIndo } from '../services/dateFormat';
import { CatalogHierarchyEditor } from './CatalogHierarchyEditor';
import {
  DEFAULT_BUNDLE_TIERS,
  DEFAULT_EXTRA_SLOT_PRICE,
  DEFAULT_PROMO_CODES,
  calculateOrderPricingBreakdown,
  type PaymentMethodType,
} from '../types/license';
import {
  ACCENT_PALETTES,
  DEFAULT_CHAT_SETTINGS,
  DEFAULT_CONTACT_INFO,
  DEFAULT_EXCEL_ADMIN_PASSWORD,
  DEFAULT_EXPIRY_REMINDER,
  DEFAULT_INFO_PAGES,
  DEFAULT_REDOWNLOAD_PORTAL,
  DEFAULT_SHOWCASE_IMAGE_URL,
  SHOWCASE_HERO_PRESETS,
  buildSubTopicPrefixKey,
  buildSyncedModulePrefixes,
  cleanAhaDigitSegment,
  composeAhaLicensePrefix,
  compressImageFileToDataUrl,
  getDefaultGroupPrefixMap,
  getDefaultModuleSegmentMap,
  getDefaultSiteConfig,
  getDefaultSubTopicPrefixMap,
  loadSiteConfig,
  resetSiteConfig,
  saveSiteConfig,
  syncSiteConfigToSpreadsheet,
  type AccentThemeId,
  type ChatSettingsConfig,
  type ContactInfoConfig,
  type ExpiryReminderConfig,
  type InfoPagesConfig,
  type RedownloadPortalConfig,
  type SiteConfig,
  type WhatsappProviderMode,
} from '../services/siteConfig';

export type SettingsTabId =
  | 'umum'
  | 'media'
  | 'katalog'
  | 'modul'
  | 'promo'
  | 'pesan'
  | 'info'
  | 'chat'
  | 'portal'
  | 'prefix'
  | 'pengingat'
  | 'dashboard';

interface SiteAppearanceSettingsViewProps {
  onToast: (type: 'success' | 'error', text: string) => void;
  initialTab?: SettingsTabId;
  showTabBar?: boolean;
  visibleTabs?: SettingsTabId[];
  canManagePrefixes?: boolean;
  canManageCatalog?: boolean;
  canManagePayments?: boolean;
  canManageInfoPages?: boolean;
  canManageBrandingMedia?: boolean;
  canManageThemeDashboard?: boolean;
  canManagePromoBundle?: boolean;
  canManageReminders?: boolean;
  canManageChatSettings?: boolean;
  pageTitle?: string;
  pageSubtitle?: string;
}

const TAB_ITEMS: { id: SettingsTabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'umum', label: 'Umum & Brand', icon: Store },
  { id: 'media', label: 'Logo & Gambar', icon: ImageIcon },
  { id: 'katalog', label: 'Tampilan & Tema', icon: Package },
  { id: 'modul', label: 'Modul & Sub-Sub', icon: Layers },
  { id: 'promo', label: 'Harga, Promo & Bundling', icon: Tag },
  { id: 'pesan', label: 'Metode Pembayaran & Pesan', icon: CreditCard },
  { id: 'info', label: 'Halaman Info', icon: FileText },
  { id: 'chat', label: 'Pengaturan Chat', icon: MessageCircle },
  { id: 'portal', label: 'Portal Unduh Ulang', icon: Download },
  { id: 'prefix', label: 'Prefix Lisensi (Admin)', icon: KeyRound },
  { id: 'pengingat', label: 'Pengingat Otomatis', icon: Bell },
  { id: 'dashboard', label: 'Dashboard Admin', icon: LayoutDashboard },
];

const INFO_KEYS: { key: keyof InfoPagesConfig; label: string; desc: string }[] = [
  { key: 'tentang', label: 'Tentang', desc: 'Tampil saat konsumen mengklik tautan Tentang di footer.' },
  { key: 'profil', label: 'Profil', desc: 'Tampil saat konsumen mengklik tautan Profil di footer.' },
  { key: 'kontak', label: 'Kontak', desc: 'Informasi kontak resmi & layanan dukungan di footer.' },
  { key: 'privasi', label: 'Privasi', desc: 'Kebijakan privasi data pembeli & perangkat.' },
  { key: 'ketentuan', label: 'Ketentuan', desc: 'Syarat & ketentuan pembelian serta aktivasi lisensi.' },
];

const PAYMENT_TYPE_OPTIONS: PaymentMethodType[] = ['Bank', 'E-Wallet', 'QRIS', 'Lainnya'];

export const SiteAppearanceSettingsView: React.FC<SiteAppearanceSettingsViewProps> = ({
  onToast,
  initialTab = 'umum',
  showTabBar = false,
  visibleTabs,
  canManagePrefixes = true,
  canManageCatalog = true,
  canManagePayments = true,
  canManageInfoPages = true,
  canManageBrandingMedia = true,
  canManageThemeDashboard = true,
  canManagePromoBundle = true,
  canManageReminders = true,
  canManageChatSettings = true,
  pageTitle,
  pageSubtitle,
}) => {
  const [draft, setDraft] = useState<SiteConfig>(() => loadSiteConfig());
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const [yearInput, setYearInput] = useState(() => loadSiteConfig().yearOptions.join(', '));
  const [newMethodName, setNewMethodName] = useState('');
  const [newMethodType, setNewMethodType] = useState<PaymentMethodType>('Bank');
  const [promoTestCode, setPromoTestCode] = useState('AHASEKOLAH15');
  const [promoTestModules, setPromoTestModules] = useState(2);
  const [promoTestYears, setPromoTestYears] = useState(1);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [showExcelAdminPwd, setShowExcelAdminPwd] = useState(false);
  const [showWaToken, setShowWaToken] = useState(false);
  const [runningReminderBatch, setRunningReminderBatch] = useState(false);
  const [installingTrigger, setInstallingTrigger] = useState(false);
  const [reminderActionFeedback, setReminderActionFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [collapsedPrefixGroups, setCollapsedPrefixGroups] = useState<Record<string, boolean>>({});
  const [redownloadLogs, setRedownloadLogs] = useState<RedownloadLogEntry[]>([]);
  const [redownloadLogsSource, setRedownloadLogsSource] = useState<'gas' | 'local'>('local');
  const [loadingRedownloadLogs, setLoadingRedownloadLogs] = useState(false);
  const [dirty, setDirty] = useState(false);

  const loadRedownloadLogs = async () => {
    setLoadingRedownloadLogs(true);
    try {
      const mode = isExplicitDemoMode() ? 'demo' : 'gas';
      const res = await fetchPortalRedownloadLogs(mode, getSavedGasUrl(), 30);
      setRedownloadLogs(res.logs);
      setRedownloadLogsSource(res.source);
    } finally {
      setLoadingRedownloadLogs(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'portal') {
      void loadRedownloadLogs();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const isTabAllowed = (tabId: SettingsTabId): boolean => {
    if (tabId === 'umum') return canManageBrandingMedia || canManageThemeDashboard;
    if (tabId === 'media') return canManageBrandingMedia;
    if (tabId === 'katalog' || tabId === 'modul') return canManageCatalog;
    if (tabId === 'promo') return canManagePromoBundle;
    if (tabId === 'pesan') return canManagePayments;
    if (tabId === 'info') return canManageInfoPages;
    if (tabId === 'chat') return canManageChatSettings;
    if (tabId === 'portal') return canManageThemeDashboard || canManageBrandingMedia || canManageCatalog;
    if (tabId === 'prefix') return canManagePrefixes;
    if (tabId === 'pengingat') return canManageReminders;
    if (tabId === 'dashboard') return canManageThemeDashboard;
    return true;
  };

  useEffect(() => {
    const allowedVisible = (visibleTabs || TAB_ITEMS.map((t) => t.id)).filter(isTabAllowed);
    if (allowedVisible.includes(initialTab)) {
      setActiveTab(initialTab);
    } else if (allowedVisible.length > 0) {
      setActiveTab(allowedVisible[0]);
    } else {
      setActiveTab(initialTab);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab, visibleTabs?.join(',')]);

  const updateChatField = <K extends keyof ChatSettingsConfig>(
    key: K,
    value: ChatSettingsConfig[K]
  ) => {
    setDraft((prev) => ({
      ...prev,
      chatSettings: {
        ...DEFAULT_CHAT_SETTINGS,
        ...(prev.chatSettings || {}),
        [key]: value,
      },
    }));
    setDirty(true);
  };

  const updatePortalField = <K extends keyof RedownloadPortalConfig>(
    key: K,
    value: RedownloadPortalConfig[K]
  ) => {
    setDraft((prev) => ({
      ...prev,
      redownloadPortal: {
        ...DEFAULT_REDOWNLOAD_PORTAL,
        ...(prev.redownloadPortal || {}),
        [key]: value,
      },
    }));
    setDirty(true);
  };

  const logoInputRef = useRef<HTMLInputElement>(null);
  const showcaseInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const updateField = <K extends keyof SiteConfig>(key: K, value: SiteConfig[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const updateReminderField = <K extends keyof ExpiryReminderConfig>(
    key: K,
    value: ExpiryReminderConfig[K]
  ) => {
    setDraft((prev) => ({
      ...prev,
      expiryReminder: {
        ...DEFAULT_EXPIRY_REMINDER,
        ...(prev.expiryReminder || {}),
        [key]: value,
      },
    }));
    setDirty(true);
  };

  const appendTemplateVar = (
    field: 'emailTemplate' | 'waTemplate' | 'emailSubject',
    token: string
  ) => {
    const current = String(draft.expiryReminder?.[field] || '');
    const spacer = current && !current.endsWith(' ') && !current.endsWith('\n') ? ' ' : '';
    updateReminderField(field, `${current}${spacer}${token}`);
  };

  const handleRunReminderNow = async (forceResend = false) => {
    setRunningReminderBatch(true);
    setReminderActionFeedback(null);
    try {
      const rem = { ...DEFAULT_EXPIRY_REMINDER, ...(draft.expiryReminder || {}) };
      const nextConfig: SiteConfig = { ...draft, expiryReminder: rem };
      saveSiteConfig(nextConfig);
      await syncSiteConfigToSpreadsheet(nextConfig);

      const session = getSavedSession();
      const gasUrl = getSavedGasUrl();
      const mode: 'gas' | 'demo' =
        session?.mode || (!isExplicitDemoMode() && gasUrl.trim() ? 'gas' : 'demo');
      const res = await triggerAutoExpiryReminders(mode, gasUrl, {
        daysAhead: rem.daysBefore,
        channel: 'both',
        actorUsername: session?.username || '',
        forceResend,
      });
      const nowLabel = formatDateTimeIndo(new Date());
      updateReminderField('lastAutoRunAt', nowLabel);
      updateReminderField('lastAutoSummary', res.message);
      setReminderActionFeedback({ ok: res.success, text: res.message });
      onToast(res.success ? 'success' : 'error', res.message);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menjalankan pengingat otomatis.';
      setReminderActionFeedback({ ok: false, text: msg });
      onToast('error', msg);
    } finally {
      setRunningReminderBatch(false);
    }
  };

  const handleSyncDailyTrigger = async () => {
    setInstallingTrigger(true);
    setReminderActionFeedback(null);
    try {
      const rem = { ...DEFAULT_EXPIRY_REMINDER, ...(draft.expiryReminder || {}) };
      const nextConfig: SiteConfig = { ...draft, expiryReminder: rem };
      saveSiteConfig(nextConfig);
      await syncSiteConfigToSpreadsheet(nextConfig);

      const session = getSavedSession();
      const gasUrl = getSavedGasUrl();
      const mode: 'gas' | 'demo' =
        session?.mode || (!isExplicitDemoMode() && gasUrl.trim() ? 'gas' : 'demo');
      const res = await installExpiryReminderTriggerRemote(
        mode,
        gasUrl,
        session?.username || '',
        rem.dailyHour,
        rem.enabled
      );
      setReminderActionFeedback({ ok: res.success, text: res.message });
      onToast(res.success ? 'success' : 'error', res.message);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyinkronkan jadwal harian.';
      setReminderActionFeedback({ ok: false, text: msg });
      onToast('error', msg);
    } finally {
      setInstallingTrigger(false);
    }
  };

  const handleUploadImage = async (
    field: 'logoDataUrl' | 'showcaseImageUrl' | 'backgroundImageUrl' | 'catalogBannerUrl',
    file: File | undefined,
    opts: { maxDimension: number; quality: number; preserveAlpha?: boolean }
  ) => {
    if (!file) return;
    setUploadingField(field);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, opts);
      updateField(field, dataUrl);
      onToast('success', 'Gambar berhasil dimuat. Klik "Simpan Pengaturan" untuk menerapkan.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Gagal memproses gambar.');
    } finally {
      setUploadingField(null);
    }
  };

  const parseYearOptions = (raw: string): number[] => {
    const nums = Array.from(
      new Set(
        raw
          .split(/[,\s;]+/)
          .map((token) => Math.floor(Number(token)))
          .filter((n) => Number.isFinite(n) && n >= 1 && n <= 20)
      )
    ).sort((a, b) => a - b);
    return nums.length > 0 ? nums : [1, 2, 3, 4, 5];
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedYears = parseYearOptions(yearInput);
    const cleanedGroupSegs: Record<string, string> = {};
    draft.catalogGroups.forEach((g, gi) => {
      cleanedGroupSegs[g.id] = cleanAhaDigitSegment(draft.groupPrefixes?.[g.id] ?? g.code, String(gi + 1));
    });
    const cleanedModSegs: Record<string, string> = { ...(draft.moduleSegmentPrefixes || {}) };
    draft.catalogGroups.forEach((g) => {
      g.categories.forEach((c) => {
        c.modules.forEach((m, mi) => {
          const match = String(m.code || '').match(/^AHA\d\d([A-Z0-9])$/i);
          const defMod = match ? match[1].toUpperCase() : String(mi + 1);
          cleanedModSegs[m.code] = cleanAhaDigitSegment(cleanedModSegs[m.code] ?? defMod, defMod);
        });
      });
    });
    const cleanedSubSegs: Record<string, string> = { ...(draft.subTopicPrefixes || {}) };
    draft.catalogGroups.forEach((g) => {
      g.categories.forEach((c) => {
        c.modules.forEach((m) => {
          (m.contents || []).forEach((_, si) => {
            const sk = buildSubTopicPrefixKey(m.code, si);
            cleanedSubSegs[sk] = cleanAhaDigitSegment(cleanedSubSegs[sk] ?? String(si + 1), String(si + 1));
          });
        });
      });
    });
    const syncedPrefixes = buildSyncedModulePrefixes(
      draft.catalogGroups,
      cleanedGroupSegs,
      cleanedModSegs,
      cleanedSubSegs
    );

    const enabledPaymentsCount = draft.paymentMethods.filter((m) => m.enabled !== false).length;
    if (enabledPaymentsCount === 0) {
      onToast('error', 'Minimal 1 metode pembayaran harus dicentang tampil di toko.');
      return;
    }

    const nextConfig: SiteConfig = {
      ...draft,
      yearOptions: cleanedYears,
      groupPrefixes: cleanedGroupSegs,
      moduleSegmentPrefixes: cleanedModSegs,
      subTopicPrefixes: cleanedSubSegs,
      modulePrefixes: syncedPrefixes,
      excelAdminPassword: draft.excelAdminPassword.trim() || DEFAULT_EXCEL_ADMIN_PASSWORD,
      footerCopyrightText:
        draft.footerCopyrightText.trim() || '© 2026 AHA MATH LAB · Where Math Comes Alive ·',
      showcaseImageUrl: draft.showcaseImageUrl.trim() || DEFAULT_SHOWCASE_IMAGE_URL,
    };

    const res = saveSiteConfig(nextConfig);
    if (!res.ok) {
      onToast('error', res.error || 'Gagal menyimpan pengaturan tampilan.');
      return;
    }
    setDraft(nextConfig);
    setYearInput(cleanedYears.join(', '));
    setDirty(false);
    const cloud = await syncSiteConfigToSpreadsheet(nextConfig);
    if (cloud.synced) {
      onToast('success', 'Seluruh pengaturan & prefix AHA berhasil disimpan ke Google Spreadsheet.');
    } else {
      onToast('error', `Tersimpan di browser, tetapi gagal masuk Google Sheets: ${cloud.message}`);
    }
  };

  const handleResetAll = async () => {
    const fresh = resetSiteConfig();
    setDraft(fresh);
    setYearInput(fresh.yearOptions.join(', '));
    setDirty(false);
    const cloud = await syncSiteConfigToSpreadsheet(fresh);
    if (cloud.synced) {
      onToast('success', 'Pengaturan tampilan dikembalikan ke bawaan dan disinkronkan ke Google Spreadsheet.');
    } else {
      onToast('error', `Reset tersimpan lokal, tetapi gagal sinkron Google Sheets: ${cloud.message}`);
    }
  };

  const updateInfoPage = (
    key: keyof InfoPagesConfig,
    field: 'title' | 'subtitle' | 'body',
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      infoPages: {
        ...prev.infoPages,
        [key]: {
          ...prev.infoPages[key],
          [field]: value,
        },
      },
    }));
    setDirty(true);
  };

  const inputClass =
    'mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:placeholder:text-emerald-200/40';
  const labelClass = 'block text-xs font-semibold text-slate-700 dark:text-emerald-100';
  const cardClass =
    'rounded-xl border border-slate-200 bg-white/95 p-5 backdrop-blur-md transition-colors dark:border-emerald-800/80 dark:bg-[#062117]/95';

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Header Aksi Utama */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-white/95 p-5 backdrop-blur-md dark:border-emerald-800/80 dark:bg-[#062117]/95">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <Palette className="h-4 w-4" />
            <span>Pengaturan Aplikasi</span>
          </div>
          <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
            {pageTitle ||
              (activeTab === 'promo'
                ? 'Harga, Promo & Bundling'
                : activeTab === 'pesan'
                  ? 'Metode Pembayaran & Pesan'
                  : activeTab === 'pengingat'
                    ? 'Pengingat WA & Email'
                    : activeTab === 'portal'
                      ? 'Portal Unduh Ulang'
                      : activeTab === 'modul' || activeTab === 'prefix'
                        ? 'Modul & Prefix'
                        : 'Tampilan & Toko')}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-emerald-200/70">
            {pageSubtitle ||
              'Atur seluruh elemen halaman konsumen, pengaturan toko, dan konfigurasi admin sesuai menu aktif.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/60"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Bawaan</span>
          </button>

          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46]"
          >
            <Save className="h-4 w-4" />
            <span>{dirty ? 'Simpan Pengaturan *' : 'Simpan Pengaturan'}</span>
          </button>
        </div>
      </div>

      {/* Sub-Navigasi Tab (Opsional — Secara Default Tampil di Side Menu > Pengaturan) */}
      {showTabBar && (
        <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white/95 p-2 backdrop-blur-md dark:border-emerald-800/80 dark:bg-[#062117]/95">
          {TAB_ITEMS.filter((tab) => !visibleTabs || visibleTabs.includes(tab.id)).map((tab) => {
            if (!isTabAllowed(tab.id)) return null;
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#064E3B] text-white shadow-xs'
                    : 'bg-slate-50 text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 dark:bg-[#092C1F] dark:text-emerald-100/80 dark:hover:bg-emerald-900/60'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 1: UMUM & BRAND */}
      {activeTab === 'umum' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Identitas Brand, Email &amp; Footer
              </h3>
              {!canManageBrandingMedia && (
                <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  Mode baca saja
                </span>
              )}
            </div>
            <fieldset disabled={!canManageBrandingMedia} className="mt-4 space-y-4 disabled:opacity-75">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Nama Brand</label>
                  <input
                    type="text"
                    value={draft.brandName}
                    onChange={(e) => updateField('brandName', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Slogan</label>
                  <input
                    type="text"
                    value={draft.slogan}
                    onChange={(e) => {
                      updateField('slogan', e.target.value);
                      updateField('brandSubtitle', e.target.value);
                    }}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Email Resmi Admin</label>
                <input
                  type="email"
                  value={draft.adminEmail}
                  onChange={(e) => updateField('adminEmail', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Teks Copyright Footer (Tanpa Email)</label>
                <input
                  type="text"
                  value={draft.footerCopyrightText}
                  onChange={(e) => updateField('footerCopyrightText', e.target.value)}
                  placeholder="© 2026 AHA MATH LAB · Where Math Comes Alive ·"
                  className={inputClass}
                />
                <p className="mt-1 text-[11px] text-slate-500 dark:text-emerald-200/60">
                  Ditampilkan persis di bagian paling bawah beranda konsumen.
                </p>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800/80 dark:bg-[#031A12]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                    <Lock className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                    <span>Password Admin di Excel VBA (Default: {DEFAULT_EXCEL_ADMIN_PASSWORD})</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      updateField('excelAdminPassword', DEFAULT_EXCEL_ADMIN_PASSWORD);
                      onToast(
                        'success',
                        `Password Admin Excel dikembalikan ke default (${DEFAULT_EXCEL_ADMIN_PASSWORD}). Klik Simpan untuk menerapkan.`
                      );
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-[#062117] dark:text-emerald-200"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset Default</span>
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type={showExcelAdminPwd ? 'text' : 'password'}
                      value={draft.excelAdminPassword}
                      onChange={(e) => updateField('excelAdminPassword', e.target.value)}
                      placeholder={DEFAULT_EXCEL_ADMIN_PASSWORD}
                      className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-3 pr-10 font-mono text-xs font-bold text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowExcelAdminPwd((v) => !v)}
                      aria-label={showExcelAdminPwd ? 'Sembunyikan password admin Excel' : 'Lihat password admin Excel'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-800 dark:text-emerald-300 dark:hover:text-white"
                    >
                      {showExcelAdminPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const cleanPwd = draft.excelAdminPassword.trim() || DEFAULT_EXCEL_ADMIN_PASSWORD;
                      const latest = loadSiteConfig();
                      const nextCfg: SiteConfig = { ...latest, excelAdminPassword: cleanPwd };
                      const res = saveSiteConfig(nextCfg);
                      if (res.ok) {
                        setDraft((prev) => ({ ...prev, excelAdminPassword: cleanPwd }));
                        const cloud = await syncSiteConfigToSpreadsheet(nextCfg);
                        onToast(
                          'success',
                          cloud.synced
                            ? 'Password Admin Excel VBA berhasil disimpan ke Google Spreadsheet!'
                            : 'Password Admin Excel VBA tersimpan di browser!'
                        );
                      } else {
                        onToast('error', res.error || 'Gagal menyimpan Password Admin Excel.');
                      }
                    }}
                    className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg bg-[#064E3B] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#065F46]"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Simpan Password</span>
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-600 dark:text-emerald-200/75">
                  Dipakai untuk membuka proteksi worksheet &amp; masuk ke <strong>Mode Admin</strong> di semua file Excel VBA (<code>.xlsm</code> dan <strong>Generator Excel VBA</strong>). Tersimpan langsung saat klik <strong>Simpan Password</strong>.
                </p>
              </div>
            </fieldset>

            <div className="mt-6 border-t border-slate-200 pt-5 dark:border-emerald-800/80">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">Tema Warna Utama</h4>
                {!canManageThemeDashboard && (
                  <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    Izin ubah tema dimatikan
                  </span>
                )}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {(Object.keys(ACCENT_PALETTES) as AccentThemeId[]).map((id) => {
                  const p = ACCENT_PALETTES[id];
                  const selected = draft.accentTheme === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={!canManageThemeDashboard}
                      onClick={() => updateField('accentTheme', id)}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition-colors disabled:opacity-50 ${
                        selected
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-900/50 dark:text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-100'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-white/50 shadow-xs"
                        style={{ backgroundColor: p.primary }}
                      />
                      <span className="leading-snug">{p.label}</span>
                      {selected && <Check className="ml-auto h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-300" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Teks Hero Utama &amp; Statistik Beranda
              </h3>
              {!canManageBrandingMedia && (
                <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  Mode baca saja
                </span>
              )}
            </div>
            <fieldset disabled={!canManageBrandingMedia} className="mt-4 space-y-4 disabled:opacity-75">
              <div>
                <label className={labelClass}>Label Atas (Eyebrow)</label>
                <input
                  type="text"
                  value={draft.heroEyebrow}
                  onChange={(e) => updateField('heroEyebrow', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Judul Utama Hero</label>
                <input
                  type="text"
                  value={draft.heroTitle}
                  onChange={(e) => updateField('heroTitle', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Deskripsi Hero</label>
                <textarea
                  rows={4}
                  value={draft.heroDescription}
                  onChange={(e) => updateField('heroDescription', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Tombol Utama (CTA)</label>
                  <input
                    type="text"
                    value={draft.heroCtaLabel}
                    onChange={(e) => updateField('heroCtaLabel', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Tombol Sekunder</label>
                  <input
                    type="text"
                    value={draft.heroSecondaryCtaLabel}
                    onChange={(e) => updateField('heroSecondaryCtaLabel', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-emerald-800/70 dark:bg-[#031A12]">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                  <input
                    type="checkbox"
                    checked={draft.showHeroStats}
                    onChange={(e) => updateField('showHeroStats', e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-700"
                  />
                  <span>Tampilkan Kartu Statistik Ringkas di Hero</span>
                </label>

                <div className="mt-3 space-y-2">
                  {draft.heroStats.map((stat, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2">
                      <input
                        type="text"
                        value={stat.value}
                        onChange={(e) => {
                          const next = draft.heroStats.map((s, i) =>
                            i === idx ? { ...s, value: e.target.value } : s
                          );
                          updateField('heroStats', next);
                        }}
                        placeholder="Nilai (mis. 4 Lab)"
                        className="col-span-5 min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
                      />
                      <input
                        type="text"
                        value={stat.label}
                        onChange={(e) => {
                          const next = draft.heroStats.map((s, i) =>
                            i === idx ? { ...s, label: e.target.value } : s
                          );
                          updateField('heroStats', next);
                        }}
                        placeholder="Label"
                        className="col-span-6 min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            'heroStats',
                            draft.heroStats.filter((_, i) => i !== idx)
                          )
                        }
                        className="col-span-1 flex items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400"
                        title="Hapus item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  {draft.heroStats.length < 4 && (
                    <button
                      type="button"
                      onClick={() =>
                        updateField('heroStats', [...draft.heroStats, { value: 'Baru', label: 'Keunggulan' }])
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Tambah Statistik</span>
                    </button>
                  )}
                </div>
              </div>
            </fieldset>
          </section>
        </div>
      )}

      {/* TAB 2: LOGO & GAMBAR */}
      {activeTab === 'media' && canManageBrandingMedia && (
        <div className="grid gap-6 md:grid-cols-2">
          {/* Logo */}
          <section className={cardClass}>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Logo Aplikasi</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/70">
              Kosongkan untuk memakai logo resmi AHA MathLab tanpa background putih.
            </p>
            <div className="mt-4 flex h-28 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 dark:border-emerald-800 dark:bg-[#031A12]">
              <img
                src={draft.logoDataUrl || '/assets/aha-mathlab-logo.png'}
                alt="Pratinjau Logo"
                className="max-h-20 w-auto object-contain"
              />
            </div>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                void handleUploadImage('logoDataUrl', e.target.files?.[0], {
                  maxDimension: 512,
                  quality: 0.9,
                  preserveAlpha: true,
                });
                e.target.value = '';
              }}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                disabled={uploadingField === 'logoDataUrl'}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-3.5 text-xs font-semibold text-white hover:bg-[#065F46]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{uploadingField === 'logoDataUrl' ? 'Memproses...' : 'Upload Logo'}</span>
              </button>
              {draft.logoDataUrl && (
                <button
                  type="button"
                  onClick={() => updateField('logoDataUrl', '')}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:text-emerald-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Gunakan Bawaan</span>
                </button>
              )}
            </div>
          </section>

          {/* Gambar Hero Showcase */}
          <section className={cardClass}>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Gambar Utama Dashboard / Hero Toko
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/70">
              Rasio ideal <strong>16:9</strong> agar tampil penuh dan tidak terpotong di halaman toko maupun pratinjau.
            </p>
            <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-[#031A12] dark:border-emerald-800">
              <div className="relative aspect-[16/9] w-full">
                <img
                  src={draft.showcaseImageUrl || DEFAULT_SHOWCASE_IMAGE_URL}
                  alt="Pratinjau Hero"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain object-center"
                />
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {SHOWCASE_HERO_PRESETS.map((preset) => {
                const isActive = (draft.showcaseImageUrl || DEFAULT_SHOWCASE_IMAGE_URL) === preset.url;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateField('showcaseImageUrl', preset.url)}
                    className={`min-h-[32px] rounded-md border px-2.5 text-[11px] font-semibold transition-colors ${
                      isActive
                        ? 'border-emerald-700 bg-[#064E3B] text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-200'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <input
              ref={showcaseInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                void handleUploadImage('showcaseImageUrl', e.target.files?.[0], {
                  maxDimension: 1400,
                  quality: 0.82,
                });
                e.target.value = '';
              }}
            />
            <div className="mt-3 space-y-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => showcaseInputRef.current?.click()}
                  disabled={uploadingField === 'showcaseImageUrl'}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-3.5 text-xs font-semibold text-white hover:bg-[#065F46]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>
                    {uploadingField === 'showcaseImageUrl' ? 'Memproses...' : 'Upload Gambar Hero'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => updateField('showcaseImageUrl', DEFAULT_SHOWCASE_IMAGE_URL)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:text-emerald-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Default 16:9</span>
                </button>
              </div>
              <input
                type="text"
                value={draft.showcaseImageUrl}
                onChange={(e) => updateField('showcaseImageUrl', e.target.value)}
                placeholder="Atau tempel URL gambar..."
                className={inputClass}
              />
            </div>
          </section>

          {/* Background */}
          <section className={cardClass}>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Gambar Latar Halaman Utama (Opsional)
            </h3>
            <div className="mt-4 flex h-32 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50 dark:border-emerald-800 dark:bg-[#031A12]">
              {draft.backgroundImageUrl ? (
                <img
                  src={draft.backgroundImageUrl}
                  alt="Pratinjau Latar"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-xs text-slate-400">Tidak ada gambar latar kustom</span>
              )}
            </div>
            <input
              ref={bgInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                void handleUploadImage('backgroundImageUrl', e.target.files?.[0], {
                  maxDimension: 1400,
                  quality: 0.72,
                });
                e.target.value = '';
              }}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => bgInputRef.current?.click()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Background</span>
              </button>
              {draft.backgroundImageUrl && (
                <button
                  type="button"
                  onClick={() => updateField('backgroundImageUrl', '')}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus</span>
                </button>
              )}
            </div>
          </section>

          {/* Banner Katalog */}
          <section className={cardClass}>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Banner Katalog Modul (Opsional)
            </h3>
            <div className="mt-4 flex h-32 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50 dark:border-emerald-800 dark:bg-[#031A12]">
              {draft.catalogBannerUrl ? (
                <img
                  src={draft.catalogBannerUrl}
                  alt="Pratinjau Banner Katalog"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-xs text-slate-400">Tidak ada banner katalog kustom</span>
              )}
            </div>
            <input
              ref={bannerInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                void handleUploadImage('catalogBannerUrl', e.target.files?.[0], {
                  maxDimension: 1400,
                  quality: 0.78,
                });
                e.target.value = '';
              }}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => bannerInputRef.current?.click()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Banner</span>
              </button>
              {draft.catalogBannerUrl && (
                <button
                  type="button"
                  onClick={() => updateField('catalogBannerUrl', '')}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus</span>
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: TAMPILAN & TEMA KATALOG (Harga telah dipindahkan ke menu Harga, Promo & Bundling) */}
      {activeTab === 'katalog' && (
        <div className="space-y-6">
          <section className={cardClass}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Tampilan Katalog Modul Konsumen
              </h3>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-emerald-100">
                <input
                  type="checkbox"
                  checked={draft.showCatalogSection}
                  onChange={(e) => updateField('showCatalogSection', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-700"
                />
                <span>Tampilkan</span>
              </label>
            </div>
            <div className="mt-4 space-y-4">
              <div>
                <label className={labelClass}>Judul Bagian Katalog</label>
                <input
                  type="text"
                  value={draft.catalogTitle}
                  onChange={(e) => updateField('catalogTitle', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Subjudul Katalog (Tanpa Nominal)</label>
                <textarea
                  rows={2}
                  value={draft.catalogSubtitle}
                  onChange={(e) => updateField('catalogSubtitle', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Label Modul Tersedia</label>
                  <input
                    type="text"
                    value={draft.catalogAvailableBadge}
                    onChange={(e) => updateField('catalogAvailableBadge', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Teks Tombol Pesan</label>
                  <input
                    type="text"
                    value={draft.catalogOrderButtonLabel}
                    onChange={(e) => updateField('catalogOrderButtonLabel', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>Label Watermark Belum Rilis</label>
                <input
                  type="text"
                  value={draft.catalogComingSoonText}
                  onChange={(e) => updateField('catalogComingSoonText', e.target.value)}
                  className={inputClass}
                />
                <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-300">
                  Ditampilkan dengan warna oranye/amber kontras agar mudah terlihat oleh konsumen.
                </p>
              </div>
            </div>
          </section>

          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-100">
            Pengaturan <strong>Harga, Opsi Tahun, Harga Per Modul Induk, Paket Lisensi, Kode Promo, dan Paket Bundel</strong> kini dikelola secara terpusat di menu <strong>Pengaturan → Harga, Promo &amp; Bundling</strong>.
          </div>
        </div>
      )}

      {/* TAB 3B: EDITOR MODUL & SUB-SUB TOPIK */}
      {activeTab === 'modul' && canManageCatalog && (
        <CatalogHierarchyEditor
          groups={draft.catalogGroups}
          onChange={(next) => updateField('catalogGroups', next)}
          groupPrefixes={draft.groupPrefixes}
          moduleSegmentPrefixes={draft.moduleSegmentPrefixes}
          onChangeModuleSegmentPrefixes={(next) => {
            updateField('moduleSegmentPrefixes', next);
            updateField(
              'modulePrefixes',
              buildSyncedModulePrefixes(
                draft.catalogGroups,
                draft.groupPrefixes || {},
                next,
                draft.subTopicPrefixes || {}
              )
            );
          }}
          subTopicPrefixes={draft.subTopicPrefixes}
          modulePrefixes={draft.modulePrefixes}
          onChangeModulePrefixes={(next) => updateField('modulePrefixes', next)}
          onToast={onToast}
        />
      )}

      {/* TAB 4: METODE PEMBAYARAN & CARA PESAN */}
      {activeTab === 'pesan' && canManagePayments && (
        <div className="space-y-6">
          <section className={cardClass}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Judul Bagian Cara Pesan &amp; Kalimat Pengiriman
              </h3>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-emerald-100">
                <input
                  type="checkbox"
                  checked={draft.showOrderingSection}
                  onChange={(e) => updateField('showOrderingSection', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-700"
                />
                <span>Tampilkan</span>
              </label>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <label className={labelClass}>Judul Bagian Cara Pesan</label>
                <input
                  type="text"
                  value={draft.orderingTitle}
                  onChange={(e) => updateField('orderingTitle', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Subjudul Bagian Cara Pesan</label>
                <input
                  type="text"
                  value={draft.orderingSubtitle}
                  onChange={(e) => updateField('orderingSubtitle', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="md:col-span-2">
                <label className={labelClass}>
                  Kalimat Informasi Pengiriman Lisensi &amp; File Modul (Publik)
                </label>
                <textarea
                  rows={2}
                  value={draft.deliveryNoticeText}
                  onChange={(e) => updateField('deliveryNoticeText', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          <section className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Langkah Pemesanan (Step-by-Step)
              </h3>
              <button
                type="button"
                onClick={() =>
                  updateField('orderSteps', [
                    ...draft.orderSteps,
                    { title: `0${draft.orderSteps.length + 1}. Langkah Baru`, description: '' },
                  ])
                }
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Langkah</span>
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {draft.orderSteps.map((step, idx) => (
                <div
                  key={idx}
                  className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-12 dark:border-emerald-800/70 dark:bg-[#031A12]"
                >
                  <div className="sm:col-span-4">
                    <label className={labelClass}>Judul Langkah {idx + 1}</label>
                    <input
                      type="text"
                      value={step.title}
                      onChange={(e) => {
                        const next = draft.orderSteps.map((s, i) =>
                          i === idx ? { ...s, title: e.target.value } : s
                        );
                        updateField('orderSteps', next);
                      }}
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-7">
                    <label className={labelClass}>Deskripsi</label>
                    <textarea
                      rows={2}
                      value={step.description}
                      onChange={(e) => {
                        const next = draft.orderSteps.map((s, i) =>
                          i === idx ? { ...s, description: e.target.value } : s
                        );
                        updateField('orderSteps', next);
                      }}
                      className={inputClass}
                    />
                  </div>
                  <div className="flex items-end justify-end sm:col-span-1">
                    <button
                      type="button"
                      disabled={draft.orderSteps.length <= 1}
                      onClick={() =>
                        updateField(
                          'orderSteps',
                          draft.orderSteps.filter((_, i) => i !== idx)
                        )
                      }
                      className="flex h-[42px] w-[42px] items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-40 dark:border-red-900/60 dark:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className={cardClass}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Metode Pembayaran &amp; Pilihan Tampil di Toko
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-emerald-200/70">
                  Centang <strong>Tampilkan</strong> pada metode pembayaran yang ingin muncul di halaman konsumen dan checkout. Aktif saat ini:{' '}
                  <strong className="text-emerald-800 dark:text-emerald-300">
                    {draft.paymentMethods.filter((m) => m.enabled !== false).length} metode
                  </strong>
                  .
                </p>
              </div>
              {!canManagePayments && (
                <span className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
                  Hanya Lihat (izin kelola pembayaran dimatikan)
                </span>
              )}
            </div>

            {canManagePayments && (
              <div className="mt-4 flex flex-wrap items-end gap-2 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/50 p-3 dark:border-emerald-800 dark:bg-[#031A12]">
                <div className="min-w-[180px] flex-1">
                  <label className={labelClass}>Tambah Metode Pembayaran Baru</label>
                  <input
                    type="text"
                    value={newMethodName}
                    onChange={(e) => setNewMethodName(e.target.value)}
                    placeholder="Contoh: Transfer Bank BSI / ShopeePay / LinkAja"
                    className={inputClass}
                  />
                </div>
                <div className="w-36">
                  <label className={labelClass}>Tipe</label>
                  <select
                    value={newMethodType}
                    onChange={(e) => setNewMethodType(e.target.value as PaymentMethodType)}
                    className={inputClass}
                  >
                    {PAYMENT_TYPE_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const name = newMethodName.trim();
                    if (!name) return;
                    if (draft.paymentMethods.some((m) => m.id.toLowerCase() === name.toLowerCase())) {
                      onToast('error', `Metode "${name}" sudah ada.`);
                      return;
                    }
                    updateField('paymentMethods', [
                      ...draft.paymentMethods,
                      {
                        id: name,
                        tipe: newMethodType,
                        nomorTujuan: '',
                        atasNama: 'Dominiscus Ponco Wibowo',
                        instruksi: `Lakukan pembayaran melalui ${name} sesuai nominal tagihan lalu unggah bukti bayar.`,
                        enabled: true,
                      },
                    ]);
                    setNewMethodName('');
                    onToast('success', `Metode "${name}" ditambahkan. Lengkapi nomor tujuan lalu klik Simpan.`);
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-4 text-xs font-semibold text-white hover:bg-[#065F46]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah</span>
                </button>
              </div>
            )}

            <div className="mt-4 space-y-3">
              {draft.paymentMethods.map((pm, idx) => {
                const isEnabled = pm.enabled !== false;
                return (
                  <div
                    key={`${pm.id}-${idx}`}
                    className={`rounded-xl border p-4 transition-colors ${
                      isEnabled
                        ? 'border-emerald-300 bg-emerald-50/40 dark:border-emerald-700 dark:bg-[#05261A]'
                        : 'border-slate-200 bg-slate-50/70 opacity-85 dark:border-emerald-900 dark:bg-[#031A12]'
                    }`}
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5 dark:border-emerald-800/60">
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                        <input
                          type="checkbox"
                          disabled={!canManagePayments}
                          checked={isEnabled}
                          onChange={(e) => {
                            const next = draft.paymentMethods.map((m, i) =>
                              i === idx ? { ...m, enabled: e.target.checked } : m
                            );
                            updateField('paymentMethods', next);
                          }}
                          className="h-4 w-4 rounded border-slate-300 text-emerald-700"
                        />
                        <span>{isEnabled ? 'Tampil di Toko & Checkout' : 'Disembunyikan (Tidak Tampil)'}</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <span className="rounded bg-slate-200/80 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-emerald-900/60 dark:text-emerald-200">
                          {pm.tipe || 'Bank'}
                        </span>
                        {canManagePayments && draft.paymentMethods.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              updateField(
                                'paymentMethods',
                                draft.paymentMethods.filter((_, i) => i !== idx)
                              )
                            }
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400"
                            title="Hapus metode pembayaran"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-3 md:grid-cols-4">
                      <div>
                        <label className={labelClass}>Nama Metode</label>
                        <input
                          type="text"
                          disabled={!canManagePayments}
                          value={pm.id}
                          onChange={(e) => {
                            const next = draft.paymentMethods.map((m, i) =>
                              i === idx ? { ...m, id: e.target.value } : m
                            );
                            updateField('paymentMethods', next);
                          }}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Tipe</label>
                        <select
                          disabled={!canManagePayments}
                          value={pm.tipe || 'Bank'}
                          onChange={(e) => {
                            const next = draft.paymentMethods.map((m, i) =>
                              i === idx ? { ...m, tipe: e.target.value as PaymentMethodType } : m
                            );
                            updateField('paymentMethods', next);
                          }}
                          className={inputClass}
                        >
                          {PAYMENT_TYPE_OPTIONS.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={labelClass}>Nomor Rekening / Tujuan / NMID</label>
                        <input
                          type="text"
                          disabled={!canManagePayments}
                          value={pm.nomorTujuan}
                          onChange={(e) => {
                            const next = draft.paymentMethods.map((m, i) =>
                              i === idx ? { ...m, nomorTujuan: e.target.value } : m
                            );
                            updateField('paymentMethods', next);
                          }}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Atas Nama</label>
                        <input
                          type="text"
                          disabled={!canManagePayments}
                          value={pm.atasNama}
                          onChange={(e) => {
                            const next = draft.paymentMethods.map((m, i) =>
                              i === idx ? { ...m, atasNama: e.target.value } : m
                            );
                            updateField('paymentMethods', next);
                          }}
                          className={inputClass}
                        />
                      </div>
                      <div className="md:col-span-4">
                        <label className={labelClass}>Instruksi Pembayaran</label>
                        <textarea
                          rows={2}
                          disabled={!canManagePayments}
                          value={pm.instruksi}
                          onChange={(e) => {
                            const next = draft.paymentMethods.map((m, i) =>
                              i === idx ? { ...m, instruksi: e.target.value } : m
                            );
                            updateField('paymentMethods', next);
                          }}
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4B: HARGA, PROMO & BUNDLING (MENU TERPISAH TERMASUK PENGATURAN HARGA) */}
      {activeTab === 'promo' && canManagePromoBundle && (
        <div className="space-y-6">
          {/* Pengaturan Harga & Opsi Tahun (Dipindahkan dari Tampilan & Toko) */}
          <section className={cardClass}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Pengaturan Harga &amp; Opsi Tahun
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-emerald-200/65">
                  Atur tampilan bagian Harga di beranda toko, pilihan durasi tahunan, dan catatan kartu harga.
                </p>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-emerald-100">
                <input
                  type="checkbox"
                  checked={draft.showPricingSection}
                  onChange={(e) => updateField('showPricingSection', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-700"
                />
                <span>Tampilkan di Toko</span>
              </label>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <label className={labelClass}>Judul Bagian Harga</label>
                <input
                  type="text"
                  value={draft.pricingTitle}
                  onChange={(e) => updateField('pricingTitle', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Label Kartu Harga</label>
                <input
                  type="text"
                  value={draft.pricingCardLabel}
                  onChange={(e) => updateField('pricingCardLabel', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Subjudul Bagian Harga</label>
                <textarea
                  rows={2}
                  value={draft.pricingSubtitle}
                  onChange={(e) => updateField('pricingSubtitle', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Pilihan Durasi Tahun (Pisah Koma)</label>
                <input
                  type="text"
                  value={yearInput}
                  onChange={(e) => {
                    setYearInput(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="1, 2, 3, 4, 5"
                  className={inputClass}
                />
                <p className="mt-1 text-[11px] text-slate-500 dark:text-emerald-200/60">
                  Contoh: 1, 2, 3, 4, 5 (menentukan opsi durasi pada halaman Harga &amp; formulir pesan).
                </p>
              </div>
              <div className="md:col-span-2">
                <label className={labelClass}>Catatan Bawah Kartu Harga</label>
                <textarea
                  rows={2}
                  value={draft.pricingNote}
                  onChange={(e) => updateField('pricingNote', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Harga Per Modul Induk yang Dijual */}
          <section className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Harga Per Modul Induk yang Dijual
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-emerald-200/65">
                  Atur harga lisensi tahunan masing-masing modul induk berstatus <strong>Tersedia</strong>. Perubahan otomatis tampil di bagian Harga beranda toko &amp; simulasi biaya.
                </p>
              </div>
              <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200">
                {getLiveAllModules(draft.catalogGroups).filter((m) => m.status === 'available').length} Modul Dijual
              </span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {draft.catalogGroups
                .flatMap((group, gi) =>
                  group.categories.flatMap((cat, ci) =>
                    cat.modules
                      .map((mod, mi) => ({ group, cat, mod, gi, ci, mi }))
                      .filter((item) => item.mod.status === 'available')
                  )
                )
                .map(({ group, cat, mod, gi, ci, mi }) => (
                  <div
                    key={`${group.id}-${cat.id}-${mod.id}`}
                    className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3.5 dark:border-emerald-800/70 dark:bg-[#031A12]"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                      {group.shortTitle} · {cat.name}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                      {mod.name}
                    </p>
                    <div className="mt-2.5">
                      <label className={labelClass}>Harga / Tahun (Rp)</label>
                      <input
                        type="number"
                        min={0}
                        step={5000}
                        value={mod.pricePerYear}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          const nextGroups = draft.catalogGroups.map((g, gIdx) =>
                            gIdx !== gi
                              ? g
                              : {
                                  ...g,
                                  categories: g.categories.map((c, cIdx) =>
                                    cIdx !== ci
                                      ? c
                                      : {
                                          ...c,
                                          modules: c.modules.map((m, mIdx) =>
                                            mIdx !== mi ? m : { ...m, pricePerYear: val }
                                          ),
                                        }
                                  ),
                                }
                          );
                          updateField('catalogGroups', nextGroups);
                        }}
                        className={`${inputClass} font-mono font-bold`}
                      />
                      <p className="mt-1 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                        Tampil: {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(mod.pricePerYear)} / tahun
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </section>

          {/* Detail Skema Paket Lisensi */}
          <section className={cardClass}>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Detail Skema Paket Lisensi
            </h3>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {draft.packages.map((pkg, idx) => (
                <div
                  key={pkg.id}
                  className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-emerald-800/70 dark:bg-[#031A12]"
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Nama Paket</label>
                      <input
                        type="text"
                        value={pkg.nama}
                        onChange={(e) => {
                          const next = draft.packages.map((p, i) =>
                            i === idx ? { ...p, nama: e.target.value } : p
                          );
                          updateField('packages', next);
                        }}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Harga Tahunan (Rp)</label>
                      <input
                        type="number"
                        min={0}
                        value={pkg.hargaTahunan}
                        onChange={(e) => {
                          const newPrice = Math.max(0, Number(e.target.value) || 0);
                          const oldPrice = pkg.hargaTahunan;
                          const nextPackages = draft.packages.map((p, i) =>
                            i === idx ? { ...p, hargaTahunan: newPrice } : p
                          );
                          const nextGroups =
                            idx === 0
                              ? draft.catalogGroups.map((g) => ({
                                  ...g,
                                  categories: g.categories.map((c) => ({
                                    ...c,
                                    pricePerYear:
                                      c.pricePerYear === oldPrice ? newPrice : c.pricePerYear,
                                    modules: c.modules.map((m) =>
                                      m.pricePerYear === oldPrice
                                        ? { ...m, pricePerYear: newPrice }
                                        : m
                                    ),
                                  })),
                                }))
                              : draft.catalogGroups;
                          setDraft((prev) => ({
                            ...prev,
                            packages: nextPackages,
                            catalogGroups: nextGroups,
                          }));
                          setDirty(true);
                        }}
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Target Pengguna / Label</label>
                    <input
                      type="text"
                      value={pkg.audience}
                      onChange={(e) => {
                        const next = draft.packages.map((p, i) =>
                          i === idx ? { ...p, audience: e.target.value } : p
                        );
                        updateField('packages', next);
                      }}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Fitur Utama (Jangan tampilkan prefix kode rahasia)</label>
                    <textarea
                      rows={2}
                      value={pkg.fiturUtama}
                      onChange={(e) => {
                        const next = draft.packages.map((p, i) =>
                          i === idx ? { ...p, fiturUtama: e.target.value } : p
                        );
                        updateField('packages', next);
                      }}
                      className={inputClass}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Diskon Bundel & Kode Promo */}
          <section className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Promo Diskon &amp; Paket Bundel
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-emerald-200/60">
                  Diskon bundel diterapkan otomatis saat pembeli memilih jumlah modul minimal sesuai paket; kode promo divalidasi real-time saat checkout pembelian maupun perpanjangan mandiri dan tersimpan ke Google Sheets saat klik <strong>Simpan Pengaturan</strong>.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!canManagePromoBundle && (
                  <span className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
                    Hanya Lihat (izin kelola promo &amp; bundel dimatikan)
                  </span>
                )}
                <button
                  type="button"
                  disabled={!canManagePromoBundle}
                  onClick={() => {
                    updateField('bundleTiers', DEFAULT_BUNDLE_TIERS.map((b) => ({ ...b })));
                    updateField('promoCodes', DEFAULT_PROMO_CODES.map((p) => ({ ...p })));
                    onToast('success', 'Pengaturan promo & bundel dikembalikan ke default.');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-emerald-800 dark:text-emerald-200"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Default Promo</span>
                </button>
              </div>
            </div>

            <div className="mt-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className={labelClass}>
                    Pengaturan Paket Bundel Otomatis ({(draft.bundleTiers || DEFAULT_BUNDLE_TIERS).length} Tier)
                  </label>
                  <button
                    type="button"
                    disabled={!canManagePromoBundle}
                    onClick={() => {
                      const current = draft.bundleTiers || DEFAULT_BUNDLE_TIERS;
                      const nextMin =
                        current.length > 0
                          ? Math.min(20, Math.max(...current.map((t) => t.minModules)) + 1)
                          : 2;
                      updateField('bundleTiers', [
                        ...current,
                        {
                          id: `bundle_${Date.now()}`,
                          label: `Paket Bundel ${nextMin}+ Modul`,
                          minModules: nextMin,
                          discountPercent: 15,
                          enabled: true,
                        },
                      ]);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#064E3B] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#065F46] disabled:opacity-50"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Tambah Paket Bundel</span>
                  </button>
                </div>
                <div className="mt-1.5 space-y-2">
                  {(draft.bundleTiers || DEFAULT_BUNDLE_TIERS).map((tier, tidx) => (
                    <div
                      key={tier.id}
                      className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-emerald-900/60 dark:bg-[#041C14]"
                    >
                      <input
                        type="checkbox"
                        disabled={!canManagePromoBundle}
                        checked={tier.enabled}
                        onChange={(e) => {
                          const next = (draft.bundleTiers || DEFAULT_BUNDLE_TIERS).map((t, i) =>
                            i === tidx ? { ...t, enabled: e.target.checked } : t
                          );
                          updateField('bundleTiers', next);
                        }}
                        aria-label={`Aktifkan ${tier.label}`}
                        className="h-4 w-4 rounded border-emerald-400 text-emerald-700"
                      />
                      <input
                        type="text"
                        disabled={!canManagePromoBundle}
                        value={tier.label}
                        onChange={(e) => {
                          const next = (draft.bundleTiers || DEFAULT_BUNDLE_TIERS).map((t, i) =>
                            i === tidx ? { ...t, label: e.target.value } : t
                          );
                          updateField('bundleTiers', next);
                        }}
                        placeholder="Nama paket bundel"
                        className="min-w-[150px] flex-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                      />
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-slate-500 dark:text-emerald-200/70">Min Modul</span>
                        <input
                          type="number"
                          min={2}
                          max={20}
                          disabled={!canManagePromoBundle}
                          value={tier.minModules}
                          onChange={(e) => {
                            const next = (draft.bundleTiers || DEFAULT_BUNDLE_TIERS).map((t, i) =>
                              i === tidx
                                ? { ...t, minModules: Math.max(2, Number(e.target.value) || 2) }
                                : t
                            );
                            updateField('bundleTiers', next);
                          }}
                          className="w-12 rounded border border-slate-300 bg-white px-1.5 py-1 text-center font-mono text-xs text-slate-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                        />
                        <span className="text-[11px] text-slate-500 dark:text-emerald-200/70">Diskon%</span>
                        <input
                          type="number"
                          min={0}
                          max={80}
                          disabled={!canManagePromoBundle}
                          value={tier.discountPercent}
                          onChange={(e) => {
                            const next = (draft.bundleTiers || DEFAULT_BUNDLE_TIERS).map((t, i) =>
                              i === tidx
                                ? {
                                    ...t,
                                    discountPercent: Math.max(0, Math.min(80, Number(e.target.value) || 0)),
                                  }
                                : t
                            );
                            updateField('bundleTiers', next);
                          }}
                          className="w-14 rounded border border-slate-300 bg-white px-1.5 py-1 text-center font-mono text-xs text-slate-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                        />
                        <button
                          type="button"
                          disabled={!canManagePromoBundle}
                          onClick={() => {
                            const current = draft.bundleTiers || DEFAULT_BUNDLE_TIERS;
                            updateField(
                              'bundleTiers',
                              current.filter((_, i) => i !== tidx)
                            );
                          }}
                          title="Hapus tier bundel"
                          className="inline-flex h-7 w-7 items-center justify-center rounded border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-40 dark:border-rose-900/50 dark:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 border-t border-slate-200 pt-4 dark:border-emerald-900/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-emerald-100">
                    Daftar Kode Promo Pembeli ({(draft.promoCodes || DEFAULT_PROMO_CODES).length} Kode)
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-emerald-200/60">
                    Isi kode huruf besar tanpa spasi (mis. <code>MERDEKA20</code>), min. modul, dan tanggal kedaluwarsa opsional.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!canManagePromoBundle}
                  onClick={() => {
                    const current = draft.promoCodes || DEFAULT_PROMO_CODES;
                    const suffix = String(current.length + 1).padStart(2, '0');
                    updateField('promoCodes', [
                      ...current,
                      {
                        code: `AHA${suffix}DISC`,
                        label: 'Promo Baru 10%',
                        discountType: 'percent',
                        discountValue: 10,
                        minModules: 1,
                        enabled: true,
                      },
                    ]);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#064E3B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Kode Promo</span>
                </button>
              </div>

              <div className="mt-3 space-y-2.5">
                {(draft.promoCodes || DEFAULT_PROMO_CODES).map((promo, pidx) => (
                  <div
                    key={`${pidx}-${promo.code}`}
                    className="grid gap-2.5 rounded-xl border border-slate-200 bg-slate-50/75 p-3 text-xs md:grid-cols-12 md:items-end dark:border-emerald-900/60 dark:bg-[#041C14]"
                  >
                    <div className="md:col-span-2">
                      <label className={labelClass}>Kode Promo</label>
                      <input
                        type="text"
                        disabled={!canManagePromoBundle}
                        value={promo.code}
                        onChange={(e) => {
                          const cleaned = e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
                          const next = (draft.promoCodes || DEFAULT_PROMO_CODES).map((p, i) =>
                            i === pidx ? { ...p, code: cleaned } : p
                          );
                          updateField('promoCodes', next);
                        }}
                        className={`${inputClass} font-mono font-bold uppercase`}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className={labelClass}>Keterangan</label>
                      <input
                        type="text"
                        disabled={!canManagePromoBundle}
                        value={promo.label}
                        onChange={(e) => {
                          const next = (draft.promoCodes || DEFAULT_PROMO_CODES).map((p, i) =>
                            i === pidx ? { ...p, label: e.target.value } : p
                          );
                          updateField('promoCodes', next);
                        }}
                        className={inputClass}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className={labelClass}>Tipe Diskon</label>
                      <select
                        disabled={!canManagePromoBundle}
                        value={promo.discountType}
                        onChange={(e) => {
                          const nextType: 'fixed' | 'percent' =
                            e.target.value === 'fixed' ? 'fixed' : 'percent';
                          const next = (draft.promoCodes || DEFAULT_PROMO_CODES).map((p, i) =>
                            i === pidx
                              ? {
                                  ...p,
                                  discountType: nextType,
                                }
                              : p
                          );
                          updateField('promoCodes', next);
                        }}
                        className={inputClass}
                      >
                        <option value="percent">Persen (%)</option>
                        <option value="fixed">Nominal (Rp)</option>
                      </select>
                    </div>
                    <div className="md:col-span-1">
                      <label className={labelClass}>Nilai</label>
                      <input
                        type="number"
                        min={0}
                        disabled={!canManagePromoBundle}
                        value={promo.discountValue}
                        onChange={(e) => {
                          const next = (draft.promoCodes || DEFAULT_PROMO_CODES).map((p, i) =>
                            i === pidx
                              ? { ...p, discountValue: Math.max(0, Number(e.target.value) || 0) }
                              : p
                          );
                          updateField('promoCodes', next);
                        }}
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                    <div className="md:col-span-1">
                      <label className={labelClass}>Min Modul</label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        disabled={!canManagePromoBundle}
                        value={promo.minModules ?? 1}
                        onChange={(e) => {
                          const next = (draft.promoCodes || DEFAULT_PROMO_CODES).map((p, i) =>
                            i === pidx
                              ? { ...p, minModules: Math.max(1, Number(e.target.value) || 1) }
                              : p
                          );
                          updateField('promoCodes', next);
                        }}
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className={labelClass}>Kedaluwarsa (Opsional)</label>
                      <input
                        type="date"
                        disabled={!canManagePromoBundle}
                        value={promo.expiresAt || ''}
                        onChange={(e) => {
                          const next = (draft.promoCodes || DEFAULT_PROMO_CODES).map((p, i) =>
                            i === pidx
                              ? { ...p, expiresAt: e.target.value || undefined }
                              : p
                          );
                          updateField('promoCodes', next);
                        }}
                        className={inputClass}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 md:col-span-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-slate-700 dark:text-emerald-200">
                        <input
                          type="checkbox"
                          disabled={!canManagePromoBundle}
                          checked={promo.enabled}
                          onChange={(e) => {
                            const next = (draft.promoCodes || DEFAULT_PROMO_CODES).map((p, i) =>
                              i === pidx ? { ...p, enabled: e.target.checked } : p
                            );
                            updateField('promoCodes', next);
                          }}
                          className="h-4 w-4 rounded border-emerald-400 text-emerald-700"
                        />
                        <span>Aktif</span>
                      </label>
                      <button
                        type="button"
                        disabled={!canManagePromoBundle}
                        onClick={() => {
                          const current = draft.promoCodes || DEFAULT_PROMO_CODES;
                          updateField(
                            'promoCodes',
                            current.filter((_, i) => i !== pidx)
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-40 dark:border-rose-900/50 dark:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Simulator & Validator Kode Promo & Bundel */}
              {(() => {
                const testBreakdown = calculateOrderPricingBreakdown({
                  baseSubtotal: promoTestModules * promoTestYears * 100000,
                  moduleCount: promoTestModules,
                  enteredPromoCode: promoTestCode,
                  promoCodes: draft.promoCodes || DEFAULT_PROMO_CODES,
                  bundleTiers: draft.bundleTiers || DEFAULT_BUNDLE_TIERS,
                });
                const isPromoValid = Boolean(promoTestCode.trim()) && Boolean(testBreakdown.appliedPromoCode) && !testBreakdown.promoError;
                return (
                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800/80 dark:bg-[#031A12]">
                    <p className="text-xs font-bold text-emerald-950 dark:text-emerald-200">
                      Uji Validasi Kode Promo &amp; Simulasi Bundel (Real-Time)
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600 dark:text-emerald-200/70">
                      Uji apakah kode promo aktif, memenuhi minimal jumlah modul, dan belum kedaluwarsa sebelum menyimpan pengaturan.
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-4">
                      <div>
                        <label className={labelClass}>Uji Kode Promo</label>
                        <input
                          type="text"
                          value={promoTestCode}
                          onChange={(e) => setPromoTestCode(e.target.value.toUpperCase())}
                          placeholder="AHASEKOLAH15"
                          className={`${inputClass} font-mono font-bold uppercase`}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Simulasi Jumlah Modul</label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={promoTestModules}
                          onChange={(e) => setPromoTestModules(Math.max(1, Number(e.target.value) || 1))}
                          className={`${inputClass} font-mono`}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Durasi (Tahun)</label>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={promoTestYears}
                          onChange={(e) => setPromoTestYears(Math.max(1, Number(e.target.value) || 1))}
                          className={`${inputClass} font-mono`}
                        />
                      </div>
                      <div className="flex flex-col justify-end text-xs">
                        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-emerald-800 dark:bg-[#062117]">
                          <p className="text-[10px] text-slate-500 dark:text-emerald-200/70">Total Simulasi</p>
                          <p className="font-mono text-sm font-bold text-emerald-900 dark:text-emerald-300">
                            Rp {testBreakdown.finalTotal.toLocaleString('id-ID')}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px]">
                      {testBreakdown.bundleDiscount > 0 && (
                        <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                          Bundel Aktif: {testBreakdown.appliedBundleLabel} (-Rp {testBreakdown.bundleDiscount.toLocaleString('id-ID')})
                        </span>
                      )}
                      {promoTestCode.trim() ? (
                        isPromoValid ? (
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-800 dark:text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>
                              VALID: {testBreakdown.appliedPromoCode} ({testBreakdown.appliedPromoLabel}) · Hemat Rp{' '}
                              {testBreakdown.promoDiscount.toLocaleString('id-ID')}
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-rose-700 dark:text-rose-300">
                            <ShieldAlert className="h-3.5 w-3.5" />
                            <span>TIDAK VALID: {testBreakdown.promoError || 'Kode tidak memenuhi syarat.'}</span>
                          </span>
                        )
                      ) : (
                        <span className="text-slate-500 dark:text-emerald-200/60">
                          Ketik salah satu kode promo untuk memeriksa validitasnya.
                        </span>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: HALAMAN INFO FOOTER */}
      {activeTab === 'info' && canManageInfoPages && (
        <div className="space-y-6">
          {/* Editor Terstruktur Informasi Kontak Resmi */}
          <section className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Informasi Kontak Resmi (Terstruktur)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-emerald-200/60">
                  Ditampilkan sebagai kartu kontak interaktif (telepon, WhatsApp, email, jam operasional, &amp; info tambahan) pada jendela <strong>Kontak</strong> di beranda.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  updateField('contactInfo', {
                    ...DEFAULT_CONTACT_INFO,
                    extraItems: DEFAULT_CONTACT_INFO.extraItems.map((it) => ({ ...it })),
                  });
                  onToast('success', 'Informasi kontak dikembalikan ke default.');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-emerald-800 dark:text-emerald-200"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Default Kontak</span>
              </button>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className={`${labelClass} flex items-center gap-1.5`}>
                  <Phone className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>No. Telepon</span>
                </label>
                <input
                  type="text"
                  value={draft.contactInfo.phone}
                  onChange={(e) =>
                    updateField('contactInfo', {
                      ...draft.contactInfo,
                      phone: e.target.value,
                    } as ContactInfoConfig)
                  }
                  placeholder="+62 812-3456-7890"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={`${labelClass} flex items-center gap-1.5`}>
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>No. WhatsApp (Format 628xxx)</span>
                </label>
                <input
                  type="text"
                  value={draft.contactInfo.whatsapp}
                  onChange={(e) =>
                    updateField('contactInfo', {
                      ...draft.contactInfo,
                      whatsapp: e.target.value,
                    })
                  }
                  placeholder="6281234567890"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={`${labelClass} flex items-center gap-1.5`}>
                  <Mail className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>Email Resmi</span>
                </label>
                <input
                  type="email"
                  value={draft.contactInfo.email}
                  onChange={(e) =>
                    updateField('contactInfo', {
                      ...draft.contactInfo,
                      email: e.target.value,
                    })
                  }
                  placeholder="admin@aha-mathlab.com"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={`${labelClass} flex items-center gap-1.5`}>
                  <Clock className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>Jam Operasional</span>
                </label>
                <input
                  type="text"
                  value={draft.contactInfo.operatingHours}
                  onChange={(e) =>
                    updateField('contactInfo', {
                      ...draft.contactInfo,
                      operatingHours: e.target.value,
                    })
                  }
                  placeholder="Senin s.d. Sabtu, 08.00 – 17.00 WIB"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mt-5 border-t border-slate-200 pt-4 dark:border-emerald-800/70">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-800 dark:text-emerald-100">
                  Informasi Kontak Lainnya (Opsional: Telegram, Instagram, Website, dll.)
                </p>
                <button
                  type="button"
                  onClick={() =>
                    updateField('contactInfo', {
                      ...draft.contactInfo,
                      extraItems: [
                        ...(draft.contactInfo.extraItems || []),
                        { label: '', value: '' },
                      ],
                    })
                  }
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#064E3B] px-3 text-[11px] font-semibold text-white hover:bg-[#065F46]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Kontak</span>
                </button>
              </div>
              <div className="mt-3 space-y-2.5">
                {(draft.contactInfo.extraItems || []).length === 0 ? (
                  <p className="text-[11px] text-slate-500 dark:text-emerald-200/60">
                    Belum ada kontak tambahan. Klik <strong>Tambah Kontak</strong> untuk menambahkan saluran lainnya.
                  </p>
                ) : (
                  draft.contactInfo.extraItems.map((item, idx) => (
                    <div key={idx} className="grid gap-2 sm:grid-cols-12">
                      <input
                        type="text"
                        value={item.label}
                        onChange={(e) => {
                          const next = draft.contactInfo.extraItems.map((it, i) =>
                            i === idx ? { ...it, label: e.target.value } : it
                          );
                          updateField('contactInfo', { ...draft.contactInfo, extraItems: next });
                        }}
                        placeholder="Label (mis. Instagram / Telegram)"
                        className={`${inputClass} sm:col-span-4`}
                      />
                      <input
                        type="text"
                        value={item.value}
                        onChange={(e) => {
                          const next = draft.contactInfo.extraItems.map((it, i) =>
                            i === idx ? { ...it, value: e.target.value } : it
                          );
                          updateField('contactInfo', { ...draft.contactInfo, extraItems: next });
                        }}
                        placeholder="Nilai (mis. @ahamathlab atau link)"
                        className={`${inputClass} sm:col-span-7`}
                      />
                      <button
                        type="button"
                        aria-label="Hapus kontak tambahan"
                        onClick={() => {
                          const next = draft.contactInfo.extraItems.filter((_, i) => i !== idx);
                          updateField('contactInfo', { ...draft.contactInfo, extraItems: next });
                        }}
                        className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 sm:col-span-1 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            {INFO_KEYS.map(({ key, label, desc }) => {
              const page = draft.infoPages[key];
              return (
                <section key={key} className={cardClass}>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Halaman {label}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-emerald-200/60">
                        {desc}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        updateInfoPage(key, 'title', DEFAULT_INFO_PAGES[key].title);
                        updateInfoPage(key, 'subtitle', DEFAULT_INFO_PAGES[key].subtitle);
                        updateInfoPage(key, 'body', DEFAULT_INFO_PAGES[key].body);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-emerald-800 dark:text-emerald-200"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Default</span>
                    </button>
                  </div>
                  <div className="mt-4 space-y-3">
                    <div>
                      <label className={labelClass}>Judul Modal {label}</label>
                      <input
                        type="text"
                        value={page.title}
                        onChange={(e) => updateInfoPage(key, 'title', e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Subjudul</label>
                      <input
                        type="text"
                        value={page.subtitle}
                        onChange={(e) => updateInfoPage(key, 'subtitle', e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Isi Halaman (Pisahkan paragraf dengan baris kosong)</label>
                      <textarea
                        rows={6}
                        value={page.body}
                        onChange={(e) => updateInfoPage(key, 'body', e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 6: PREFIX LISENSI (HIERARKI TERPADU, RAHASIA KHUSUS ADMIN) */}
      {activeTab === 'prefix' && canManagePrefixes && (
        <section className={cardClass}>
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-700/80 dark:bg-amber-950/40 dark:text-amber-100">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />
              <div>
                <p className="font-bold">Rahasia Khusus Admin — Format Pasti: AHA + 3 Segmen (Huruf / Angka)</p>
                <p className="mt-0.5 opacity-90">
                  Prefix lisensi selalu diawali <strong>AHA</strong> lalu 3 segmen bebas berisi <strong>huruf dan/atau angka</strong> (maks. 3 karakter per segmen): <strong>[Modul Utama]</strong> + <strong>[Modul Induk]</strong> + <strong>[Sub Modul]</strong>. Contoh: <code className="rounded bg-amber-200/80 px-1.5 py-0.5 font-mono font-bold text-amber-950 dark:bg-amber-900/70 dark:text-amber-100">AHA111-XXXX-XXXX</code> atau <code className="rounded bg-amber-200/80 px-1.5 py-0.5 font-mono font-bold text-amber-950 dark:bg-amber-900/70 dark:text-amber-100">AHAGTX-XXXX-XXXX</code>. Seluruh perubahan otomatis tersinkron ke seluruh fitur &amp; Google Spreadsheet.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const allCollapsed: Record<string, boolean> = {};
                  draft.catalogGroups.forEach((g) => {
                    allCollapsed[g.id] = true;
                  });
                  setCollapsedPrefixGroups(allCollapsed);
                }}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-200"
              >
                <ChevronUp className="h-3.5 w-3.5" />
                <span>Minimize Semua</span>
              </button>
              <button
                type="button"
                onClick={() => setCollapsedPrefixGroups({})}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-200"
              >
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Buka Semua</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const defGroups = getDefaultGroupPrefixMap(draft.catalogGroups);
                  const defModSegs = getDefaultModuleSegmentMap(draft.catalogGroups);
                  const defSubs = getDefaultSubTopicPrefixMap(draft.catalogGroups);
                  updateField('groupPrefixes', defGroups);
                  updateField('moduleSegmentPrefixes', defModSegs);
                  updateField('subTopicPrefixes', defSubs);
                  updateField(
                    'modulePrefixes',
                    buildSyncedModulePrefixes(draft.catalogGroups, defGroups, defModSegs, defSubs)
                  );
                  onToast('success', 'Seluruh prefix angka AHA dikembalikan ke default (mis. AHA111). Klik Simpan untuk menerapkan ke Google Spreadsheet.');
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-600 dark:bg-amber-900/50 dark:text-amber-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Prefix Default</span>
              </button>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-xs text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100">
            Pengaturan metode default pengiriman file Excel (.xlsm), link base Google Drive Admin, Server Resmi, dan upload otomatis sekarang dipisahkan agar lebih rapi di menu <strong>Pengaturan Lanjutan &rarr; Metode &amp; Link Pengiriman</strong>.
          </div>

          <div className="mt-6 space-y-4">
            {draft.catalogGroups.map((group, groupIdx) => {
              const isCollapsed = Boolean(collapsedPrefixGroups[group.id]);
              const defaultGroupDigit = cleanAhaDigitSegment(group.code, String(groupIdx + 1));
              const currentGroupDigit = cleanAhaDigitSegment(
                draft.groupPrefixes?.[group.id] ?? defaultGroupDigit,
                defaultGroupDigit
              );
              const totalModules = group.categories.reduce((acc, c) => acc + c.modules.length, 0);

              return (
                <div
                  key={group.id}
                  className="overflow-hidden rounded-xl border border-slate-200 dark:border-emerald-800"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-emerald-800 dark:bg-[#031A12]">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Layers className="h-4 w-4 text-emerald-800 dark:text-emerald-400" />
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          Modul Utama: {group.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-emerald-200/60">
                          {group.categories.length} Kategori • {totalModules} Modul Induk
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 dark:border-emerald-700 dark:bg-[#062117]">
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-emerald-300">
                          Segmen 1 (Huruf/Angka):
                        </span>
                        <input
                          type="text"
                          maxLength={3}
                          value={draft.groupPrefixes?.[group.id] ?? defaultGroupDigit}
                          onChange={(e) => {
                            const cleaned = e.target.value
                              .toUpperCase()
                              .replace(/[^A-Z0-9]/g, '')
                              .slice(0, 3);
                            const nextGroups = { ...draft.groupPrefixes, [group.id]: cleaned };
                            updateField('groupPrefixes', nextGroups);
                            updateField(
                              'modulePrefixes',
                              buildSyncedModulePrefixes(
                                draft.catalogGroups,
                                nextGroups,
                                draft.moduleSegmentPrefixes || {},
                                draft.subTopicPrefixes || {}
                              )
                            );
                          }}
                          className="w-12 rounded border border-slate-300 bg-transparent px-1.5 py-0.5 text-center font-mono text-xs font-bold uppercase text-emerald-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-700 dark:text-emerald-200"
                        />
                        <span className="font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                          AHA{currentGroupDigit}xx
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedPrefixGroups((prev) => ({
                          ...prev,
                          [group.id]: !prev[group.id],
                        }))
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-200"
                    >
                      {isCollapsed ? (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" />
                          <span>Perbesar</span>
                        </>
                      ) : (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" />
                          <span>Minimize</span>
                        </>
                      )}
                    </button>
                  </div>

                  {!isCollapsed && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-100/70 font-semibold text-slate-700 dark:border-emerald-800 dark:bg-[#042419] dark:text-emerald-100">
                          <tr>
                            <th className="px-4 py-2.5">Level &amp; Nama (Modul Induk &rarr; Sub Modul)</th>
                            <th className="px-4 py-2.5">Status</th>
                            <th className="px-4 py-2.5">Kode Segmen (Huruf/Angka)</th>
                            <th className="px-4 py-2.5">Hasil Prefix Lisensi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-emerald-800/70">
                          {group.categories.flatMap((cat) =>
                            cat.modules.flatMap((mod, modIdx) => {
                              const match = String(mod.code || '').match(/^AHA\d\d([A-Z0-9])$/i);
                              const defaultModDigit = match ? match[1].toUpperCase() : String(modIdx + 1);
                              const currentModDigit = cleanAhaDigitSegment(
                                draft.moduleSegmentPrefixes?.[mod.code] ?? defaultModDigit,
                                defaultModDigit
                              );
                              const firstSubKey = buildSubTopicPrefixKey(mod.code, 0);
                              const firstSubDigit = cleanAhaDigitSegment(
                                draft.subTopicPrefixes?.[firstSubKey] ?? '1',
                                '1'
                              );
                              const modRow = (
                                <tr
                                  key={`${group.id}-${cat.id}-${mod.id}`}
                                  className="bg-emerald-50/40 dark:bg-emerald-950/25"
                                >
                                  <td className="px-4 py-2.5">
                                    <p className="font-bold text-slate-900 dark:text-white">
                                      {mod.name}
                                    </p>
                                    <p className="text-[10px] text-slate-500 dark:text-emerald-200/60">
                                      Modul Induk (Segmen ke-2) • {cat.name}
                                    </p>
                                  </td>
                                  <td className="px-4 py-2.5">
                                    {mod.status === 'available' ? (
                                      <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200">
                                        Tersedia
                                      </span>
                                    ) : (
                                      <span className="inline-flex rounded-full border border-amber-400 bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:border-amber-600 dark:bg-amber-900/50 dark:text-amber-200">
                                        Pengembangan
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-4 py-2.5">
                                    <input
                                      type="text"
                                      maxLength={3}
                                      value={draft.moduleSegmentPrefixes?.[mod.code] ?? defaultModDigit}
                                      onChange={(e) => {
                                        const cleaned = e.target.value
                                          .toUpperCase()
                                          .replace(/[^A-Z0-9]/g, '')
                                          .slice(0, 3);
                                        const nextModSegs = {
                                          ...(draft.moduleSegmentPrefixes || {}),
                                          [mod.code]: cleaned,
                                        };
                                        updateField('moduleSegmentPrefixes', nextModSegs);
                                        updateField(
                                          'modulePrefixes',
                                          buildSyncedModulePrefixes(
                                            draft.catalogGroups,
                                            draft.groupPrefixes || {},
                                            nextModSegs,
                                            draft.subTopicPrefixes || {}
                                          )
                                        );
                                      }}
                                      className="min-h-[34px] w-16 rounded-lg border border-slate-300 bg-white px-2 text-center font-mono text-xs font-bold uppercase text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-700 dark:bg-[#031A12] dark:text-emerald-200"
                                    />
                                  </td>
                                  <td className="px-4 py-2.5 font-mono text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                                    {composeAhaLicensePrefix(currentGroupDigit, currentModDigit, firstSubDigit)}-XXXX-XXXX
                                  </td>
                                </tr>
                              );

                              const subRows = (mod.contents || []).map((subLabel, subIdx) => {
                                const subKey = buildSubTopicPrefixKey(mod.code, subIdx);
                                const defaultSub = String(subIdx + 1);
                                const currentSub = cleanAhaDigitSegment(
                                  draft.subTopicPrefixes?.[subKey] ?? defaultSub,
                                  defaultSub
                                );
                                return (
                                  <tr
                                    key={subKey}
                                    className="hover:bg-slate-50/70 dark:hover:bg-emerald-900/20"
                                  >
                                    <td className="py-2 pl-9 pr-4">
                                      <p className="text-[11px] text-slate-700 dark:text-emerald-100/85">
                                        &lfloor; {subLabel.label}
                                      </p>
                                    </td>
                                    <td className="px-4 py-2 text-[10px] text-slate-400">
                                      Sub Modul (Segmen ke-3)
                                    </td>
                                    <td className="px-4 py-2">
                                      <input
                                        type="text"
                                        maxLength={3}
                                        value={draft.subTopicPrefixes?.[subKey] ?? defaultSub}
                                        onChange={(e) => {
                                          const cleaned = e.target.value
                                            .toUpperCase()
                                            .replace(/[^A-Z0-9]/g, '')
                                            .slice(0, 3);
                                          const nextSubSegs = {
                                            ...(draft.subTopicPrefixes || {}),
                                            [subKey]: cleaned,
                                          };
                                          updateField('subTopicPrefixes', nextSubSegs);
                                          updateField(
                                            'modulePrefixes',
                                            buildSyncedModulePrefixes(
                                              draft.catalogGroups,
                                              draft.groupPrefixes || {},
                                              draft.moduleSegmentPrefixes || {},
                                              nextSubSegs
                                            )
                                          );
                                        }}
                                        className="min-h-[30px] w-14 rounded-md border border-slate-300 bg-white px-2 text-center font-mono text-[11px] font-bold uppercase text-slate-800 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-200"
                                      />
                                    </td>
                                    <td className="px-4 py-2 font-mono text-[11px] font-bold text-slate-700 dark:text-emerald-300">
                                      {composeAhaLicensePrefix(currentGroupDigit, currentModDigit, currentSub)}-XXXX-XXXX
                                    </td>
                                  </tr>
                                );
                              });

                              return [modRow, ...subRows];
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 7: DASHBOARD ADMIN */}
      {activeTab === 'dashboard' && canManageThemeDashboard && (
        <section className={cardClass}>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Elemen yang Ditampilkan di Dashboard Admin
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/70">
            Sembunyikan atau tampilkan panel ringkasan pada halaman utama admin sesuai kebutuhan operasional Anda.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(
              [
                {
                  key: 'dashboardShowChart',
                  label: 'Grafik Lisensi Bulanan',
                  desc: 'Statistik aktivasi & pembuatan kode lisensi.',
                },
                {
                  key: 'dashboardShowPackageStats',
                  label: 'Kartu Ringkasan Paket',
                  desc: 'Rekap jumlah lisensi aktif, nonaktif, & perangkat.',
                },
                {
                  key: 'dashboardShowQuickActions',
                  label: 'Tombol Aksi Cepat',
                  desc: 'Pintasan tambah lisensi, bulk, & ekspor PDF.',
                },
                {
                  key: 'dashboardShowRecentOrders',
                  label: 'Pesanan Terbaru',
                  desc: 'Ringkasan pembelian masuk yang menunggu konfirmasi.',
                },
                {
                  key: 'dashboardShowActivationTrend',
                  label: 'Tren Aktivasi Perangkat',
                  desc: 'Visualisasi penggunaan slot perangkat harian.',
                },
                {
                  key: 'dashboardShowHeaderSearch',
                  label: 'Pencarian Cepat di Header',
                  desc: 'Kolom cari lisensi/klien langsung dari bilah atas.',
                },
              ] as const
            ).map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:border-emerald-300 dark:border-emerald-800/70 dark:bg-[#031A12]"
              >
                <input
                  type="checkbox"
                  checked={Boolean(draft[item.key])}
                  onChange={(e) => updateField(item.key, e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700"
                />
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{item.label}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-emerald-200/70">
                    {item.desc}
                  </p>
                </div>
              </label>
            ))}
          </div>

          <div className="mt-5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100">
            <span>
              Semua perubahan disimpan lokal dan langsung diterapkan ke halaman konsumen &amp; dashboard tanpa muat ulang.
            </span>
            <button
              type="button"
              onClick={() => {
                const def = getDefaultSiteConfig();
                setDraft((prev) => ({
                  ...prev,
                  dashboardShowChart: def.dashboardShowChart,
                  dashboardShowPackageStats: def.dashboardShowPackageStats,
                  dashboardShowQuickActions: def.dashboardShowQuickActions,
                  dashboardShowRecentOrders: def.dashboardShowRecentOrders,
                  dashboardShowActivationTrend: def.dashboardShowActivationTrend,
                  dashboardShowHeaderSearch: def.dashboardShowHeaderSearch,
                }));
                setDirty(true);
              }}
              className="shrink-0 font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
            >
              Aktifkan Semua
            </button>
          </div>
        </section>
      )}

      {/* TAB 8: PENGINGAT MASA AKTIF OTOMATIS (WHATSAPP & EMAIL) */}
      {activeTab === 'pengingat' && canManageReminders && (() => {
        const rem = { ...DEFAULT_EXPIRY_REMINDER, ...(draft.expiryReminder || {}) };
        const previewSampleLicense = {
          license_key: 'AHA111-K92M-X4LP',
          nama_klien: 'SMA Negeri 1 Nusantara',
          status: 'Aktif' as const,
          expired_date: new Date(Date.now() + rem.daysBefore * 86_400_000).toISOString().slice(0, 10),
          slot_1_id: '',
          slot_1_info: '',
          slot_2_id: '',
          slot_2_info: '',
          last_seen: '',
          kode_modul: 'AHA111',
          nama_modul: 'Pencerminan / Refleksi Fungsi',
        };
        const templateVars = [
          '{nama}',
          '{kode}',
          '{modul}',
          '{expired}',
          '{sisa_hari}',
          '{status_masa}',
          '{portal_url}',
        ];
        return (
          <div className="space-y-6">
            {/* Status Master & Jendela Waktu */}
            <section className={cardClass}>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-emerald-900/60">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                    <Bell className="h-4 w-4" />
                    <span>Otomatisasi Pengingat Perpanjangan Lisensi</span>
                  </div>
                  <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                    Pengingat Otomatis WhatsApp &amp; Email Menjelang Masa Berlaku Habis
                  </h3>
                  <p className="mt-1 max-w-2xl text-xs text-slate-600 dark:text-emerald-200/75">
                    Kirim pengingat terjadwal secara otomatis setiap hari melalui Email (MailApp) dan WhatsApp Gateway sebelum lisensi klien berakhir, serta terapkan template ini pada tombol kirim WhatsApp &amp; Email manual.
                  </p>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-2.5 text-xs font-bold text-emerald-950 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-100">
                  <input
                    type="checkbox"
                    checked={rem.enabled}
                    onChange={(e) => updateReminderField('enabled', e.target.checked)}
                    className="h-4 w-4 rounded border-emerald-400 text-emerald-700"
                  />
                  <span>Aktifkan Pengingat Otomatis</span>
                </label>
              </div>

              <div className="mt-5 grid gap-5 md:grid-cols-3">
                <div>
                  <label className={labelClass}>Mulai Ingatkan Sebelum Expired (H-N Hari)</label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={rem.daysBefore}
                      onChange={(e) =>
                        updateReminderField(
                          'daysBefore',
                          Math.max(1, Math.min(90, Math.round(Number(e.target.value) || 14)))
                        )
                      }
                      className="min-h-[42px] w-24 rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm font-bold text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                    />
                    <span className="text-xs font-semibold text-slate-600 dark:text-emerald-200/80">
                      hari sebelum habis
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[3, 7, 14, 30].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => updateReminderField('daysBefore', d)}
                        className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-bold transition-colors ${
                          rem.daysBefore === d
                            ? 'border-emerald-700 bg-[#064E3B] text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-200'
                        }`}
                      >
                        H-{d}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Jam Pengiriman Harian Otomatis (WIB)</label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <Clock className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    <select
                      value={rem.dailyHour}
                      onChange={(e) => updateReminderField('dailyHour', Number(e.target.value) || 8)}
                      className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                    >
                      {Array.from({ length: 24 }, (_, hr) => (
                        <option key={hr} value={hr}>
                          Pukul {String(hr).padStart(2, '0')}:00 WIB
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-emerald-200/70">
                    Mencegah kirim ganda di hari yang sama lewat kolom Last_Reminder_At.
                  </p>
                </div>

                <div>
                  <label className={labelClass}>URL Portal Perpanjangan Mandiri</label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <Globe className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                    <input
                      type="text"
                      value={rem.portalUrl}
                      onChange={(e) => updateReminderField('portalUrl', e.target.value)}
                      placeholder="https://aha-mathlab.com"
                      className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-emerald-200/70">
                    Disisipkan otomatis ke variabel <code className="font-mono">{'{portal_url}'}</code>.
                  </p>
                </div>
              </div>

              {/* Eksekusi Langsung & Sinkronisasi Jadwal */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-[#F2F7F4] p-4 dark:border-emerald-800/80 dark:bg-[#031A12]">
                <div className="text-xs text-slate-700 dark:text-emerald-100/85">
                  <p className="font-bold text-slate-900 dark:text-white">
                    Eksekusi Pengingat &amp; Sinkronisasi Trigger Google Apps Script
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-emerald-200/70">
                    {rem.lastAutoRunAt
                      ? `Terakhir dijalankan: ${formatDateTimeIndo(rem.lastAutoRunAt)}${rem.lastAutoSummary ? ` · ${rem.lastAutoSummary}` : ''}`
                      : 'Simpan pengaturan terlebih dahulu atau klik jalankan untuk mengirim pengingat ke lisensi aktif yang masuk rentang H-' +
                        rem.daysBefore +
                        '.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={installingTrigger}
                    onClick={() => void handleSyncDailyTrigger()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-700 dark:bg-[#062117] dark:text-emerald-200"
                  >
                    {installingTrigger ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Clock className="h-3.5 w-3.5" />
                    )}
                    <span>Aktifkan Jadwal Harian ({String(rem.dailyHour).padStart(2, '0')}:00)</span>
                  </button>
                  <button
                    type="button"
                    disabled={runningReminderBatch}
                    onClick={() => void handleRunReminderNow(false)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-50"
                  >
                    {runningReminderBatch ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>Jalankan Pengingat H-{rem.daysBefore} Sekarang</span>
                  </button>
                </div>
              </div>

              {reminderActionFeedback && (
                <div
                  className={`mt-3 flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                    reminderActionFeedback.ok
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                      : 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{reminderActionFeedback.text}</span>
                </div>
              )}
            </section>

            {/* Kanal Email & Kanal WhatsApp Gateway */}
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Kanal Email */}
              <section className={cardClass}>
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-emerald-900/60">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Pengingat Otomatis via Email
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-emerald-200/70">
                        Dikirim menggunakan MailApp resmi AHA MATH LAB ke alamat Email_Klien.
                      </p>
                    </div>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-800 dark:text-emerald-100">
                    <input
                      type="checkbox"
                      checked={rem.autoEmailEnabled}
                      onChange={(e) => updateReminderField('autoEmailEnabled', e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-emerald-700"
                    />
                    <span>Aktif</span>
                  </label>
                </div>

                <div className="mt-4 space-y-4">
                  <div>
                    <label className={labelClass}>Subjek Email Pengingat</label>
                    <input
                      type="text"
                      value={rem.emailSubject}
                      onChange={(e) => updateReminderField('emailSubject', e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className={labelClass}>Template Pesan Email</label>
                      <button
                        type="button"
                        onClick={() => {
                          updateReminderField('emailSubject', DEFAULT_EXPIRY_REMINDER.emailSubject);
                          updateReminderField('emailTemplate', DEFAULT_EXPIRY_REMINDER.emailTemplate);
                        }}
                        className="text-[11px] font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                      >
                        Reset Default
                      </button>
                    </div>
                    <textarea
                      rows={4}
                      value={rem.emailTemplate}
                      onChange={(e) => updateReminderField('emailTemplate', e.target.value)}
                      className={inputClass}
                    />
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-semibold text-slate-500 dark:text-emerald-200/65">
                        Sisip variabel:
                      </span>
                      {templateVars.map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => appendTemplateVar('emailTemplate', v)}
                          className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-200"
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-emerald-800/70 dark:bg-[#031A12]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-emerald-300/80">
                      Pratinjau Email
                    </p>
                    <p className="mt-1 font-bold text-slate-900 dark:text-white">
                      {formatReminderMessage(rem.emailSubject, previewSampleLicense, rem.portalUrl)}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-[11px] leading-relaxed text-slate-600 dark:text-emerald-100/80">
                      {formatReminderMessage(rem.emailTemplate, previewSampleLicense, rem.portalUrl)}
                    </p>
                  </div>
                </div>
              </section>

              {/* Kanal WhatsApp */}
              <section className={cardClass}>
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-emerald-900/60">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Pengingat Otomatis via WhatsApp
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-emerald-200/70">
                        Kirim pesan otomatis via Webhook WA Gateway (Fonnte / Wablas / Kustom) atau gunakan template untuk tombol WA manual.
                      </p>
                    </div>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-800 dark:text-emerald-100">
                    <input
                      type="checkbox"
                      checked={rem.autoWhatsappEnabled}
                      onChange={(e) => updateReminderField('autoWhatsappEnabled', e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-emerald-700"
                    />
                    <span>Otomatis Gateway</span>
                  </label>
                </div>

                <div className="mt-4 space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Mode Pengiriman WhatsApp</label>
                      <select
                        value={rem.waProviderMode}
                        onChange={(e) => {
                          const mode = e.target.value as WhatsappProviderMode;
                          updateReminderField('waProviderMode', mode);
                          if (mode === 'fonnte' && (!rem.waWebhookUrl || rem.waWebhookUrl.includes('wablas'))) {
                            updateReminderField('waWebhookUrl', 'https://api.fonnte.com/send');
                          }
                        }}
                        className={inputClass}
                      >
                        <option value="fonnte">Gateway Fonnte (api.fonnte.com)</option>
                        <option value="wablas">Gateway Wablas (JSON API)</option>
                        <option value="custom_webhook">Webhook JSON Kustom (WAHA / Baileys)</option>
                        <option value="manual_link">Link Klik Manual (wa.me di Dasbor)</option>
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>Nama Header Otorisasi</label>
                      <input
                        type="text"
                        value={rem.waCustomAuthHeader}
                        onChange={(e) => updateReminderField('waCustomAuthHeader', e.target.value)}
                        placeholder="Authorization"
                        disabled={rem.waProviderMode === 'manual_link'}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {rem.waProviderMode !== 'manual_link' && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>URL Endpoint Webhook Gateway</label>
                        <input
                          type="url"
                          value={rem.waWebhookUrl}
                          onChange={(e) => updateReminderField('waWebhookUrl', e.target.value)}
                          placeholder="https://api.fonnte.com/send"
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>Token / API Key Gateway (Privat Admin)</label>
                        <div className="relative mt-1.5">
                          <input
                            type={showWaToken ? 'text' : 'password'}
                            value={rem.waApiToken}
                            onChange={(e) => updateReminderField('waApiToken', e.target.value)}
                            placeholder="Tempel token gateway Anda..."
                            className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-10 pl-3.5 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => setShowWaToken((v) => !v)}
                            aria-label="Tampilkan atau sembunyikan token"
                            className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-800 dark:text-emerald-300"
                          >
                            {showWaToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className={labelClass}>Template Pesan WhatsApp</label>
                      <button
                        type="button"
                        onClick={() => updateReminderField('waTemplate', DEFAULT_EXPIRY_REMINDER.waTemplate)}
                        className="text-[11px] font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                      >
                        Reset Default
                      </button>
                    </div>
                    <textarea
                      rows={4}
                      value={rem.waTemplate}
                      onChange={(e) => updateReminderField('waTemplate', e.target.value)}
                      className={inputClass}
                    />
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-semibold text-slate-500 dark:text-emerald-200/65">
                        Sisip variabel:
                      </span>
                      {templateVars.map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => appendTemplateVar('waTemplate', v)}
                          className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-200"
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-emerald-800/70 dark:bg-[#031A12]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-emerald-300/80">
                      Pratinjau Pesan WhatsApp
                    </p>
                    <p className="mt-1 whitespace-pre-line text-[11px] leading-relaxed text-slate-700 dark:text-emerald-100/85">
                      {formatReminderMessage(rem.waTemplate, previewSampleLicense, rem.portalUrl)}
                    </p>
                  </div>
                </div>
              </section>
            </div>
          </div>
        );
      })()}
      {/* TAB 9: PENGATURAN CHAT PENGUNJUNG & KALIMAT PEMBUKA OTOMATIS */}
      {activeTab === 'chat' && canManageChatSettings && (() => {
        const chatCfg = { ...DEFAULT_CHAT_SETTINGS, ...(draft.chatSettings || {}) };
        const previewGreeting = (chatCfg.autoGreetingMessage || DEFAULT_CHAT_SETTINGS.autoGreetingMessage).replace(
          /\{nama\}/gi,
          'Budi Santoso'
        );
        return (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className={cardClass}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-emerald-900/60">
                <div className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Pengaturan Chat Pengunjung &amp; Pembuka Otomatis
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    updateField('chatSettings', { ...DEFAULT_CHAT_SETTINGS });
                    onToast('success', 'Pengaturan chat dikembalikan ke default.');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-emerald-800 dark:text-emerald-200"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset Default</span>
                </button>
              </div>

              <div className="mt-4 space-y-4">
                <div>
                  <label className={labelClass}>Nama Tampilan Admin di Chat</label>
                  <input
                    type="text"
                    value={chatCfg.adminDisplayName}
                    onChange={(e) => updateChatField('adminDisplayName', e.target.value)}
                    placeholder="Mas AHA (admin)"
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-emerald-200/60">
                    Muncul pada header widget chat pengunjung dan nama pengirim balasan admin (default: <strong>Mas AHA (admin)</strong>).
                  </p>
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/75 px-3.5 py-2.5 text-xs font-semibold text-slate-800 dark:border-emerald-800/70 dark:bg-[#031A12] dark:text-emerald-100">
                  <input
                    type="checkbox"
                    checked={chatCfg.autoGreetingEnabled}
                    onChange={(e) => updateChatField('autoGreetingEnabled', e.target.checked)}
                    className="h-4 w-4 rounded border-emerald-400 text-emerald-700"
                  />
                  <span>Tampilkan Kalimat Pembuka Otomatis saat Pengunjung Memulai Chat</span>
                </label>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className={labelClass}>Isi Kalimat Pembuka Otomatis</label>
                    <button
                      type="button"
                      onClick={() => {
                        const cur = String(chatCfg.autoGreetingMessage || '');
                        const spacer = cur && !cur.endsWith(' ') ? ' ' : '';
                        updateChatField('autoGreetingMessage', `${cur}${spacer}{nama}`);
                      }}
                      className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-[#031A12] dark:text-emerald-200"
                    >
                      + Sisip {'{nama}'}
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={chatCfg.autoGreetingMessage}
                    onChange={(e) => updateChatField('autoGreetingMessage', e.target.value)}
                    placeholder="Halo {nama}! Saya Mas AHA (admin) siap membantu..."
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-emerald-200/60">
                    Variabel <code>{'{nama}'}</code> otomatis diganti dengan nama pengunjung saat obrolan dibuka.
                  </p>
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/75 px-3.5 py-2.5 text-xs font-semibold text-slate-800 dark:border-emerald-800/70 dark:bg-[#031A12] dark:text-emerald-100">
                  <input
                    type="checkbox"
                    checked={chatCfg.enableEndChatButton}
                    onChange={(e) => updateChatField('enableEndChatButton', e.target.checked)}
                    className="h-4 w-4 rounded border-emerald-400 text-emerald-700"
                  />
                  <span>Tampilkan Tombol &ldquo;Sudahi Chat&rdquo; pada Jendela Chat Pengunjung &amp; Admin</span>
                </label>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className={labelClass}>
                      Kalimat Ucapan Terima Kasih Saat Admin Menekan &ldquo;Sudahi Chat&rdquo;
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        updateChatField(
                          'thankYouClosingMessage',
                          DEFAULT_CHAT_SETTINGS.thankYouClosingMessage
                        )
                      }
                      className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-[#031A12] dark:text-emerald-200"
                    >
                      Reset Ucapan
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={chatCfg.thankYouClosingMessage || DEFAULT_CHAT_SETTINGS.thankYouClosingMessage}
                    onChange={(e) => updateChatField('thankYouClosingMessage', e.target.value)}
                    placeholder="Terima kasih telah menghubungi AHA MATH LAB..."
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-emerald-200/60">
                    Pesan ini otomatis dikirim oleh Admin saat menekan tombol <strong>Sudahi Chat</strong> di inbox, lalu status percakapan ditandai selesai.
                  </p>
                </div>
              </div>
            </section>

            <section className={cardClass}>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Pratinjau Jendela Chat Pengunjung
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-emerald-200/60">
                Simulasi tampilan pesan pembuka dan kontras teks pada widget chat konsumen.
              </p>

              <div className="mt-4 overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-md dark:border-emerald-800 dark:bg-[#031A12]">
                <div className="flex items-center justify-between bg-[#064E3B] px-4 py-3 text-white">
                  <div>
                    <p className="text-sm font-bold">{chatCfg.adminDisplayName || 'Mas AHA (admin)'}</p>
                    <p className="text-[11px] text-emerald-100/90">
                      Tanya lisensi, modul, promo, atau aktivasi
                    </p>
                  </div>
                  {chatCfg.enableEndChatButton && (
                    <span className="rounded-lg bg-white/15 px-2 py-1 text-[10px] font-semibold text-white">
                      Sudahi Chat
                    </span>
                  )}
                </div>

                <div className="space-y-2.5 bg-[#F4F9F6] p-4 dark:bg-[#031A12]">
                  {chatCfg.autoGreetingEnabled ? (
                    <div className="max-w-[90%] rounded-2xl rounded-bl-sm border border-emerald-200 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-900 shadow-xs dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-50">
                      <p className="mb-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                        {chatCfg.adminDisplayName || 'Mas AHA (admin)'}
                      </p>
                      <p className="whitespace-pre-wrap">{previewGreeting}</p>
                    </div>
                  ) : (
                    <p className="text-center text-xs text-slate-500 dark:text-emerald-200/60">
                      (Kalimat pembuka otomatis sedang dinonaktifkan)
                    </p>
                  )}
                  <div className="flex justify-end">
                    <div className="max-w-[80%] rounded-2xl rounded-br-sm bg-[#064E3B] px-3.5 py-2 text-xs text-white shadow-xs">
                      Halo Mas AHA, apakah kode promo AHASEKOLAH15 masih berlaku?
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        );
      })()}

      {/* TAB 10: PENGATURAN PORTAL UNDUH ULANG MODUL (/unduh) */}
      {activeTab === 'portal' && (() => {
        const portalCfg: RedownloadPortalConfig = {
          ...DEFAULT_REDOWNLOAD_PORTAL,
          ...(draft.redownloadPortal || {}),
        };
        return (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className={cardClass}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-emerald-900/60">
                <div className="flex items-center gap-2">
                  <Download className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Pengaturan Portal Unduh Ulang Modul
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href="/unduh"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-[#031A12] dark:text-emerald-200"
                  >
                    <Globe className="h-3 w-3" />
                    <span>Buka /unduh</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      updateField('redownloadPortal', { ...DEFAULT_REDOWNLOAD_PORTAL });
                      onToast('success', 'Pengaturan portal unduh ulang dikembalikan ke default.');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-emerald-800 dark:text-emerald-200"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset Default</span>
                  </button>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/75 px-3.5 py-2.5 text-xs font-semibold text-slate-800 dark:border-emerald-800/70 dark:bg-[#031A12] dark:text-emerald-100">
                  <input
                    type="checkbox"
                    checked={portalCfg.enabled}
                    onChange={(e) => updatePortalField('enabled', e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-emerald-400 text-emerald-700"
                  />
                  <span>
                    Aktifkan Portal Unduh Ulang Modul (<code className="font-mono">/unduh</code> &amp; <code className="font-mono">/portal</code>)
                    <span className="mt-0.5 block text-[11px] font-normal text-slate-500 dark:text-emerald-200/70">
                      Jika dinonaktifkan, tombol pintasan di beranda disembunyikan dan halaman menampilkan pesan pemeliharaan.
                    </span>
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/75 px-3.5 py-2.5 text-xs font-semibold text-slate-800 dark:border-emerald-800/70 dark:bg-[#031A12] dark:text-emerald-100">
                  <input
                    type="checkbox"
                    checked={portalCfg.autoDownloadAfterVerify}
                    onChange={(e) => updatePortalField('autoDownloadAfterVerify', e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-emerald-400 text-emerald-700"
                  />
                  <span>
                    Unduh otomatis file Excel (.xlsm) setelah verifikasi berhasil
                    <span className="mt-0.5 block text-[11px] font-normal text-slate-500 dark:text-emerald-200/70">
                      Saat aktif, file langsung diunduh begitu Kode Lisensi &amp; Email pembeli cocok. Jika mati, pembeli klik tombol unduh manual.
                    </span>
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/75 px-3.5 py-2.5 text-xs font-semibold text-slate-800 dark:border-emerald-800/70 dark:bg-[#031A12] dark:text-emerald-100">
                  <input
                    type="checkbox"
                    checked={portalCfg.allowExpiredDownload}
                    onChange={(e) => updatePortalField('allowExpiredDownload', e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-emerald-400 text-emerald-700"
                  />
                  <span>
                    Izinkan unduh ulang untuk lisensi kedaluwarsa
                    <span className="mt-0.5 block text-[11px] font-normal text-slate-500 dark:text-emerald-200/70">
                      File tetap dapat diunduh ulang sebagai arsip, tetapi aktivasi di Excel tetap membutuhkan perpanjangan masa aktif.
                    </span>
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/75 px-3.5 py-2.5 text-xs font-semibold text-slate-800 dark:border-emerald-800/70 dark:bg-[#031A12] dark:text-emerald-100">
                  <input
                    type="checkbox"
                    checked={portalCfg.showArchiveLinks}
                    onChange={(e) => updatePortalField('showArchiveLinks', e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-emerald-400 text-emerald-700"
                  />
                  <span>
                    Tampilkan tautan cadangan arsip (Google Drive / Server Resmi)
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/75 px-3.5 py-2.5 text-xs font-semibold text-slate-800 dark:border-emerald-800/70 dark:bg-[#031A12] dark:text-emerald-100">
                  <input
                    type="checkbox"
                    checked={portalCfg.showRenewShortcut}
                    onChange={(e) => updatePortalField('showRenewShortcut', e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-emerald-400 text-emerald-700"
                  />
                  <span>
                    Tampilkan tombol pintasan Perpanjang Lisensi setelah verifikasi
                  </span>
                </label>

                <div className="space-y-3 rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3.5 dark:border-emerald-800/70 dark:bg-[#031A12]">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-950 dark:text-emerald-200">
                    <Lock className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                    <span>Keamanan Percobaan &amp; Log Unduh Ulang (v1.7.0)</span>
                  </p>

                  <label className="flex cursor-pointer items-start gap-2.5 text-xs font-semibold text-slate-800 dark:text-emerald-100">
                    <input
                      type="checkbox"
                      checked={portalCfg.rateLimitEnabled}
                      onChange={(e) => updatePortalField('rateLimitEnabled', e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded border-emerald-400 text-emerald-700"
                    />
                    <span>
                      Batasi percobaan verifikasi gagal (anti-brute force)
                      <span className="mt-0.5 block text-[11px] font-normal text-slate-500 dark:text-emerald-200/70">
                        Mengunci sementara kombinasi Kode Lisensi &amp; Email bila gagal berulang kali.
                      </span>
                    </span>
                  </label>

                  {portalCfg.rateLimitEnabled && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>Maks. Percobaan Gagal</label>
                        <input
                          type="number"
                          min={2}
                          max={20}
                          value={portalCfg.maxFailedAttempts}
                          onChange={(e) =>
                            updatePortalField(
                              'maxFailedAttempts',
                              Math.max(2, Math.min(20, Math.round(Number(e.target.value) || 5)))
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Durasi Kunci (Menit)</label>
                        <input
                          type="number"
                          min={1}
                          max={120}
                          value={portalCfg.lockoutMinutes}
                          onChange={(e) =>
                            updatePortalField(
                              'lockoutMinutes',
                              Math.max(1, Math.min(120, Math.round(Number(e.target.value) || 15)))
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>
                  )}

                  <label className="flex cursor-pointer items-start gap-2.5 text-xs font-semibold text-slate-800 dark:text-emerald-100">
                    <input
                      type="checkbox"
                      checked={portalCfg.logRedownloads}
                      onChange={(e) => updatePortalField('logRedownloads', e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded border-emerald-400 text-emerald-700"
                    />
                    <span>
                      Catat riwayat unduh ulang ke Log Aktivitas (email disamarkan)
                    </span>
                  </label>
                </div>

                <div className="pt-2">
                  <label className={labelClass}>Judul Halaman Portal</label>
                  <input
                    type="text"
                    value={portalCfg.portalTitle}
                    onChange={(e) => updatePortalField('portalTitle', e.target.value)}
                    placeholder={DEFAULT_REDOWNLOAD_PORTAL.portalTitle}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Deskripsi Singkat Portal</label>
                  <textarea
                    rows={3}
                    value={portalCfg.portalSubtitle}
                    onChange={(e) => updatePortalField('portalSubtitle', e.target.value)}
                    placeholder={DEFAULT_REDOWNLOAD_PORTAL.portalSubtitle}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Catatan Tambahan untuk Pembeli (Opsional)</label>
                  <textarea
                    rows={2}
                    value={portalCfg.buyerNotice}
                    onChange={(e) => updatePortalField('buyerNotice', e.target.value)}
                    placeholder="Contoh: Butuh bantuan? Layanan dukungan aktif Senin–Sabtu 08.00–17.00 WIB."
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Pesan Saat Portal Dinonaktifkan</label>
                  <textarea
                    rows={2}
                    value={portalCfg.disabledMessage}
                    onChange={(e) => updatePortalField('disabledMessage', e.target.value)}
                    placeholder={DEFAULT_REDOWNLOAD_PORTAL.disabledMessage}
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            <section className={cardClass}>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Pratinjau &amp; Ringkasan Keamanan Portal
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-emerald-200/60">
                Simulasi tampilan yang dilihat pembeli sebelum melakukan verifikasi.
              </p>

              <div className="mt-4 overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-xs dark:border-emerald-800 dark:bg-[#031A12]">
                <div className="bg-[#064E3B] px-4 py-3 text-white">
                  <p className="text-[11px] text-emerald-100/90">
                    Portal Mandiri Pembeli · {draft.brandName || 'AHA MATH LAB'}
                  </p>
                  <p className="mt-0.5 text-sm font-bold">
                    {portalCfg.portalTitle || DEFAULT_REDOWNLOAD_PORTAL.portalTitle}
                  </p>
                </div>

                <div className="space-y-3 bg-[#F4F9F6] p-4 dark:bg-[#031A12]">
                  {portalCfg.enabled ? (
                    <>
                      <p className="text-xs leading-relaxed text-slate-700 dark:text-emerald-100/85">
                        {portalCfg.portalSubtitle || DEFAULT_REDOWNLOAD_PORTAL.portalSubtitle}
                      </p>
                      {portalCfg.buyerNotice.trim() && (
                        <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-[11px] text-emerald-950 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-100">
                          {portalCfg.buyerNotice.trim()}
                        </div>
                      )}
                      <div className="rounded-xl border border-emerald-200 bg-white p-3 text-[11px] text-slate-600 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-200/80">
                        <p className="font-semibold text-slate-800 dark:text-emerald-100">
                          Formulir Verifikasi (file disembunyikan sampai cocok)
                        </p>
                        <p className="mt-1">
                          Input: <strong>Kode Lisensi</strong> + <strong>Email Pembeli</strong>
                        </p>
                        <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#064E3B] px-3 py-1.5 font-semibold text-white">
                          <Download className="h-3 w-3" />
                          <span>
                            {portalCfg.autoDownloadAfterVerify
                              ? 'Verifikasi & Unduh Otomatis'
                              : 'Verifikasi & Buka Unduhan'}
                          </span>
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100">
                      <p className="font-bold">Portal Sedang Dinonaktifkan</p>
                      <p className="mt-1 leading-relaxed">
                        {portalCfg.disabledMessage || DEFAULT_REDOWNLOAD_PORTAL.disabledMessage}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 space-y-2 rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-4 text-xs text-emerald-950 dark:border-emerald-800/70 dark:bg-[#031A12] dark:text-emerald-100">
                <p className="flex items-center gap-1.5 font-bold">
                  <Lock className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>Perlindungan Tetap Aktif</span>
                </p>
                <ul className="space-y-1 text-[11px] leading-relaxed text-emerald-900/90 dark:text-emerald-100/80">
                  <li>• Verifikasi ganda <strong>Kode Lisensi + Email pembeli</strong> selalu wajib sebelum file ditampilkan.</li>
                  <li>• Batas percobaan gagal: <strong>{portalCfg.rateLimitEnabled ? `${portalCfg.maxFailedAttempts}x / kunci ${portalCfg.lockoutMinutes} menit` : 'Nonaktif'}</strong>.</li>
                  <li>• Log unduh ulang ke <strong>Log_Aktivitas</strong>: <strong>{portalCfg.logRedownloads ? 'Aktif (email disamarkan)' : 'Nonaktif'}</strong>.</li>
                  <li>• Lisensi berstatus <strong>Diblokir / Nonaktif</strong> selalu ditolak untuk mengunduh.</li>
                  <li>• File Excel (`.xlsm`) tetap menyertakan <strong>Panduan_Unblock</strong> dan mengosongkan kode lisensi agar diisi manual di <strong>Gerbang_Akses</strong>.</li>
                </ul>
              </div>

              <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-emerald-800/70 dark:bg-[#031A12]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                      Riwayat Unduh Ulang Terbaru
                    </h4>
                    <p className="text-[10px] text-slate-500 dark:text-emerald-200/65">
                      Sumber: {redownloadLogsSource === 'gas' ? 'Log_Aktivitas (Google Sheets)' : 'Cache Browser Lokal'} · Email disamarkan
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={loadingRedownloadLogs}
                    onClick={() => void loadRedownloadLogs()}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-700 dark:bg-[#062117] dark:text-emerald-200"
                  >
                    {loadingRedownloadLogs ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <RotateCcw className="h-3 w-3" />
                    )}
                    <span>Muat Ulang</span>
                  </button>
                </div>

                {redownloadLogs.length === 0 ? (
                  <p className="mt-3 rounded-lg bg-slate-50 px-3 py-3 text-center text-[11px] text-slate-500 dark:bg-[#062117] dark:text-emerald-200/60">
                    Belum ada riwayat unduh ulang tercatat.
                  </p>
                ) : (
                  <div className="mt-3 max-h-64 overflow-auto rounded-lg border border-slate-200 dark:border-emerald-800/70">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-50 text-slate-600 dark:bg-[#062117] dark:text-emerald-200/80">
                        <tr>
                          <th className="px-2.5 py-1.5 font-semibold">Waktu</th>
                          <th className="px-2.5 py-1.5 font-semibold">Kode</th>
                          <th className="px-2.5 py-1.5 font-semibold">Email</th>
                          <th className="px-2.5 py-1.5 font-semibold">Hasil</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-emerald-900/60">
                        {redownloadLogs.slice(0, 20).map((entry, idx) => {
                          const isOk = /BERHASIL/i.test(entry.hasil);
                          const isLimit = /DIBATASI/i.test(entry.hasil);
                          return (
                            <tr key={`${entry.waktu}-${entry.license_key}-${idx}`}>
                              <td className="whitespace-nowrap px-2.5 py-1.5 font-mono text-[10px] text-slate-600 dark:text-emerald-200/70">
                                {formatDateTimeIndo(entry.waktu)}
                              </td>
                              <td className="whitespace-nowrap px-2.5 py-1.5 font-mono font-semibold text-slate-800 dark:text-white">
                                {entry.license_key}
                              </td>
                              <td className="whitespace-nowrap px-2.5 py-1.5 text-slate-600 dark:text-emerald-100/80">
                                {entry.masked_email}
                              </td>
                              <td
                                className={`px-2.5 py-1.5 font-medium ${
                                  isOk
                                    ? 'text-emerald-700 dark:text-emerald-300'
                                    : isLimit
                                      ? 'text-amber-700 dark:text-amber-300'
                                      : 'text-rose-700 dark:text-rose-300'
                                }`}
                              >
                                {entry.hasil}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          </div>
        );
      })()}
    </form>
  );
};
