import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Compass,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FolderOpen,
  Lock,
  Maximize2,
  Minimize2,
  Search,
  ShieldAlert,
  Sigma,
  TableProperties,
  Wand2,
} from 'lucide-react';
import {
  buildCatalogSheetEntries,
  buildCatalogSheetVbaScript,
  downloadCatalogSheetBas,
  downloadCatalogSheetVbsBuilder,
  downloadCatalogSheetXlsx,
  type CatalogSheetEntry,
} from '../data/catalogSheetGenerator';
import {
  buildGeoLabVbaScript,
  downloadGeoLabAutoXlsmBuilderVbs,
  downloadGeoLabExcelStarterWithVba,
} from '../data/geoLabScripts';
import {
  buildExtraLabVbaScript,
  downloadExtraLabAutoXlsmBuilderVbs,
  downloadExtraLabExcelStarterWithVba,
  EXTRA_LABS,
  EXTRA_LAB_IDS,
  type ExtraLabId,
} from '../data/mathLabsSuite';
import { MODULE_CATALOG_GROUPS } from '../data/productCatalog';
import { APP_VERSION } from '../data/versionHistory';
import { useSiteConfig } from '../services/siteConfig';
import { CustomExcelLabUploader } from './CustomExcelLabUploader';

interface ScriptsVaultViewProps {
  gasUrl: string;
  canDownloadSheets?: boolean;
}

type LegacyLabId = 'GEO_LAB' | ExtraLabId;

const LEGACY_LAB_TABS: { id: LegacyLabId; label: string; sub: string }[] = [
  { id: 'GEO_LAB', label: 'GEO_LAB', sub: 'Transformasi Geometri' },
  { id: 'MATRIX_LAB', label: 'MATRIX_LAB', sub: 'Matriks & Cramer' },
  { id: 'FUNCTION_LAB', label: 'FUNCTION_LAB', sub: 'Fungsi, Invers & Log' },
  { id: 'ALGEBRA_LAB', label: 'ALGEBRA_LAB', sub: 'Kuadrat, Deret & PL' },
  { id: 'POLYNOM_LAB', label: 'POLYNOM_LAB', sub: 'Horner, Faktor & Vieta' },
  { id: 'CALCULUS_LAB', label: 'CALCULUS_LAB', sub: 'Limit, Turunan & Integral' },
  { id: 'TRIGONO_LAB', label: 'TRIGONO_LAB', sub: 'Trigonometri & Segitiga' },
  { id: 'VECTOR_LAB', label: 'VECTOR_LAB', sub: 'Vektor R2/R3 & Cross' },
  { id: 'STATPROB_LAB', label: 'STATPROB_LAB', sub: 'Statistika & Peluang' },
];

const STORAGE_LAB_PREFS = 'aha_math_lab_vault_prefs';

interface LabVisibilityPrefs {
  panelMinimized: boolean;
  showCode: boolean;
}

function readLabPrefs(): LabVisibilityPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_LAB_PREFS);
    if (!raw) return { panelMinimized: false, showCode: false };
    const parsed = JSON.parse(raw) as Partial<LabVisibilityPrefs>;
    return {
      panelMinimized: Boolean(parsed.panelMinimized),
      showCode: Boolean(parsed.showCode),
    };
  } catch {
    return { panelMinimized: false, showCode: false };
  }
}

