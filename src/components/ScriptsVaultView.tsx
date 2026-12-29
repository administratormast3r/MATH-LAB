import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  CloudUpload,
  Code2,
  CornerDownRight,
  Download,
  Eye,
  FileSpreadsheet,
  FolderOpen,
  Layers,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  buildCatalogSheetEntries,
  downloadCatalogSheetBas,
  downloadCatalogSheetVbsBuilder,
  downloadCatalogSheetXlsm,
  type CatalogSheetEntry,
  type LicenseWorkbookMeta,
} from '../data/catalogSheetGenerator';
import { MODULE_CATALOG_GROUPS } from '../data/productCatalog';
import { formatDateTimeIndo } from '../services/dateFormat';
import { APP_VERSION } from '../data/versionHistory';
import { useSiteConfig } from '../services/siteConfig';
import {
  deleteCustomModuleWorkbook,
  listCustomModuleWorkbookMetas,
  subscribeCustomModuleWorkbooks,
  type CustomModuleWorkbookMeta,
} from '../services/customModuleTemplates';
import {
  deleteAppliedVba,
  hydrateAppliedVbaCache,
  listAppliedVbaRecords,
  pullAppliedVbaManifestFromSheets,
  subscribeAppliedVba,
  syncAppliedVbaManifestToSheets,
  type AppliedVbaRecord,
} from '../services/appliedVbaStore';
import { CustomExcelLabUploader } from './CustomExcelLabUploader';
import { ExcelPreviewModal } from './ExcelPreviewModal';
import { enqueueSyncTask } from '../services/localIndexedDb';

interface ScriptsVaultViewProps {
  gasUrl: string;
  canDownloadSheets?: boolean;
  currentUserInfo?: {
    name?: string;
    username?: string;
    role?: string;
  };
}

