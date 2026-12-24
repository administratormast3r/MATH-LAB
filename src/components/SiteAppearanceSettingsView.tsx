import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  KeyRound,
  Layers,
  LayoutDashboard,
  Lock,
  Mail,
  MessageCircle,
  Package,
  Palette,
  Phone,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  ShieldAlert,
  Sparkles,
  Store,
  Trash2,
  Upload,
  Clock,
} from 'lucide-react';
import { getLiveAllModules } from '../data/productCatalog';
import { CatalogHierarchyEditor } from './CatalogHierarchyEditor';
import {
  DEFAULT_BUNDLE_TIERS,
  DEFAULT_EXTRA_SLOT_PRICE,
  DEFAULT_PROMO_CODES,
  type PaymentMethodType,
} from '../types/license';
import {
  ACCENT_PALETTES,
  DEFAULT_CONTACT_INFO,
  DEFAULT_EXCEL_ADMIN_PASSWORD,
  DEFAULT_EXPIRY_REMINDER,
  DEFAULT_INFO_PAGES,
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
  type ContactInfoConfig,
  type ExpiryReminderConfig,
  type InfoPagesConfig,
  type SiteConfig,
  type WhatsappProviderMode,
} from '../services/siteConfig';
import {
  installExpiryReminderTriggerRemote,
  triggerAutoExpiryReminders,
} from '../services/licenseApi';

export type SettingsTabId =
  | 'umum'
  | 'media'
  | 'katalog'
  | 'modul'
  | 'pesan'
  | 'info'
  | 'prefix'
  | 'dashboard'
  | 'pengingat';

interface SiteAppearanceSettingsViewProps {
  onToast: (type: 'success' | 'error', text: string) => void;
  initialTab?: SettingsTabId;
  showTabBar?: boolean;
  visibleTabs?: SettingsTabId[];
  canManagePrefixes?: boolean;
  canManageCatalog?: boolean;
  canManagePayments?: boolean;
  canManageInfoPages?: boolean;
}