export const ScriptsVaultView: React.FC<ScriptsVaultViewProps> = ({
  gasUrl,
  canDownloadSheets = true,
}) => {
  const [vaultTab, setVaultTab] = useState<'sheets4' | 'custom_upload' | 'legacy9'>('sheets4');

  const siteConfig = useSiteConfig();
  const liveGroups = useMemo(
    () =>
      Array.isArray(siteConfig.catalogGroups) && siteConfig.catalogGroups.length > 0
        ? siteConfig.catalogGroups
        : MODULE_CATALOG_GROUPS,
    [siteConfig.catalogGroups]
  );
  const liveSheetEntries = useMemo(
    () => buildCatalogSheetEntries(liveGroups),
    [liveGroups]
  );

  // State tab 1: Katalog Lab (Sheet satuan + VBA)
  const [selectedGroupId, setSelectedGroupId] = useState<string>('geo-lab');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewEntry, setPreviewEntry] = useState<CatalogSheetEntry>(
    () => liveSheetEntries[0]
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showSheetCode, setShowSheetCode] = useState(false);

  // State tab 3: Arsip Suite 9 Lab Lama
  const [activeLab, setActiveLab] = useState<LegacyLabId>('GEO_LAB');
  const [copiedLegacy, setCopiedLegacy] = useState(false);
  const [prefs, setPrefs] = useState<LabVisibilityPrefs>(() => readLabPrefs());

  useEffect(() => {
    localStorage.setItem(STORAGE_LAB_PREFS, JSON.stringify(prefs));
  }, [prefs]);

  const activeGroup = useMemo(
    () => liveGroups.find((g) => g.id === selectedGroupId) || liveGroups[0],
    [liveGroups, selectedGroupId]
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return liveSheetEntries.filter((entry) => {
      if (entry.groupId !== activeGroup.id) return false;
      if (selectedCategoryId !== 'all' && entry.categoryId !== selectedCategoryId) return false;
      if (!q) return true;
      return (
        entry.canonicalName.toLowerCase().includes(q) ||
        entry.excelTabName.toLowerCase().includes(q) ||
        entry.moduleName.toLowerCase().includes(q) ||
        (entry.subTopicLabel || '').toLowerCase().includes(q) ||
        entry.categoryName.toLowerCase().includes(q)
      );
    });
  }, [liveSheetEntries, activeGroup.id, selectedCategoryId, searchQuery]);

  const previewVbaCode = useMemo(
    () => buildCatalogSheetVbaScript(previewEntry, gasUrl),
    [previewEntry, gasUrl]
  );

  // Legacy 9 Lab memo
  const geoVbaCode = useMemo(() => buildGeoLabVbaScript(gasUrl), [gasUrl]);
  const extraVbaMap = useMemo(() => {
    const map = {} as Record<ExtraLabId, string>;
    for (const id of EXTRA_LAB_IDS) {
      map[id] = buildExtraLabVbaScript(id, gasUrl);
    }
    return map;
  }, [gasUrl]);

  const isGeo = activeLab === 'GEO_LAB';
  const activeExtra = !isGeo ? EXTRA_LABS[activeLab] : null;
  const displayedLegacyCode = isGeo ? geoVbaCode : extraVbaMap[activeLab];
  const currentLegacyBasFilename = isGeo
    ? 'AHA_MATH_LAB_GEO_LAB.bas'
    : activeExtra!.basFilename;

  const handleCopySheetVba = async (entry: CatalogSheetEntry) => {
    const code = buildCatalogSheetVbaScript(entry, gasUrl);
    await navigator.clipboard.writeText(code);
    setCopiedId(entry.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleCopyLegacy = async () => {
    await navigator.clipboard.writeText(displayedLegacyCode);
    setCopiedLegacy(true);
    setTimeout(() => setCopiedLegacy(false), 2000);
  };

  const handleDownloadLegacyBas = () => {
    const blob = new Blob([displayedLegacyCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentLegacyBasFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-6">
      {/* Sub-Navigasi Menu Modul Lab */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200/90 bg-white/95 p-2 backdrop-blur-md dark:border-emerald-800/80 dark:bg-[#062117]/95">
        <button
          type="button"
          onClick={() => setVaultTab('sheets4')}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            vaultTab === 'sheets4'
              ? 'bg-[#064E3B] text-white shadow-xs'
              : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:bg-[#092C1F] dark:text-emerald-200 dark:hover:bg-emerald-900'
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" />
          <span>Katalog 4 Lab (Sheet Satuan + VBA)</span>
        </button>

        <button
          type="button"
          onClick={() => setVaultTab('custom_upload')}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            vaultTab === 'custom_upload'
              ? 'bg-[#064E3B] text-white shadow-xs'
              : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:bg-[#092C1F] dark:text-emerald-200 dark:hover:bg-emerald-900'
          }`}
        >
          <Wand2 className="h-4 w-4 text-amber-400" />
          <span>Upload Excel Anda &amp; Terapkan VBA</span>
        </button>

        <button
          type="button"
          onClick={() => setVaultTab('legacy9')}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            vaultTab === 'legacy9'
              ? 'bg-[#064E3B] text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#092C1F] dark:text-emerald-200/80 dark:hover:bg-emerald-900'
          }`}
        >
          <Sigma className="h-4 w-4" />
          <span>Suite 9 Lab Lama (Arsip)</span>
        </button>
      </div>

      {!canDownloadSheets && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-700/80 dark:bg-amber-950/40 dark:text-amber-100">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
          <div>
            <p className="font-bold">Akses Download Sheet &amp; VBA Dibatasi</p>
            <p className="mt-0.5 opacity-90">
              Role akun Anda saat ini hanya dapat melihat daftar struktur modul. Hubungi Super Admin untuk mengaktifkan izin <strong>Download Sheet &amp; VBA Modul</strong> pada menu Pengguna &amp; Hak Akses.
            </p>
          </div>
        </div>
      )}

      {/* TAB 1: KATALOG 4 LAB (SHEET SATUAN + VBA) */}
      {vaultTab === 'sheets4' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-emerald-200/90 bg-white/95 p-5 backdrop-blur-md sm:p-6 dark:border-emerald-800/80 dark:bg-[#062117]/95">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-emerald-100 pb-4 dark:border-emerald-900/70">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Generator Sheet Satuan Siap Isi + VBA</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-600 dark:text-slate-300">{APP_VERSION}</span>
                </div>
                <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  Download Sheet per Sub-Sub-Menu (GEO, MATRIX, STAT, QUIZ LAB)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-emerald-200/70">
                  Unduh hanya sheet satuannya (<span className="font-mono">.xlsx</span>) dengan nama kanonik seperti{' '}
                  <span className="font-mono font-semibold text-emerald-800 dark:text-emerald-300">
                    AHA_GEO-LAB_FUNC_TRANSFORMASI-FUNGSI
                  </span>{' '}
                  siap diisi konten matematika Anda sendiri, lengkap dengan kode VBA (<span className="font-mono">.bas</span>) &amp; builder otomatis (<span className="font-mono">.vbs</span>).
                </p>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-200">
                {liveSheetEntries.length} Sheet Tersedia
              </div>
            </div>

            {/* Pilihan Lab Utama */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {liveGroups.map((group) => {
                const selected = activeGroup.id === group.id;
                const count = liveSheetEntries.filter((e) => e.groupId === group.id).length;
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => {
                      setSelectedGroupId(group.id);
                      setSelectedCategoryId('all');
                      const first = liveSheetEntries.find((e) => e.groupId === group.id);
                      if (first) setPreviewEntry(first);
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
                      <span className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 dark:bg-[#062117] dark:text-emerald-200">
                        {count}
                      </span>
                    </div>
                    <span className="mt-1.5">
                      {group.status === 'available' ? (
                        <span className="inline-flex rounded-full bg-emerald-200/80 px-2 py-0.5 text-[10px] font-bold text-emerald-950 dark:bg-emerald-800/70 dark:text-emerald-100">
                          Ada Modul Siap
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full border border-amber-400 bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:border-amber-600 dark:bg-amber-900/50 dark:text-amber-200">
                          Dalam Proses Pengembangan
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Filter Kategori & Pencarian */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId('all')}
                  className={`min-h-[34px] rounded-full px-3 text-xs font-semibold transition-colors ${
                    selectedCategoryId === 'all'
                      ? 'bg-[#064E3B] text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-200'
                  }`}
                >
                  Semua ({activeGroup.shortTitle})
                </button>
                {activeGroup.categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`min-h-[34px] rounded-full px-3 text-xs font-semibold transition-colors ${
                      selectedCategoryId === cat.id
                        ? 'bg-[#064E3B] text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-200'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama sheet kanonik..."
                  className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                />
              </div>
            </div>

            {/* Tabel Sheet Satuan */}
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-emerald-800">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-700 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-100">
                  <tr>
                    <th className="px-4 py-3">Modul / Sub-Sub-Menu</th>
                    <th className="px-4 py-3">Nama File Kanonik &amp; Tab Excel (&le; 31 kar.)</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Unduh Sheet + VBA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-emerald-800/70">
                  {filteredEntries.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-slate-500 dark:text-emerald-200/70">
                        Tidak ada sheet yang cocok dengan pencarian Anda.
                      </td>
                    </tr>
                  ) : (
                    filteredEntries.map((entry) => {
                      const isSub = entry.level === 'subtopic';
                      const isPreview = previewEntry.id === entry.id;
                      return (
                        <tr
                          key={entry.id}
                          className={`transition-colors ${
                            isPreview
                              ? 'bg-emerald-50/70 dark:bg-emerald-900/30'
                              : 'hover:bg-slate-50/80 dark:hover:bg-emerald-900/20'
                          }`}
                        >
                          <td className="px-4 py-3">
                            <div className={isSub ? 'pl-4 border-l-2 border-emerald-400 dark:border-emerald-600' : ''}>
                              <p className="font-bold text-slate-900 dark:text-white">
                                {isSub ? entry.subTopicLabel : entry.moduleName}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-emerald-200/60">
                                {entry.categoryName} · {isSub ? `Sub dari ${entry.moduleName}` : 'Sheet Induk Modul'}
                              </p>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-mono text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
                              {entry.canonicalName}
                            </p>
                            <p className="font-mono text-[10px] text-slate-500 dark:text-emerald-200/60">
                              Tab Excel: <span className="font-semibold">{entry.excelTabName}</span> ({entry.excelTabName.length}/31)
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            {entry.status === 'available' ? (
                              <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200">
                                Siap Diisi
                              </span>
                            ) : (
                              <span className="inline-flex rounded-full border border-amber-400 bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900 dark:border-amber-600 dark:bg-amber-900/50 dark:text-amber-200">
                                Dalam Proses Pengembangan
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <button
                                type="button"
                                disabled={!canDownloadSheets}
                                onClick={() => downloadCatalogSheetXlsx(entry, gasUrl)}
                                title="Download file Excel satuan (.xlsx) siap diisi"
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#064E3B] px-2.5 text-[11px] font-semibold text-white hover:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <FileSpreadsheet className="h-3.5 w-3.5" />
                                <span>.xlsx</span>
                              </button>

                              <button
                                type="button"
                                disabled={!canDownloadSheets}
                                onClick={() => downloadCatalogSheetBas(entry, gasUrl)}
                                title="Download skrip VBA (.bas)"
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200"
                              >
                                <Download className="h-3.5 w-3.5" />
                                <span>.bas</span>
                              </button>

                              <button
                                type="button"
                                disabled={!canDownloadSheets}
                                onClick={() => downloadCatalogSheetVbsBuilder(entry, gasUrl)}
                                title="Download Generator .XLSM otomatis untuk Windows (.vbs)"
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-2.5 text-[11px] font-semibold text-teal-900 hover:bg-teal-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-teal-700 dark:bg-teal-950/60 dark:text-teal-200"
                              >
                                <Wand2 className="h-3.5 w-3.5" />
                                <span>.vbs</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setPreviewEntry(entry);
                                  setShowSheetCode(true);
                                }}
                                title="Lihat kode VBA sheet ini"
                                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100"
                              >
                                <Code2 className="h-3.5 w-3.5" />
                                <span>Kode</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => void handleCopySheetVba(entry)}
                                title="Salin kode VBA"
                                className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100"
                              >
                                {copiedId === entry.id ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pratinjau Kode VBA Sheet Terpilih */}
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-emerald-800/80 dark:bg-[#031A12]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                    {previewEntry.canonicalName}.bas
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-emerald-200/70">
                    Tab Excel: <span className="font-mono">{previewEntry.excelTabName}</span> · Dilengkapi verifikasi lisensi maks. 2 perangkat &amp; Mode Edit Admin.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSheetCode((v) => !v)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100"
                  >
                    {showSheetCode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    <span>{showSheetCode ? 'Sembunyikan' : 'Lihat Kode VBA'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopySheetVba(previewEntry)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-3 text-xs font-semibold text-white hover:bg-[#065F46]"
                  >
                    {copiedId === previewEntry.id ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedId === previewEntry.id ? 'Tersalin' : 'Salin VBA'}</span>
                  </button>
                </div>
              </div>

              {showSheetCode && (
                <pre className="mt-3 max-h-[380px] overflow-auto rounded-xl border border-emerald-800/60 bg-[#02120C] p-4 font-mono text-[11px] leading-relaxed text-emerald-50">
                  {previewVbaCode}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: UPLOAD EXCEL SENDIRI */}
      {vaultTab === 'custom_upload' && <CustomExcelLabUploader gasUrl={gasUrl} />}

      {/* TAB 3: ARSIP SUITE 9 LAB LAMA */}
      {vaultTab === 'legacy9' && (
        <div className="rounded-xl border border-emerald-200/90 bg-white/95 p-5 backdrop-blur-md transition-colors duration-200 sm:p-6 dark:border-emerald-800/80 dark:bg-[#062117]/95">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-emerald-100 pb-4 dark:border-emerald-900/70">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <TableProperties className="h-3.5 w-3.5" />
                <span>Arsip Suite 9 Lab Lama</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-600 dark:text-slate-300">{APP_VERSION}</span>
              </div>
              <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                Generator Excel &amp; Script VBA (9 Suite LAB Legacy)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Dipertahankan sebagai arsip agar seluruh workbook 9 lab generasi sebelumnya tetap dapat diunduh kapan saja.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setPrefs((p) => ({ ...p, panelMinimized: !p.panelMinimized }))}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {prefs.panelMinimized ? (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Tampilkan Panel</span>
                </>
              ) : (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span>Minimize Panel</span>
                </>
              )}
            </button>
          </div>

          {!prefs.panelMinimized && (
            <>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {LEGACY_LAB_TABS.map((tab) => {
                  const selected = activeLab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActiveLab(tab.id);
                        setCopiedLegacy(false);
                      }}
                      className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-colors ${
                        selected
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-950 shadow-xs dark:border-emerald-500 dark:bg-emerald-900/60 dark:text-emerald-100'
                          : 'border-emerald-200/80 bg-[#F2F7F4] text-slate-700 hover:border-emerald-300 hover:bg-white dark:border-emerald-800/70 dark:bg-[#031A12] dark:text-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 font-mono text-xs font-bold">
                        {tab.id === 'GEO_LAB' ? (
                          <Compass className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                        ) : (
                          <Sigma className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                        )}
                        <span className="truncate">{tab.label}</span>
                      </span>
                      <span className="mt-0.5 line-clamp-1 text-[11px] opacity-80">{tab.sub}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
                <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {currentLegacyBasFilename}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!canDownloadSheets}
                    onClick={() =>
                      isGeo
                        ? downloadGeoLabExcelStarterWithVba(gasUrl)
                        : downloadExtraLabExcelStarterWithVba(activeLab, gasUrl)
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200"
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    <span>Download Excel (.xls)</span>
                  </button>

                  <button
                    type="button"
                    disabled={!canDownloadSheets}
                    onClick={() =>
                      isGeo
                        ? downloadGeoLabAutoXlsmBuilderVbs(gasUrl)
                        : downloadExtraLabAutoXlsmBuilderVbs(activeLab, gasUrl)
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100 disabled:opacity-50 dark:border-teal-800 dark:bg-teal-950/70 dark:text-teal-200"
                  >
                    <Wand2 className="h-4 w-4" />
                    <span>Generator .XLSM (.vbs)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPrefs((p) => ({ ...p, showCode: !p.showCode }))}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100"
                  >
                    {prefs.showCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    <span>{prefs.showCode ? 'Sembunyikan Script' : 'Tampilkan Script'}</span>
                    {prefs.showCode ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={!canDownloadSheets}
                    onClick={handleDownloadLegacyBas}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100"
                  >
                    <Download className="h-4 w-4" />
                    <span>Unduh .bas</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyLegacy()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
                  >
                    {copiedLegacy ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    <span>{copiedLegacy ? 'Kode Tersalin' : 'Salin Script'}</span>
                  </button>
                </div>
              </div>

              {prefs.showCode && (
                <pre className="mt-3 max-h-[440px] overflow-auto rounded-xl border border-emerald-200 bg-[#031A12] p-4 font-mono text-xs leading-relaxed text-emerald-50 dark:border-emerald-800/80">
                  {displayedLegacyCode}
                </pre>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
};
