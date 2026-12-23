import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Code2,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FolderOpen,
  Lock,
  Search,
  ShieldAlert,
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
import { MODULE_CATALOG_GROUPS } from '../data/productCatalog';
import { APP_VERSION } from '../data/versionHistory';
import { useSiteConfig } from '../services/siteConfig';
import { CustomExcelLabUploader } from './CustomExcelLabUploader';

interface ScriptsVaultViewProps {
  gasUrl: string;
  canDownloadSheets?: boolean;
}

export const ScriptsVaultView: React.FC<ScriptsVaultViewProps> = ({
  gasUrl,
  canDownloadSheets = true,
}) => {
  const [vaultTab, setVaultTab] = useState<'sheets4' | 'custom_upload'>('sheets4');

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

  // Dropdown 1 Tombol Action di bawah setiap baris modul
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenuId) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuId(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [openMenuId]);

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

  const handleCopySheetVba = async (entry: CatalogSheetEntry) => {
    const code = buildCatalogSheetVbaScript(entry, gasUrl);
    await navigator.clipboard.writeText(code);
    setCopiedId(entry.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleToggleRowMenu = (entryId: string) => {
    setOpenMenuId((prev) => (prev === entryId ? null : entryId));
  };

  return (
    <section className="space-y-6">
      {/* Sub-Navigasi Menu Modul Lab (Tanpa Suite 9 Lab Lama) */}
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
                  Unduh sheet satuannya (<span className="font-mono">.xlsm</span> yang sudah langsung tertanam VBA) dengan nama kanonik seperti{' '}
                  <span className="font-mono font-semibold text-emerald-800 dark:text-emerald-300">
                    AHA_GEO-LAB_FUNC_TRANSFORMASI-FUNGSI
                  </span>{' '}
                  melalui tombol <strong>Aksi</strong> di bawah setiap modul.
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

            {/* Daftar Sheet Satuan — Tombol Aksi di Bawah Setiap Item */}
            <div className="mt-4 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 dark:divide-emerald-800/70 dark:border-emerald-800">
              {filteredEntries.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-slate-500 dark:text-emerald-200/70">
                  Tidak ada sheet yang cocok dengan pencarian Anda.
                </div>
              ) : (
                filteredEntries.map((entry) => {
                  const isSub = entry.level === 'subtopic';
                  const isPreview = previewEntry.id === entry.id;
                  const isMenuOpen = openMenuId === entry.id;
                  return (
                    <div
                      key={entry.id}
                      className={`p-4 transition-colors ${
                        isPreview
                          ? 'bg-emerald-50/70 dark:bg-emerald-900/30'
                          : 'bg-white hover:bg-slate-50/80 dark:bg-[#062117]/70 dark:hover:bg-emerald-900/20'
                      }`}
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className={isSub ? 'border-l-2 border-emerald-400 pl-3.5 dark:border-emerald-600' : ''}>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">
                            {isSub ? entry.subTopicLabel : entry.moduleName}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-emerald-200/60">
                            {entry.categoryName} · {isSub ? `Sub dari ${entry.moduleName}` : 'Sheet Induk Modul'}
                          </p>
                          <p className="mt-1.5 font-mono text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
                            {entry.canonicalName}
                          </p>
                          <p className="font-mono text-[10px] text-slate-500 dark:text-emerald-200/60">
                            Tab Excel: <span className="font-semibold">{entry.excelTabName}</span> ({entry.excelTabName.length}/31)
                          </p>
                        </div>

                        <div className="shrink-0">
                          {entry.status === 'available' ? (
                            <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200">
                              Siap Diisi
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full border border-amber-400 bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900 dark:border-amber-600 dark:bg-amber-900/50 dark:text-amber-200">
                              Dalam Proses Pengembangan
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Tombol Aksi & Menu Dropdown Tepat di Bawahnya */}
                      <div
                        ref={isMenuOpen ? menuContainerRef : undefined}
                        className="mt-3 border-t border-slate-100 pt-3 dark:border-emerald-800/60"
                      >
                        <button
                          type="button"
                          aria-haspopup="menu"
                          aria-expanded={isMenuOpen}
                          onClick={() => handleToggleRowMenu(entry.id)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] whitespace-nowrap"
                        >
                          {copiedId === entry.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-300" />
                              <span>Tersalin</span>
                            </>
                          ) : (
                            <>
                              <span>Aksi</span>
                              <ChevronDown
                                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                                  isMenuOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </>
                          )}
                        </button>

                        {isMenuOpen && (
                          <div
                            role="menu"
                            className="mt-2 w-full max-w-[270px] overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-emerald-700 dark:bg-[#031A12]"
                          >
                            <div className="border-b border-slate-100 px-2.5 py-1.5 dark:border-emerald-800/70">
                              <p className="truncate font-mono text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                                {entry.excelTabName}
                              </p>
                            </div>

                            <div className="mt-1 space-y-0.5">
                              <button
                                type="button"
                                role="menuitem"
                                disabled={!canDownloadSheets}
                                onClick={() => {
                                  void downloadCatalogSheetXlsx(entry, gasUrl);
                                  setOpenMenuId(null);
                                }}
                                className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-slate-800 transition-colors hover:bg-emerald-50 hover:text-emerald-950 disabled:cursor-not-allowed disabled:opacity-45 dark:text-emerald-100 dark:hover:bg-emerald-900/60"
                              >
                                <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                                <span>Download Excel + VBA (.xlsm)</span>
                              </button>

                              <button
                                type="button"
                                role="menuitem"
                                disabled={!canDownloadSheets}
                                onClick={() => {
                                  downloadCatalogSheetBas(entry, gasUrl);
                                  setOpenMenuId(null);
                                }}
                                className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-slate-800 transition-colors hover:bg-emerald-50 hover:text-emerald-950 disabled:cursor-not-allowed disabled:opacity-45 dark:text-emerald-100 dark:hover:bg-emerald-900/60"
                              >
                                <Download className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                                <span>Download VBA (.bas)</span>
                              </button>

                              <button
                                type="button"
                                role="menuitem"
                                disabled={!canDownloadSheets}
                                onClick={() => {
                                  downloadCatalogSheetVbsBuilder(entry, gasUrl);
                                  setOpenMenuId(null);
                                }}
                                className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-slate-800 transition-colors hover:bg-teal-50 hover:text-teal-950 disabled:cursor-not-allowed disabled:opacity-45 dark:text-emerald-100 dark:hover:bg-emerald-900/60"
                              >
                                <Wand2 className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                                <span>Generator .XLSM (.vbs)</span>
                              </button>

                              <div className="my-1 border-t border-slate-100 dark:border-emerald-800/70" />

                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setPreviewEntry(entry);
                                  setShowSheetCode(true);
                                  setOpenMenuId(null);
                                }}
                                className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:text-emerald-100 dark:hover:bg-emerald-900/60"
                              >
                                <Code2 className="h-4 w-4 shrink-0 text-slate-600 dark:text-emerald-300" />
                                <span>Lihat Kode VBA</span>
                              </button>

                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  void handleCopySheetVba(entry);
                                  setOpenMenuId(null);
                                }}
                                className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:text-emerald-100 dark:hover:bg-emerald-900/60"
                              >
                                <Copy className="h-4 w-4 shrink-0 text-slate-600 dark:text-emerald-300" />
                                <span>Salin Kode VBA</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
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
    </section>
  );
};