const TAB_ITEMS: { id: SettingsTabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'umum', label: 'Umum & Brand', icon: Store },
  { id: 'media', label: 'Logo & Gambar', icon: ImageIcon },
  { id: 'katalog', label: 'Tampilan & Harga', icon: Package },
  { id: 'modul', label: 'Modul & Sub-Sub', icon: Layers },
  { id: 'pesan', label: 'Cara Pesan & Bayar', icon: CreditCard },
  { id: 'info', label: 'Halaman Info', icon: FileText },
  { id: 'pengingat', label: 'Pengingat Otomatis', icon: Bell },
  { id: 'prefix', label: 'Prefix Lisensi (Admin)', icon: KeyRound },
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
}) => {
  const [draft, setDraft] = useState<SiteConfig>(() => loadSiteConfig());
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const [yearInput, setYearInput] = useState(() => loadSiteConfig().yearOptions.join(', '));
  const [newMethodName, setNewMethodName] = useState('');
  const [newMethodType, setNewMethodType] = useState<PaymentMethodType>('Bank');
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [showExcelAdminPwd, setShowExcelAdminPwd] = useState(false);
  const [collapsedPrefixGroups, setCollapsedPrefixGroups] = useState<Record<string, boolean>>({});
  const [dirty, setDirty] = useState(false);

  // Pengingat Masa Aktif Lisensi Otomatis
  const [showWaToken, setShowWaToken] = useState(false);
  const [isTriggeringReminder, setIsTriggeringReminder] = useState(false);
  const [isInstallingTrigger, setIsInstallingTrigger] = useState(false);
  const [reminderRunStatus, setReminderRunStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const showcaseInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const updateField = <K extends keyof SiteConfig>(key: K, value: SiteConfig[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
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
      onToast('success', `Pengaturan tersimpan di browser (${cloud.message}).`);
    }
  };

  const handleResetAll = () => {
    const fresh = resetSiteConfig();
    setDraft(fresh);
    setYearInput(fresh.yearOptions.join(', '));
    setDirty(false);
    onToast('success', 'Pengaturan tampilan dikembalikan ke bawaan AHA MATH LAB v2.5.0.');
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
            <span>Pengaturan Lengkap Halaman Konsumen &amp; Dashboard</span>
          </div>
          <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
            Kontrol Tampilan, Katalog, Harga, Info Footer &amp; Prefix Admin
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-emerald-200/70">
            Atur seluruh elemen yang dilihat konsumen di beranda toko, modal informasi, serta pengaturan rahasia prefix lisensi khusus Admin.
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
            if (tab.id === 'prefix' && !canManagePrefixes) return null;
            if (tab.id === 'modul' && !canManageCatalog) return null;
            if (tab.id === 'info' && !canManageInfoPages) return null;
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
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Identitas Brand, Email &amp; Footer
            </h3>
            <div className="mt-4 space-y-4">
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
            </div>

            <div className="mt-6 border-t border-slate-200 pt-5 dark:border-emerald-800/80">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">Tema Warna Utama</h4>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {(Object.keys(ACCENT_PALETTES) as AccentThemeId[]).map((id) => {
                  const p = ACCENT_PALETTES[id];
                  const selected = draft.accentTheme === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => updateField('accentTheme', id)}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                        selected
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-900/50 dark:text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-100'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-white/50 shadow-xs"
                        style={{ backgroundColor: p.primary }}
                      />
                      <span className="truncate">{p.label}</span>
                      {selected && <Check className="ml-auto h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-300" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className={cardClass}>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Teks Hero Utama &amp; Statistik Beranda
            </h3>
            <div className="mt-4 space-y-4">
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
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: LOGO & GAMBAR */}
      {activeTab === 'media' && (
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

      {/* TAB 3: KATALOG & HARGA */}
      {activeTab === 'katalog' && (
        <div className="grid gap-6 lg:grid-cols-2">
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

          <section className={cardClass}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Pengaturan Harga &amp; Opsi Tahun
              </h3>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-emerald-100">
                <input
                  type="checkbox"
                  checked={draft.showPricingSection}
                  onChange={(e) => updateField('showPricingSection', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-700"
                />
                <span>Tampilkan</span>
              </label>
            </div>
            <div className="mt-4 space-y-4">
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
                <label className={labelClass}>Subjudul Bagian Harga</label>
                <textarea
                  rows={2}
                  value={draft.pricingSubtitle}
                  onChange={(e) => updateField('pricingSubtitle', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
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
                </div>
              </div>
              <div>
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
          <section className={`${cardClass} lg:col-span-2`}>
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
              {draft.catalogGroups.flatMap((group, gi) =>
                group.categories.flatMap((cat, ci) =>
                  cat.modules
                    .map((mod, mi) => ({ group, cat, mod, gi, ci, mi }))
                    .filter((item) => item.mod.status === 'available')
                )
              ).map(({ group, cat, mod, gi, ci, mi }) => (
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

          {/* Paket Lisensi */}
          <section className={`${cardClass} lg:col-span-2`}>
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
                          const next = draft.packages.map((p, i) =>
                            i === idx ? { ...p, hargaTahunan: Number(e.target.value) || 0 } : p
                          );
                          updateField('packages', next);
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

      {/* TAB 4: CARA PESAN & PEMBAYARAN */}
      {activeTab === 'pesan' && (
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

          {/* Harga Tambah Slot Perangkat, Diskon Bundel & Kode Promo */}
          <section className={cardClass}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Promo Diskon, Paket Bundel &amp; Tambah Slot Perangkat
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-emerald-200/60">
                  Diskon bundel diterapkan otomatis saat pembeli memilih minimal 2 modul; kode promo dapat dimasukkan pada checkout pembelian maupun perpanjangan mandiri.
                </p>
              </div>
              <button
                type="button"
                disabled={!canManagePayments}
                onClick={() => {
                  updateField('extraSlotPrice', DEFAULT_EXTRA_SLOT_PRICE);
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

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <label className={labelClass}>Harga Tambah Slot Perangkat Ekstra (Rp / Slot)</label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  disabled={!canManagePayments}
                  value={draft.extraSlotPrice ?? DEFAULT_EXTRA_SLOT_PRICE}
                  onChange={(e) =>
                    updateField('extraSlotPrice', Math.max(0, Number(e.target.value) || 0))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Paket Diskon Bundel Otomatis</label>
                <div className="mt-1 space-y-2">
                  {(draft.bundleTiers || DEFAULT_BUNDLE_TIERS).map((tier, tidx) => (
                    <div
                      key={tier.id}
                      className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-emerald-900/60 dark:bg-[#041C14]"
                    >
                      <input
                        type="checkbox"
                        disabled={!canManagePayments}
                        checked={tier.enabled}
                        onChange={(e) => {
                          const next = (draft.bundleTiers || DEFAULT_BUNDLE_TIERS).map((t, i) =>
                            i === tidx ? { ...t, enabled: e.target.checked } : t
                          );
                          updateField('bundleTiers', next);
                        }}
                        className="h-4 w-4 rounded border-emerald-400 text-emerald-700"
                      />
                      <input
                        type="text"
                        disabled={!canManagePayments}
                        value={tier.label}
                        onChange={(e) => {
                          const next = (draft.bundleTiers || DEFAULT_BUNDLE_TIERS).map((t, i) =>
                            i === tidx ? { ...t, label: e.target.value } : t
                          );
                          updateField('bundleTiers', next);
                        }}
                        className="min-w-[140px] flex-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                      />
                      <div className="flex items-center gap-1">
                        <span className="text-[11px] text-slate-500">Min</span>
                        <input
                          type="number"
                          min={2}
                          max={20}
                          disabled={!canManagePayments}
                          value={tier.minModules}
                          onChange={(e) => {
                            const next = (draft.bundleTiers || DEFAULT_BUNDLE_TIERS).map((t, i) =>
                              i === tidx
                                ? { ...t, minModules: Math.max(2, Number(e.target.value) || 2) }
                                : t
                            );
                            updateField('bundleTiers', next);
                          }}
                          className="w-12 rounded border border-slate-300 bg-white px-1.5 py-1 text-center font-mono text-xs dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                        />
                        <span className="text-[11px] text-slate-500">Diskon%</span>
                        <input
                          type="number"
                          min={0}
                          max={80}
                          disabled={!canManagePayments}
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
                          className="w-14 rounded border border-slate-300 bg-white px-1.5 py-1 text-center font-mono text-xs dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 border-t border-slate-200 pt-4 dark:border-emerald-900/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-slate-800 dark:text-emerald-100">
                  Daftar Kode Promo Pembeli ({(draft.promoCodes || DEFAULT_PROMO_CODES).length} Kode)
                </h4>
                <button
                  type="button"
                  disabled={!canManagePayments}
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
                    key={`${promo.code}-${pidx}`}
                    className="grid gap-2.5 rounded-xl border border-slate-200 bg-slate-50/75 p-3 text-xs md:grid-cols-12 md:items-end dark:border-emerald-900/60 dark:bg-[#041C14]"
                  >
                    <div className="md:col-span-2">
                      <label className={labelClass}>Kode Promo</label>
                      <input
                        type="text"
                        disabled={!canManagePayments}
                        value={promo.code}
                        onChange={(e) => {
                          const next = (draft.promoCodes || DEFAULT_PROMO_CODES).map((p, i) =>
                            i === pidx ? { ...p, code: e.target.value.toUpperCase() } : p
                          );
                          updateField('promoCodes', next);
                        }}
                        className={`${inputClass} font-mono font-bold uppercase`}
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className={labelClass}>Keterangan</label>
                      <input
                        type="text"
                        disabled={!canManagePayments}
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
                        disabled={!canManagePayments}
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
                    <div className="md:col-span-2">
                      <label className={labelClass}>Nilai</label>
                      <input
                        type="number"
                        min={0}
                        disabled={!canManagePayments}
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
                    <div className="flex items-center justify-between gap-2 md:col-span-3">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-slate-700 dark:text-emerald-200">
                        <input
                          type="checkbox"
                          disabled={!canManagePayments}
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
                        disabled={!canManagePayments}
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

          <div className="mt-5">
            <label className={labelClass}>
              Link Base Folder Download File Modul Default (Opsional, mis. Google Drive)
            </label>
            <input
              type="url"
              value={draft.defaultModuleFileBaseUrl}
              onChange={(e) => updateField('defaultModuleFileBaseUrl', e.target.value)}
              placeholder="https://drive.google.com/drive/folders/..."
              className={inputClass}
            />
            <p className="mt-1 text-[11px] text-slate-500 dark:text-emerald-200/60">
              Terisi otomatis sebagai link default saat admin mengonfirmasi pesanan pembeli agar file modul ikut terkirim ke email.
            </p>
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
      {activeTab === 'dashboard' && (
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

      {/* TAB 8: PENGINGAT OTOMATIS (WHATSAPP & EMAIL) */}
      {activeTab === 'pengingat' && (() => {
        const reminder = draft.expiryReminder || DEFAULT_EXPIRY_REMINDER;
        const setReminder = <K extends keyof ExpiryReminderConfig>(
          key: K,
          val: ExpiryReminderConfig[K]
        ) => {
          setDraft((prev) => ({
            ...prev,
            expiryReminder: {
              ...(prev.expiryReminder || DEFAULT_EXPIRY_REMINDER),
              [key]: val,
            },
          }));
          setDirty(true);
        };

        const samplePreviewMsg = (reminder.waTemplate || '')
          .replace(/\{nama\}/gi, 'Bpk. Ahmad Fauzi')
          .replace(/\{kode\}/gi, 'AHA111-7821-9923')
          .replace(/\{modul\}/gi, 'Transformasi Fungsi')
          .replace(/\{expired\}/gi, '31 Des 2026')
          .replace(/\{sisa_hari\}/gi, String(reminder.daysBefore || 14))
          .replace(/\{status_masa\}/gi, `Tersisa ${reminder.daysBefore || 14} hari`)
          .replace(
            /\{portal_url\}/gi,
            typeof window !== 'undefined' ? window.location.origin : 'https://aha-mathlab.com'
          );

        const handleRunRemindersNow = async () => {
          setIsTriggeringReminder(true);
          setReminderRunStatus(null);
          try {
            const gasUrl =
              window.localStorage.getItem('aha_gas_webapp_url')?.trim() || '';
            const mode = gasUrl && gasUrl.startsWith('http') ? 'gas' : 'demo';
            const res = await triggerAutoExpiryReminders(mode, gasUrl, {
              daysAhead: reminder.daysBefore || 14,
              sendEmail: reminder.sendEmail,
              sendWhatsapp: reminder.sendWhatsapp,
              forceResend: true,
            });
            if (res.success) {
              setReminderRunStatus({
                type: 'success',
                text: res.message || `Berhasil mengirim pengingat ke ${res.sent_count} lisensi.`,
              });
              onToast('success', res.message || 'Pengingat berhasil diproses.');
            } else {
              setReminderRunStatus({
                type: 'error',
                text: res.message || 'Gagal memproses pengingat.',
              });
              onToast('error', res.message || 'Gagal memproses pengingat.');
            }
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Terjadi kesalahan saat memproses pengingat.';
            setReminderRunStatus({ type: 'error', text: msg });
            onToast('error', msg);
          } finally {
            setIsTriggeringReminder(false);
          }
        };

        const handleSyncTriggerSchedule = async () => {
          setIsInstallingTrigger(true);
          try {
            const gasUrl =
              window.localStorage.getItem('aha_gas_webapp_url')?.trim() || '';
            const mode = gasUrl && gasUrl.startsWith('http') ? 'gas' : 'demo';
            const res = await installExpiryReminderTriggerRemote(
              mode,
              gasUrl,
              undefined,
              reminder.dailyScheduleHour || 8,
              reminder.enabled
            );
            if (res.success) {
              onToast('success', res.message);
            } else {
              onToast('error', res.message);
            }
          } catch (err) {
            onToast('error', err instanceof Error ? err.message : 'Gagal sinkron trigger harian.');
          } finally {
            setIsInstallingTrigger(false);
          }
        };

        const insertWaTag = (tag: string) => {
          setReminder('waTemplate', (reminder.waTemplate || '') + ' ' + tag);
        };

        const insertEmailTag = (tag: string) => {
          setReminder('emailBodyTemplate', (reminder.emailBodyTemplate || '') + ' ' + tag);
        };

        return (
          <div className="space-y-6">
            {/* Header Card & Status Utama */}
            <section className={cardClass}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                    <Bell className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Pengaturan Otomatis Pengingat Masa Aktif Lisensi
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/70">
                      Kirimkan pemberitahuan otomatis ke pemegang lisensi via WhatsApp dan Email menjelang masa aktif berakhir.
                    </p>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 transition-colors hover:border-emerald-300 dark:border-emerald-800/80 dark:bg-[#031A12]">
                  <span className="text-xs font-semibold text-slate-700 dark:text-emerald-100">
                    Sistem Pengingat:
                  </span>
                  <input
                    type="checkbox"
                    checked={reminder.enabled}
                    onChange={(e) => setReminder('enabled', e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-700"
                  />
                  <span
                    className={`text-xs font-bold ${
                      reminder.enabled
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {reminder.enabled ? 'Aktif' : 'Nonaktif'}
                  </span>
                </label>
              </div>

              {/* Jendela Hari Menjelang Kedaluwarsa */}
              <div className="mt-6 border-t border-slate-100 pt-5 dark:border-emerald-900/60">
                <label className="block text-xs font-bold text-slate-800 dark:text-emerald-100">
                  Jendela Hari Pengingat (H-N Hari Menjelang Kedaluwarsa)
                </label>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-emerald-200/70">
                  Lisensi yang tersisa &le; nilai hari ini akan diproses otomatis dan disorot di dashboard admin.
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {[3, 7, 14, 30].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setReminder('daysBefore', preset)}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                        reminder.daysBefore === preset
                          ? 'bg-emerald-800 text-white shadow-sm dark:bg-emerald-600'
                          : 'border border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-slate-50 dark:border-emerald-800/70 dark:bg-[#021A11] dark:text-emerald-200'
                      }`}
                    >
                      H-{preset} {preset === 14 ? '(Standar)' : preset === 3 ? '(Mendesak)' : ''}
                    </button>
                  ))}

                  <div className="flex items-center gap-1.5 pl-2">
                    <span className="text-xs text-slate-500 dark:text-emerald-200/70">Kustom:</span>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={reminder.daysBefore || 14}
                      onChange={(e) =>
                        setReminder('daysBefore', Math.max(1, Math.min(90, Number(e.target.value) || 14)))
                      }
                      className="w-18 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-center text-xs font-semibold text-slate-900 dark:border-emerald-800 dark:bg-[#031C13] dark:text-white"
                    />
                    <span className="text-xs text-slate-500 dark:text-emerald-200/70">hari</span>
                  </div>
                </div>
              </div>

              {/* Saluran Pengiriman Checkbox Bar */}
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition-colors hover:border-emerald-300 dark:border-emerald-800/70 dark:bg-[#031A12]">
                  <input
                    type="checkbox"
                    checked={reminder.sendEmail}
                    onChange={(e) => setReminder('sendEmail', e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Mail className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        Kirim via Email Resmi
                      </p>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-emerald-200/70">
                      Otomatis dikirim via Google Apps Script (MailApp) ke email klien yang terdaftar.
                    </p>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition-colors hover:border-emerald-300 dark:border-emerald-800/70 dark:bg-[#031A12]">
                  <input
                    type="checkbox"
                    checked={reminder.sendWhatsapp}
                    onChange={(e) => setReminder('sendWhatsapp', e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <MessageCircle className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        Kirim via WhatsApp
                      </p>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-emerald-200/70">
                      Kirim melalui tautan instan wa.me atau otomatis via gateway webhook (Fonnte/Wablas).
                    </p>
                  </div>
                </label>
              </div>
            </section>

            {/* Bagian Saluran WhatsApp */}
            <section className={cardClass}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Konfigurasi Pengingat WhatsApp
                  </h3>
                </div>
                <span className="text-[11px] font-medium text-slate-500 dark:text-emerald-200/60">
                  Mode: {reminder.waProviderMode}
                </span>
              </div>

              {/* Provider Selector */}
              <div className="mt-4">
                <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-200">
                  Mode Integrasi WhatsApp:
                </label>
                <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    {
                      id: 'manual_wa_me' as WhatsappProviderMode,
                      label: 'Tautan wa.me (Manual)',
                      desc: 'Buka chat WhatsApp resmi langsung dari tombol aksi tabel & modal lisensi.',
                    },
                    {
                      id: 'fonnte' as WhatsappProviderMode,
                      label: 'Fonnte Gateway',
                      desc: 'Kirim otomatis tanpa intervensi admin menggunakan API resmi Fonnte.',
                    },
                    {
                      id: 'wablas' as WhatsappProviderMode,
                      label: 'Wablas Gateway',
                      desc: 'Kirim otomatis berkala menggunakan API Gateway Wablas.',
                    },
                    {
                      id: 'custom_webhook' as WhatsappProviderMode,
                      label: 'Custom Webhook',
                      desc: 'Kirim payload JSON ke endpoint server atau webhook kustom Anda.',
                    },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setReminder('waProviderMode', p.id)}
                      className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all ${
                        reminder.waProviderMode === p.id
                          ? 'border-emerald-600 bg-emerald-50/80 shadow-sm dark:border-emerald-500 dark:bg-emerald-950/40'
                          : 'border-slate-200 bg-white hover:border-emerald-200 hover:bg-slate-50 dark:border-emerald-900/50 dark:bg-[#031C13]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {p.label}
                        </span>
                        {reminder.waProviderMode === p.id && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                        )}
                      </div>
                      <span className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-emerald-200/70">
                        {p.desc}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Webhook Settings if not manual */}
              {reminder.waProviderMode !== 'manual_wa_me' && (
                <div className="mt-5 space-y-4 rounded-xl border border-emerald-100 bg-emerald-50/40 p-4 dark:border-emerald-900/60 dark:bg-[#021A11]">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-200">
                      URL Endpoint Webhook / API
                    </label>
                    <input
                      type="url"
                      value={reminder.waWebhookUrl || ''}
                      onChange={(e) => setReminder('waWebhookUrl', e.target.value)}
                      placeholder="https://api.fonnte.com/send"
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-900 placeholder:text-slate-400 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-200">
                        API Token / Device Token
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowWaToken(!showWaToken)}
                        className="flex items-center gap-1 text-[11px] text-emerald-700 hover:underline dark:text-emerald-300"
                      >
                        {showWaToken ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        {showWaToken ? 'Sembunyikan' : 'Perlihatkan'}
                      </button>
                    </div>
                    <input
                      type={showWaToken ? 'text' : 'password'}
                      value={reminder.waApiToken || ''}
                      onChange={(e) => setReminder('waApiToken', e.target.value)}
                      placeholder="Masukkan Token API WhatsApp..."
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-900 placeholder:text-slate-400 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                    />
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-emerald-200/60">
                      Token disimpan aman pada sheet Pengaturan admin dan tidak pernah dikirim ke pengunjung publik.
                    </p>
                  </div>

                  {reminder.waProviderMode === 'custom_webhook' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-200">
                        Header HTTP Tambahan (JSON, Opsional)
                      </label>
                      <textarea
                        rows={2}
                        value={reminder.waCustomHeadersJson || ''}
                        onChange={(e) => setReminder('waCustomHeadersJson', e.target.value)}
                        placeholder='{"X-Custom-Auth": "secret_key"}'
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-900 placeholder:text-slate-400 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Template WhatsApp */}
              <div className="mt-5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-800 dark:text-emerald-100">
                    Template Pesan WhatsApp
                  </label>
                  <button
                    type="button"
                    onClick={() => setReminder('waTemplate', DEFAULT_EXPIRY_REMINDER.waTemplate)}
                    className="text-[11px] text-emerald-700 hover:underline dark:text-emerald-300"
                  >
                    Reset Template Default
                  </button>
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="self-center text-[11px] text-slate-500 dark:text-emerald-200/60">
                    Sisipkan Variabel:
                  </span>
                  {[
                    { label: '+ {nama}', tag: '{nama}' },
                    { label: '+ {kode}', tag: '{kode}' },
                    { label: '+ {modul}', tag: '{modul}' },
                    { label: '+ {expired}', tag: '{expired}' },
                    { label: '+ {sisa_hari}', tag: '{sisa_hari}' },
                    { label: '+ {portal_url}', tag: '{portal_url}' },
                  ].map((v) => (
                    <button
                      key={v.tag}
                      type="button"
                      onClick={() => insertWaTag(v.tag)}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-mono text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-800 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-200"
                    >
                      {v.label}
                    </button>
                  ))}
                </div>

                <textarea
                  rows={5}
                  value={reminder.waTemplate || ''}
                  onChange={(e) => setReminder('waTemplate', e.target.value)}
                  className="mt-2.5 w-full rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                />

                {/* Live Preview WhatsApp Bubble */}
                <div className="mt-3 rounded-xl border border-slate-200 bg-[#E5DDD5] p-3.5 dark:border-emerald-900/60 dark:bg-[#0B141A]">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Pratinjau Pesan yang Diterima Pelanggan:</span>
                  </div>
                  <div className="mt-2 max-w-lg rounded-2xl rounded-tl-sm bg-white p-3.5 text-xs leading-relaxed text-slate-900 shadow-sm dark:bg-[#1F2C34] dark:text-white">
                    <p className="whitespace-pre-wrap">{samplePreviewMsg}</p>
                    <div className="mt-2 text-right text-[10px] text-slate-400">
                      10:45 ✓✓
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Bagian Saluran Email */}
            <section className={cardClass}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Konfigurasi Template Email Otomatis
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReminder('emailSubjectTemplate', DEFAULT_EXPIRY_REMINDER.emailSubjectTemplate);
                    setReminder('emailBodyTemplate', DEFAULT_EXPIRY_REMINDER.emailBodyTemplate);
                  }}
                  className="text-[11px] text-emerald-700 hover:underline dark:text-emerald-300"
                >
                  Reset Template Email
                </button>
              </div>

              <div className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-200">
                    Subjek Email
                  </label>
                  <input
                    type="text"
                    value={reminder.emailSubjectTemplate || ''}
                    onChange={(e) => setReminder('emailSubjectTemplate', e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-200">
                      Isi Pesan Email (Body Text)
                    </label>
                    <div className="flex flex-wrap gap-1">
                      {[
                        { label: '+ {nama}', tag: '{nama}' },
                        { label: '+ {kode}', tag: '{kode}' },
                        { label: '+ {modul}', tag: '{modul}' },
                        { label: '+ {expired}', tag: '{expired}' },
                        { label: '+ {sisa_hari}', tag: '{sisa_hari}' },
                        { label: '+ {portal_url}', tag: '{portal_url}' },
                      ].map((v) => (
                        <button
                          key={v.tag}
                          type="button"
                          onClick={() => insertEmailTag(v.tag)}
                          className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-mono text-slate-600 hover:bg-emerald-50 hover:text-emerald-800 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-200"
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    rows={6}
                    value={reminder.emailBodyTemplate || ''}
                    onChange={(e) => setReminder('emailBodyTemplate', e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                  />
                </div>
              </div>
            </section>

            {/* Bagian Jadwal Harian & Tombol Uji Langsung */}
            <section className={cardClass}>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Jadwal Otomatis Harian &amp; Eksekusi Langsung
                </h3>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/70">
                Pemicu server Apps Script akan memeriksa seluruh lisensi aktif setiap hari pada jam yang ditentukan dan mengirimkan pengingat jika masa aktif memenuhi ambang batas H-{reminder.daysBefore || 14}.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-emerald-800/70 dark:bg-[#031A12]">
                  <label className="block text-xs font-bold text-slate-800 dark:text-white">
                    Jam Eksekusi Harian (WIB)
                  </label>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-emerald-200/70">
                    Jadwal pengiriman otomatis harian oleh Google Apps Script.
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <select
                      value={reminder.dailyScheduleHour ?? 8}
                      onChange={(e) => setReminder('dailyScheduleHour', Number(e.target.value))}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 dark:border-emerald-800 dark:bg-[#021A11] dark:text-white"
                    >
                      {[6, 7, 8, 9, 10, 11, 13, 14, 15, 17, 19, 20].map((h) => (
                        <option key={h} value={h}>
                          Pukul {String(h).padStart(2, '0')}:00 WIB
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={isInstallingTrigger}
                      onClick={handleSyncTriggerSchedule}
                      className="flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${isInstallingTrigger ? 'animate-spin' : ''}`}
                      />
                      <span>{isInstallingTrigger ? 'Mendaftarkan...' : 'Aktifkan Jadwal Server'}</span>
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-emerald-800/70 dark:bg-[#031A12]">
                  <label className="block text-xs font-bold text-slate-800 dark:text-white">
                    Jalankan Pengingat Sekarang (Tes Manual)
                  </label>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-emerald-200/70">
                    Pindai seluruh lisensi aktif dengan sisa waktu &le; H-{reminder.daysBefore || 14} dan kirimkan pengingat seketika.
                  </p>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isTriggeringReminder}
                      onClick={handleRunRemindersNow}
                      className="flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-600 disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                    >
                      <Play
                        className={`h-3.5 w-3.5 ${isTriggeringReminder ? 'animate-spin' : ''}`}
                      />
                      <span>{isTriggeringReminder ? 'Sedang Memproses...' : 'Jalankan Pengingat Sekarang'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {reminderRunStatus && (
                <div
                  className={`mt-4 flex items-center gap-2 rounded-xl p-3 text-xs ${
                    reminderRunStatus.type === 'success'
                      ? 'border border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100'
                      : 'border border-red-200 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-100'
                  }`}
                >
                  {reminderRunStatus.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                  )}
                  <span>{reminderRunStatus.text}</span>
                </div>
              )}
            </section>
          </div>
        );
      })()}
    </form>
  );
};