export const ScriptsVaultView: React.FC<ScriptsVaultViewProps> = ({
  gasUrl,
  canDownloadSheets = true,
  currentUserInfo,
}) => {
  const [vaultTab, setVaultTab] = useState<'sheets4' | 'custom_upload'>('sheets4');
  const siteConfig = useSiteConfig();

  const workbookMeta: LicenseWorkbookMeta = useMemo(
    () => ({
      clientName:
        (currentUserInfo?.name || currentUserInfo?.username || '').trim() ||
        'Administrator AHA MATH LAB',
      userRole: (currentUserInfo?.role || '').trim(),
      expiredDate: 'Sesuai Lisensi (1 Tahun / Custom)',
      adminPassword: siteConfig.excelAdminPassword,
    }),
    [currentUserInfo, siteConfig.excelAdminPassword]
  );

  const liveGroups = useMemo(
    () =>
      Array.isArray(siteConfig.catalogGroups) && siteConfig.catalogGroups.length > 0
        ? siteConfig.catalogGroups
        : MODULE_CATALOG_GROUPS,
    [siteConfig.catalogGroups]
  );

  const prefixConfig = useMemo(
    () => ({
      groupPrefixes: siteConfig.groupPrefixes || {},
      moduleSegmentPrefixes: siteConfig.moduleSegmentPrefixes || {},
      subTopicPrefixes: siteConfig.subTopicPrefixes || {},
      modulePrefixes: siteConfig.modulePrefixes || {},
    }),
    [
      siteConfig.groupPrefixes,
      siteConfig.moduleSegmentPrefixes,
      siteConfig.subTopicPrefixes,
      siteConfig.modulePrefixes,
    ]
  );

  const allEntries = useMemo(
    () => buildCatalogSheetEntries(liveGroups, prefixConfig),
    [liveGroups, prefixConfig]
  );

  // Hanya item level 'module' (Modul Induk) yang dapat diunduh / dikonversi menjadi Excel VBA
  const moduleEntries = useMemo(
    () => allEntries.filter((entry) => entry.level === 'module'),
    [allEntries]
  );

  // Item level 'subtopic' (Sub Judul) hanya sebagai rincian materi di bawah Modul Induk
  const subTopicEntries = useMemo(
    () => allEntries.filter((entry) => entry.level === 'subtopic'),
    [allEntries]
  );

  const [selectedGroupId, setSelectedGroupId] = useState<string>('geo-lab');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({});
  const [downloadingXlsmId, setDownloadingXlsmId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string>('');
  const [customNotice, setCustomNotice] = useState<string>('');
  const [customWorkbookMetas, setCustomWorkbookMetas] = useState<CustomModuleWorkbookMeta[]>([]);
  const [appliedVbaRecords, setAppliedVbaRecords] = useState<AppliedVbaRecord[]>([]);
  const [syncingVba, setSyncingVba] = useState(false);
  const [remoteManifestCount, setRemoteManifestCount] = useState<number | null>(null);
  const [previewTarget, setPreviewTarget] = useState<{
    modEntry: CatalogSheetEntry;
    subEntries: CatalogSheetEntry[];
  } | null>(null);

  const handleDeleteCustomWorkbook = async (moduleId: string, moduleName: string) => {
    setDownloadError('');
    await deleteCustomModuleWorkbook(moduleId);
    setCustomNotice(
      `Hasil upload template untuk "${moduleName}" telah dihapus. Modul otomatis kembali ke Excel default.`
    );
  };

  useEffect(() => {
    const refresh = () => {
      void listCustomModuleWorkbookMetas().then(setCustomWorkbookMetas);
    };
    refresh();
    return subscribeCustomModuleWorkbooks(refresh);
  }, []);

  useEffect(() => {
    let active = true;
    void hydrateAppliedVbaCache().then((rows) => {
      if (active) setAppliedVbaRecords(rows);
    });
    const refreshVba = () => {
      setAppliedVbaRecords(listAppliedVbaRecords());
    };
    const unsubscribe = subscribeAppliedVba(refreshVba);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!gasUrl.trim()) return;
    let active = true;
    void pullAppliedVbaManifestFromSheets(gasUrl).then((res) => {
      if (active && res.success) {
        setRemoteManifestCount(res.remoteItems.length);
      }
    });
    return () => {
      active = false;
    };
  }, [gasUrl]);

  const customWorkbookMap = useMemo(() => {
    const m = new Map<string, CustomModuleWorkbookMeta>();
    for (const item of customWorkbookMetas) m.set(item.moduleId, item);
    return m;
  }, [customWorkbookMetas]);

  const appliedVbaMap = useMemo(() => {
    const m = new Map<string, AppliedVbaRecord>();
    for (const item of appliedVbaRecords) m.set(item.moduleId, item);
    return m;
  }, [appliedVbaRecords]);

  const handleSyncVbaToSheets = async () => {
    setDownloadError('');
    setSyncingVba(true);
    try {
      const res = await syncAppliedVbaManifestToSheets(gasUrl);
      if (res.success) {
        setRemoteManifestCount(res.syncedCount);
        setCustomNotice(
          `${res.syncedCount} manifest VBA tersimpan di IndexedDB berhasil disinkronkan ke Google Sheets.`
        );
      } else {
        setDownloadError(res.message);
      }
    } finally {
      setSyncingVba(false);
    }
  };

  const handleGenerateAndApplyVba = async (
    modEntry: CatalogSheetEntry,
    subEntries: CatalogSheetEntry[],
    customSheetNames?: string[]
  ) => {
    setDownloadError('');
    const record = downloadCatalogSheetBas(
      modEntry,
      gasUrl,
      workbookMeta,
      subEntries,
      customSheetNames
    );
    let syncSuffix = ' Disimpan di IndexedDB lokal.';
    if (gasUrl.trim()) {
      const syncRes = await syncAppliedVbaManifestToSheets(gasUrl);
      if (syncRes.success) {
        setRemoteManifestCount(syncRes.syncedCount);
        syncSuffix = ' Disimpan di IndexedDB & tersinkron ke Google Sheets.';
      } else {
        enqueueSyncTask('sync_vba_manifest', 'sync_vba_manifest');
        syncSuffix = ' Disimpan di IndexedDB & diantrekan untuk sinkronisasi otomatis ke Google Sheets.';
      }
    }
    setCustomNotice(
      `Kode VBA terbaru untuk "${modEntry.moduleName}" (${record.subTabCount} Sub Judul, ${APP_VERSION}) berhasil diunduh (.bas) dan langsung diterapkan ke file Excel (.xlsm / .vbs).${syncSuffix}`
    );
  };

  const handleResetAppliedVba = (moduleId: string, moduleName: string) => {
    deleteAppliedVba(moduleId);
    setCustomNotice(
      `Kode VBA tersimpan untuk "${moduleName}" direset ke pembuatan otomatis terbaru saat Excel diunduh.`
    );
  };

  const handleDownloadModuleXlsm = async (
    modEntry: CatalogSheetEntry,
    subEntries: CatalogSheetEntry[],
    adminDirectMode = false
  ) => {
    setDownloadError('');
    setDownloadingXlsmId(adminDirectMode ? `${modEntry.id}__admin` : modEntry.id);
    try {
      await downloadCatalogSheetXlsm(
        modEntry,
        gasUrl,
        adminDirectMode ? { ...workbookMeta, adminDirectMode: true } : workbookMeta,
        subEntries
      );
    } catch (err) {
      setDownloadError(
        err instanceof Error
          ? `Gagal membuat file .xlsm: ${err.message}`
          : 'Gagal membuat file Excel .xlsm.'
      );
    } finally {
      setDownloadingXlsmId(null);
    }
  };

  const activeGroup = useMemo(
    () => liveGroups.find((g) => g.id === selectedGroupId) || liveGroups[0],
    [liveGroups, selectedGroupId]
  );

  // Susun struktur Kategori -> Modul Induk (convertible) -> Sub Judul (non-convertible)
  const structuredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (activeGroup.categories || [])
      .filter((cat) => selectedCategoryId === 'all' || cat.id === selectedCategoryId)
      .map((cat) => {
        const modules = (cat.modules || [])
          .map((mod) => {
            const modEntry =
              moduleEntries.find(
                (entry) =>
                  entry.groupId === activeGroup.id &&
                  entry.categoryId === cat.id &&
                  entry.id === mod.id
              ) || null;

            const modSubEntries = subTopicEntries.filter(
              (entry) =>
                entry.groupId === activeGroup.id &&
                entry.categoryId === cat.id &&
                entry.id.startsWith(`${mod.id}__`)
            );

            if (!modEntry) return null;

            if (!q) {
              return { mod, modEntry, subEntries: modSubEntries };
            }

            const modMatches =
              cat.name.toLowerCase().includes(q) ||
              mod.name.toLowerCase().includes(q) ||
              mod.summary.toLowerCase().includes(q) ||
              modEntry.canonicalName.toLowerCase().includes(q) ||
              modEntry.excelTabName.toLowerCase().includes(q);

            if (modMatches) {
              return { mod, modEntry, subEntries: modSubEntries };
            }

            const matchedSubs = modSubEntries.filter(
              (entry) =>
                (entry.subTopicLabel || '').toLowerCase().includes(q) ||
                entry.canonicalName.toLowerCase().includes(q) ||
                entry.excelTabName.toLowerCase().includes(q)
            );

            if (matchedSubs.length > 0) {
              return { mod, modEntry, subEntries: matchedSubs };
            }

            return null;
          })
          .filter(
            (
              item
            ): item is {
              mod: (typeof activeGroup.categories)[number]['modules'][number];
              modEntry: CatalogSheetEntry;
              subEntries: CatalogSheetEntry[];
            } => item !== null
          );

        return { category: cat, modules };
      })
      .filter((block) => block.modules.length > 0);
  }, [activeGroup, selectedCategoryId, searchQuery, moduleEntries, subTopicEntries]);

  const handleToggleModuleCollapse = (moduleId: string) => {
    setCollapsedModules((prev) => ({
      ...prev,
      [moduleId]: !prev[moduleId],
    }));
  };

  const visibleModuleIds = useMemo(
    () =>
      structuredCategories.flatMap((block) =>
        block.modules.map((item) => item.mod.id)
      ),
    [structuredCategories]
  );

  const allVisibleCollapsed = useMemo(
    () =>
      visibleModuleIds.length > 0 &&
      visibleModuleIds.every((id) => Boolean(collapsedModules[id])),
    [visibleModuleIds, collapsedModules]
  );

  const handleToggleAllModules = () => {
    const nextState = !allVisibleCollapsed;
    setCollapsedModules((prev) => {
      const updated = { ...prev };
      for (const id of visibleModuleIds) {
        updated[id] = nextState;
      }
      return updated;
    });
  };

  return (
    <section className="space-y-6">
      {/* Sub-Navigasi Menu Modul Lab */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200/90 bg-white/95 p-2 backdrop-blur-md dark:border-emerald-800/80 dark:bg-[#062117]/95">
        <button
          type="button"
          onClick={() => setVaultTab('sheets4')}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            vaultTab === 'sheets4'
              ? 'bg-[#064E3B] text-white shadow-xs'
              : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:bg-[#092C1F] dark:text-emerald-200 dark:hover:bg-emerald-900'
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" />
          <span>Katalog 4 Lab (Modul Induk → Excel VBA)</span>
        </button>

        <button
          type="button"
          onClick={() => setVaultTab('custom_upload')}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            vaultTab === 'custom_upload'
              ? 'bg-[#064E3B] text-white shadow-xs'
              : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:bg-[#092C1F] dark:text-emerald-200 dark:hover:bg-emerald-900'
          }`}
        >
          <Wand2 className="h-4 w-4 text-amber-400" />
          <span>Upload Excel Anda &amp; Terapkan VBA</span>
        </button>
      </div>

      {!canDownloadSheets && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-700/80 dark:bg-amber-950/40 dark:text-amber-100">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
          <div>
            <p className="font-bold">Akses Download Sheet &amp; VBA Dibatasi</p>
            <p className="mt-0.5 opacity-90">
              Role akun Anda saat ini hanya dapat melihat struktur modul dan sub judul. Hubungi Super Admin untuk mengaktifkan izin{' '}
              <strong>Download Sheet &amp; VBA Modul</strong> pada menu Pengguna &amp; Hak Akses.
            </p>
          </div>
        </div>
      )}

      {customNotice && vaultTab === 'sheets4' && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-950 dark:border-emerald-700/80 dark:bg-emerald-950/50 dark:text-emerald-100">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <p className="font-semibold">{customNotice}</p>
          </div>
          <button
            type="button"
            onClick={() => setCustomNotice('')}
            className="shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
          >
            Tutup
          </button>
        </div>
      )}

      {/* TAB 1: KATALOG 4 LAB (HIERARKI MODUL INDUK -> SUB JUDUL) */}
      {vaultTab === 'sheets4' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-emerald-200/90 bg-white/95 p-5 backdrop-blur-md sm:p-6 dark:border-emerald-800/80 dark:bg-[#062117]/95">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-emerald-100 pb-4 dark:border-emerald-900/70">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Struktur Modul Induk &amp; Sub Judul + Konversi Excel VBA</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {APP_VERSION}
                  </span>
                </div>
                <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  Generator Excel VBA per Modul Induk (GEO, MATRIX, STAT, QUIZ LAB)
                </h2>
                <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-600 dark:text-emerald-200/75">
                  Hanya <strong>Modul Induk</strong> yang memiliki tombol{' '}
                  <strong>Generator Excel VBA</strong> untuk membangkitkan workbook Excel <code>.xlsm</code> berproteksi lisensi lengkap dengan Dashboard interaktif dan seluruh sheet kosong <strong>Sub Judul</strong>.
                </p>
              </div>
              <div className="flex flex-col items-start gap-2 sm:items-end">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-left text-xs text-emerald-950 sm:text-right dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-100">
                  <p className="font-mono font-bold tabular-nums">
                    {moduleEntries.length} Modul Induk · {subTopicEntries.length} Sub Judul
                  </p>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300/80">
                    {appliedVbaRecords.length} VBA IndexedDB
                    {remoteManifestCount !== null ? ` · ${remoteManifestCount} di Sheets` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!canDownloadSheets || syncingVba || !gasUrl.trim()}
                  onClick={() => void handleSyncVbaToSheets()}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-sky-600/80 bg-sky-50 px-3 py-1.5 text-[11px] font-semibold text-sky-950 transition-colors hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-sky-700 dark:bg-sky-950/60 dark:text-sky-100 dark:hover:bg-sky-900/60 whitespace-nowrap"
                  title="Sinkronkan daftar versi kode VBA dari IndexedDB ke Google Sheets agar konsisten di semua perangkat admin"
                >
                  {syncingVba ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-sky-700 dark:text-sky-300" />
                  ) : (
                    <CloudUpload className="h-3.5 w-3.5 text-sky-700 dark:text-sky-300" />
                  )}
                  <span>{syncingVba ? 'Menyinkronkan...' : 'Sinkron VBA ke Sheets'}</span>
                </button>
              </div>
            </div>

            {/* Pilihan Lab Utama */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {liveGroups.map((group) => {
                const selected = activeGroup.id === group.id;
                const modCount = moduleEntries.filter((e) => e.groupId === group.id).length;
                const subCount = subTopicEntries.filter((e) => e.groupId === group.id).length;
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => {
                      setSelectedGroupId(group.id);
                      setSelectedCategoryId('all');
                    }}
                    className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                      selected
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-950 shadow-xs dark:border-emerald-400 dark:bg-emerald-900/50 dark:text-white'
                        : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-emerald-300 hover:bg-white dark:border-emerald-800/70 dark:bg-[#031A12] dark:text-emerald-100/80'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-extrabold">
                        <FolderOpen className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                        <span>{group.shortTitle}</span>
                      </span>
                      <span className="font-mono text-[11px] font-bold tabular-nums text-slate-600 dark:text-emerald-200">
                        {modCount} modul
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-[10px] tabular-nums text-slate-500 dark:text-emerald-200/60">
                      {modCount} Modul Induk · {subCount} Sub Judul
                    </p>
                    <p
                      className={`mt-1.5 text-[11px] font-bold ${
                        group.status === 'available'
                          ? 'text-emerald-800 dark:text-emerald-300'
                          : 'text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {group.status === 'available' ? 'Ada Modul Siap' : 'Dalam Proses Pengembangan'}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Filter Kategori, Pencarian & Kontrol Minimize Semua */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#031A12]">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId('all')}
                  className={`min-h-[34px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    selectedCategoryId === 'all'
                      ? 'bg-[#064E3B] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/80 dark:hover:text-white'
                  }`}
                >
                  Semua ({activeGroup.shortTitle})
                </button>
                {activeGroup.categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`min-h-[34px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      selectedCategoryId === cat.id
                        ? 'bg-[#064E3B] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/80 dark:hover:text-white'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                <div className="relative flex-1 sm:w-64 sm:flex-initial">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari modul induk atau sub judul..."
                    className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                  />
                </div>
                {visibleModuleIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleToggleAllModules}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-200 dark:hover:bg-emerald-900/50 whitespace-nowrap shrink-0"
                  >
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-150 ${
                        allVisibleCollapsed ? '' : 'rotate-180'
                      }`}
                    />
                    <span>{allVisibleCollapsed ? 'Buka Semua' : 'Minimize Semua'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Daftar Hierarkis Kategori -> Modul Induk -> Sub Judul */}
            <div className="mt-5 space-y-6">
              {structuredCategories.length === 0 ? (
                <div className="rounded-xl border border-slate-200 px-4 py-10 text-center text-xs text-slate-500 dark:border-emerald-800 dark:text-emerald-200/70">
                  Tidak ada modul atau sub judul yang cocok dengan pencarian Anda.
                </div>
              ) : (
                structuredCategories.map(({ category, modules }) => {
                  const categorySubCount = modules.reduce(
                    (sum, item) => sum + item.subEntries.length,
                    0
                  );
                  return (
                    <div key={category.id} className="space-y-3">
                      {/* Header Kategori */}
                      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-2 dark:border-emerald-800/80">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {activeGroup.shortTitle} / {category.name}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-emerald-200/70">
                            {category.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-slate-600 dark:text-emerald-200/80">
                          <span>{modules.length} Modul Induk</span>
                          <span aria-hidden="true">·</span>
                          <span>{categorySubCount} Sub Judul</span>
                        </div>
                      </div>

                      {/* Daftar Modul Induk dalam Kategori */}
                      <div className="space-y-4">
                        {modules.map(({ mod, modEntry, subEntries }, modIndex) => {
                          const modNumber = String(modIndex + 1).padStart(2, '0');
                          const isCollapsed = Boolean(collapsedModules[mod.id]);
                          return (
                            <div
                              key={mod.id}
                              className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-emerald-800/80 dark:bg-[#062117]/80"
                            >
                              {/* BAGIAN MODUL INDUK: Info + Minimize di kanan + Tombol Generator VBA .XLSM di bawahnya */}
                              <div
                                className={`bg-slate-50/90 px-4 py-4 sm:px-5 dark:bg-[#031A12] ${
                                  isCollapsed ? '' : 'border-b border-slate-200 dark:border-emerald-800/70'
                                }`}
                              >
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-emerald-200/75">
                                      <span className="inline-flex items-center gap-1 font-bold text-emerald-900 dark:text-emerald-300">
                                        <Layers className="h-3.5 w-3.5" />
                                        <span>Modul Induk {modNumber}</span>
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span
                                        className={`font-bold ${
                                          mod.status === 'available'
                                            ? 'text-emerald-700 dark:text-emerald-300'
                                            : 'text-amber-700 dark:text-amber-300'
                                        }`}
                                      >
                                        {mod.status === 'available'
                                          ? 'Siap Digenerate ke .XLSM'
                                          : 'Dalam Proses Pengembangan'}
                                      </span>
                                    </div>

                                    <h4 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                                      {mod.name}
                                    </h4>
                                    <p className="mt-0.5 text-xs text-slate-600 dark:text-emerald-200/70">
                                      {mod.summary}
                                    </p>

                                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-slate-600 dark:text-emerald-200/75">
                                      <span className="font-semibold text-emerald-900 dark:text-emerald-200">
                                        {modEntry.canonicalName}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span>
                                        Tab Excel: {modEntry.excelTabName} ({modEntry.excelTabName.length}/31)
                                      </span>
                                    </div>
                                    {customWorkbookMap.get(modEntry.id) && (
                                      <div className="mt-2 inline-flex flex-wrap items-center gap-2 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-200">
                                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                                        <span>
                                          Isi Excel Kustom Aktif:{' '}
                                          <code className="font-mono">
                                            {customWorkbookMap.get(modEntry.id)!.fileName}
                                          </code>{' '}
                                          ({customWorkbookMap.get(modEntry.id)!.selectedSheets.length} sheet)
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => setVaultTab('custom_upload')}
                                          className="underline hover:text-emerald-700 dark:hover:text-emerald-100"
                                        >
                                          Kelola
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleDeleteCustomWorkbook(modEntry.id, mod.name)
                                          }
                                          title="Hapus hasil upload dan otomatis kembalikan ke Excel default"
                                          className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-700 hover:bg-red-100 dark:border-red-900/70 dark:bg-red-950/60 dark:text-red-300"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                          <span>Hapus (Kembali Default)</span>
                                        </button>
                                      </div>
                                    )}
                                    {appliedVbaMap.get(modEntry.id) && (() => {
                                      const rec = appliedVbaMap.get(modEntry.id)!;
                                      return (
                                        <div className="mt-2 inline-flex flex-wrap items-center gap-2 rounded-md border border-sky-300 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-950 dark:border-sky-700/80 dark:bg-sky-950/60 dark:text-sky-100">
                                          <Code2 className="h-3.5 w-3.5 shrink-0 text-sky-700 dark:text-sky-300" />
                                          <span>
                                            VBA Diterapkan ({rec.appVersion} · {rec.subTabCount} Sub Judul ·{' '}
                                            {formatDateTimeIndo(rec.appliedAt)})
                                          </span>
                                          <span
                                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                              rec.syncedToSheets
                                                ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/70 dark:text-emerald-200'
                                                : 'bg-amber-100 text-amber-900 dark:bg-amber-900/70 dark:text-amber-200'
                                            }`}
                                          >
                                            {rec.syncedToSheets ? 'Tersinkron Sheets' : 'IndexedDB Lokal'}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleResetAppliedVba(modEntry.id, mod.name)
                                            }
                                            title="Reset ke VBA otomatis terbaru saat download"
                                            className="rounded border border-sky-300 bg-white px-1.5 py-0.5 text-[10px] font-bold text-sky-800 hover:bg-sky-100 dark:border-sky-700 dark:bg-sky-900/60 dark:text-sky-100"
                                          >
                                            Reset
                                          </button>
                                        </div>
                                      );
                                    })()}
                                  </div>

                                  <div className="flex shrink-0 items-center gap-3 self-start">
                                    <div className="text-left sm:text-right">
                                      <p className="font-mono text-xs font-bold tabular-nums text-slate-800 dark:text-emerald-100">
                                        {subEntries.length} Sub Judul
                                      </p>
                                      <p className="text-[11px] text-emerald-700 dark:text-emerald-300/80">
                                        Tergabung di Generator .XLSM
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      aria-expanded={!isCollapsed}
                                      onClick={() => handleToggleModuleCollapse(mod.id)}
                                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-emerald-700 dark:bg-[#062117] dark:text-emerald-200 dark:hover:bg-emerald-900/60 whitespace-nowrap shrink-0"
                                    >
                                      <span>{isCollapsed ? 'Buka' : 'Minimize'}</span>
                                      <ChevronDown
                                        className={`h-3.5 w-3.5 transition-transform duration-150 ${
                                          isCollapsed ? '' : 'rotate-180'
                                        }`}
                                      />
                                    </button>
                                  </div>
                                </div>

                                {/* Tombol Download .XLSM, Excel Mode Admin (.XLSM) & Generator Excel VBA di Bawah Modul Induk */}
                                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-3 dark:border-emerald-800/60">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewTarget({ modEntry, subEntries })}
                                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-emerald-700/80 bg-white px-3.5 py-1.5 text-xs font-semibold text-emerald-950 transition-colors hover:bg-emerald-50 dark:border-emerald-600/80 dark:bg-[#062117] dark:text-emerald-100 dark:hover:bg-emerald-900/60 whitespace-nowrap"
                                    title="Lihat pratinjau langsung tampilan Dashboard dan tab Sub Judul Excel sebelum mengunduh"
                                  >
                                    <Eye className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                                    <span>Pratinjau Excel</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!canDownloadSheets || downloadingXlsmId !== null}
                                    onClick={() =>
                                      void handleDownloadModuleXlsm(modEntry, subEntries, false)
                                    }
                                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg bg-[#064E3B] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                                  >
                                    {downloadingXlsmId === modEntry.id ? (
                                      <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-emerald-200" />
                                    ) : (
                                      <Download className="h-3.5 w-3.5 shrink-0 text-emerald-200" />
                                    )}
                                    <span>
                                      {downloadingXlsmId === modEntry.id
                                        ? 'Membuat .XLSM...'
                                        : 'Download Excel (.xlsm)'}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!canDownloadSheets || downloadingXlsmId !== null}
                                    onClick={() =>
                                      void handleDownloadModuleXlsm(modEntry, subEntries, true)
                                    }
                                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                                    title="Langsung membuka workbook dalam Mode Admin penuh tanpa password (tetap memakai VBA)"
                                  >
                                    {downloadingXlsmId === `${modEntry.id}__admin` ? (
                                      <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-amber-100" />
                                    ) : (
                                      <Shield className="h-3.5 w-3.5 shrink-0 text-amber-100" />
                                    )}
                                    <span>
                                      {downloadingXlsmId === `${modEntry.id}__admin`
                                        ? 'Membuat Admin .XLSM...'
                                        : 'Excel Mode Admin (.xlsm)'}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!canDownloadSheets}
                                    onClick={() =>
                                      downloadCatalogSheetVbsBuilder(
                                        modEntry,
                                        gasUrl,
                                        workbookMeta,
                                        subEntries,
                                        customWorkbookMap.get(modEntry.id)?.selectedSheets
                                      )
                                    }
                                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-emerald-700 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-950 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-emerald-700 dark:bg-[#062117] dark:text-emerald-200 dark:hover:bg-emerald-900/60 whitespace-nowrap"
                                  >
                                    <Wand2 className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-300" />
                                    <span>Generator Excel VBA</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!canDownloadSheets}
                                    onClick={() =>
                                      void handleGenerateAndApplyVba(
                                        modEntry,
                                        subEntries,
                                        customWorkbookMap.get(modEntry.id)?.selectedSheets
                                      )
                                    }
                                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border border-sky-600 bg-sky-50 px-3.5 py-1.5 text-xs font-semibold text-sky-950 transition-colors hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-sky-600/80 dark:bg-sky-950/60 dark:text-sky-100 dark:hover:bg-sky-900/60 whitespace-nowrap"
                                    title="Unduh kode VBA terbaru (.bas) sekaligus menerapkannya ke file Excel (.xlsm / .vbs) yang akan diunduh & dikirim"
                                  >
                                    <Code2 className="h-3.5 w-3.5 shrink-0 text-sky-700 dark:text-sky-300" />
                                    <span>Generate Code VBA (.bas)</span>
                                  </button>
                                  <span className="text-[11px] text-slate-500 dark:text-emerald-200/65">
                                    <strong>Generator Excel VBA</strong> membangun file <code>.xlsm</code> baru otomatis di Windows (termasuk UserForm &amp; unblock makro), sedangkan <strong>Generate Code VBA (.bas)</strong> mengunduh kode VBA terbaru sekaligus menerapkannya langsung ke file Excel yang akan diunduh &amp; dikirim ke pembeli.
                                  </span>
                                </div>
                                {downloadError && downloadingXlsmId === null && (
                                  <p className="mt-2 text-xs font-medium text-rose-700 dark:text-rose-300">
                                    {downloadError}
                                  </p>
                                )}
                              </div>

                              {/* DAFTAR SUB JUDUL DI DALAM MODUL INDUK (Tidak bisa diunduh satuan) */}
                              {!isCollapsed &&
                                (subEntries.length === 0 ? (
                                  <div className="px-4 py-3.5 text-xs text-slate-500 sm:pl-9 sm:pr-5 dark:text-emerald-200/70">
                                    Modul ini belum memiliki Sub Judul. Klik tombol <strong>Generator Excel VBA</strong> di atas untuk membuat workbook Excel-nya.
                                  </div>
                                ) : (
                                  <div className="divide-y divide-slate-200/80 dark:divide-emerald-800/60">
                                    {subEntries.map((entry, subIdx) => {
                                      const subNum = String(subIdx + 1).padStart(2, '0');
                                      return (
                                        <div
                                          key={entry.id}
                                          className="bg-white px-4 py-3.5 sm:pl-9 sm:pr-5 dark:bg-[#062117]/60"
                                        >
                                          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                                            <div className="min-w-0">
                                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-emerald-200/70">
                                                <CornerDownRight className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                                                <span className="font-mono font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
                                                  Sub Judul {modNumber}.{subNum}
                                                </span>
                                                <span aria-hidden="true">·</span>
                                                <span>Bagian dari {mod.name}</span>
                                              </div>

                                              <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                                                {entry.subTopicLabel}
                                              </p>

                                              <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-emerald-200/65">
                                                Tab Worksheet: {entry.excelTabName} ({entry.excelTabName.length}/31)
                                              </p>
                                            </div>

                                            <div className="shrink-0 text-left sm:text-right">
                                              <p className="text-xs font-semibold text-slate-500 dark:text-emerald-200/70">
                                                Sub Judul (Sheet Kosong Siap Isi)
                                              </p>
                                              <p className="text-[11px] text-slate-400 dark:text-emerald-200/50">
                                                Termasuk di Excel VBA Modul Induk
                                              </p>
                                            </div>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                ))}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: UPLOAD EXCEL SENDIRI & TEMPLATE MODUL */}
      {vaultTab === 'custom_upload' && (
        <CustomExcelLabUploader
          gasUrl={gasUrl}
          canDownloadSheets={canDownloadSheets}
          workbookMeta={workbookMeta}
          onJumpToCatalog={(groupId) => {
            if (groupId) setSelectedGroupId(groupId);
            setSelectedCategoryId('all');
            setVaultTab('sheets4');
          }}
        />
      )}

      {/* Modal Pratinjau Langsung Excel Sebelum Download */}
      {previewTarget && (
        <ExcelPreviewModal
          modEntry={previewTarget.modEntry}
          subEntries={previewTarget.subEntries}
          workbookMeta={workbookMeta}
          customSheetNames={customWorkbookMap.get(previewTarget.modEntry.id)?.selectedSheets}
          hasAppliedVba={appliedVbaMap.has(previewTarget.modEntry.id)}
          canDownload={canDownloadSheets}
          onClose={() => setPreviewTarget(null)}
          onDownloadXlsm={(adminDirectMode) => {
            const target = previewTarget;
            setPreviewTarget(null);
            void handleDownloadModuleXlsm(target.modEntry, target.subEntries, adminDirectMode);
          }}
          onGenerateVba={() => {
            void handleGenerateAndApplyVba(
              previewTarget.modEntry,
              previewTarget.subEntries,
              customWorkbookMap.get(previewTarget.modEntry.id)?.selectedSheets
            );
          }}
        />
      )}
    </section>
  );
};
