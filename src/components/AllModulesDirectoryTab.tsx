import React, { useMemo, useState } from 'react';
import {
  Boxes,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  FileSpreadsheet,
  Filter,
  GraduationCap,
  HelpCircle,
  Layers,
  Search,
  ShoppingCart,
  Sparkles,
  TableProperties,
} from 'lucide-react';
import {
  MODULE_CATALOG_GROUPS,
  type CatalogGroupNode,
  type CatalogLeafModule,
} from '../data/productCatalog';
import { useSiteConfig } from '../services/siteConfig';

interface AllModulesDirectoryTabProps {
  onSelectModuleOrder?: (moduleCode: string) => void;
  onRequestExtend?: () => void;
}

const LAB_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'geo-lab': Compass,
  'matrix-lab': TableProperties,
  'stat-lab': Boxes,
  'quiz-lab': HelpCircle,
};

export const AllModulesDirectoryTab: React.FC<AllModulesDirectoryTabProps> = ({
  onSelectModuleOrder,
  onRequestExtend,
}) => {
  const siteConfig = useSiteConfig();
  const rawGroups: CatalogGroupNode[] =
    siteConfig.catalogGroups && siteConfig.catalogGroups.length > 0
      ? siteConfig.catalogGroups
      : MODULE_CATALOG_GROUPS;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'coming_soon'>('all');
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({});

  // Hitung statistik hierarki secara menyeluruh
  const overallStats = useMemo(() => {
    let totalMainLabs = rawGroups.length;
    let totalInduk = 0;
    let availableInduk = 0;
    let totalSubSub = 0;

    rawGroups.forEach((g) => {
      (g.categories || []).forEach((c) => {
        (c.modules || []).forEach((m) => {
          totalInduk++;
          if (m.status === 'available') availableInduk++;
          totalSubSub += (m.contents || []).length;
        });
      });
    });

    return { totalMainLabs, totalInduk, availableInduk, totalSubSub };
  }, [rawGroups]);

  // Filter modul hierarki berdasarkan search & filter group
  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return rawGroups
      .filter((group) => {
        if (selectedGroupFilter !== 'all' && group.id !== selectedGroupFilter) {
          return false;
        }
        return true;
      })
      .map((group) => {
        const filteredCategories = (group.categories || [])
          .map((cat) => {
            const filteredModules = (cat.modules || []).filter((m) => {
              // Filter status
              if (statusFilter !== 'all' && m.status !== statusFilter) {
                return false;
              }
              // Filter search
              if (!q) return true;

              const matchName = m.name.toLowerCase().includes(q);
              const matchSummary = (m.summary || '').toLowerCase().includes(q);
              const matchCat = (cat.name || '').toLowerCase().includes(q);
              const matchLab = (group.title || group.shortTitle || '').toLowerCase().includes(q);
              const matchSub = (m.contents || []).some(
                (sub) =>
                  sub.label.toLowerCase().includes(q) ||
                  (sub.description && sub.description.toLowerCase().includes(q))
              );

              return matchName || matchSummary || matchCat || matchLab || matchSub;
            });

            return {
              ...cat,
              modules: filteredModules,
            };
          })
          .filter((cat) => cat.modules.length > 0);

        return {
          ...group,
          categories: filteredCategories,
        };
      })
      .filter((group) => group.categories.length > 0);
  }, [rawGroups, searchQuery, selectedGroupFilter, statusFilter]);

  const totalFilteredModules = useMemo(() => {
    let count = 0;
    filteredGroups.forEach((g) => {
      g.categories.forEach((c) => {
        count += c.modules.length;
      });
    });
    return count;
  }, [filteredGroups]);

  const toggleModuleCollapse = (modKey: string) => {
    setCollapsedModules((prev) => ({
      ...prev,
      [modKey]: !prev[modKey],
    }));
  };

  const handleExpandAll = () => {
    setCollapsedModules({});
  };

  const handleCollapseAll = () => {
    const allKeys: Record<string, boolean> = {};
    rawGroups.forEach((g) => {
      (g.categories || []).forEach((c) => {
        (c.modules || []).forEach((m) => {
          allKeys[m.id || m.code] = true;
        });
      });
    });
    setCollapsedModules(allKeys);
  };

  return (
    <div className="space-y-8 py-2">
      {/* Banner Pengantar & Penjelasan Hierarki 3 Level */}
      <section className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-900 via-emerald-950 to-[#021A11] p-6 text-white shadow-xl sm:p-8 dark:border-emerald-800">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-300 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
            <span>Katalog &amp; Struktur Lengkap Media Pembelajaran</span>
          </div>

          <h2 className="mt-3 text-2xl font-black tracking-tight text-white sm:text-3xl lg:text-4xl">
            Struktur Hierarki Modul AHA MATH LAB
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-emerald-100/90 sm:text-base">
            Jelajahi seluruh ekosistem media pembelajaran matematika interaktif berbasis Excel VBA yang terbagi secara sistematis ke dalam 3 level:{' '}
            <strong className="text-white">Modul Utama (4 Laboratorium)</strong>,{' '}
            <strong className="text-white">Modul Induk (Topik Materi Terstruktur)</strong>, dan{' '}
            <strong className="text-white">Sub-Sub Modul (Lembar Eksplorasi Visual Interaktif)</strong>.
          </p>

          {/* Quick Metrics Bar */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-900/40 p-3.5 backdrop-blur-md">
              <span className="text-[11px] font-medium tracking-wide text-emerald-300/80 uppercase">
                Level 1 · Modul Utama
              </span>
              <p className="mt-1 text-xl font-black text-white sm:text-2xl">
                {overallStats.totalMainLabs} Lab
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-200/70">
                GEO, MATRIX, STAT, QUIZ
              </p>
            </div>

            <div className="rounded-xl border border-emerald-500/20 bg-emerald-900/40 p-3.5 backdrop-blur-md">
              <span className="text-[11px] font-medium tracking-wide text-emerald-300/80 uppercase">
                Level 2 · Modul Induk
              </span>
              <p className="mt-1 text-xl font-black text-white sm:text-2xl">
                {overallStats.totalInduk} Topik
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-200/70">
                {overallStats.availableInduk} Siap Dipesan
              </p>
            </div>

            <div className="rounded-xl border border-emerald-500/20 bg-emerald-900/40 p-3.5 backdrop-blur-md">
              <span className="text-[11px] font-medium tracking-wide text-emerald-300/80 uppercase">
                Level 3 · Sub-Sub Modul
              </span>
              <p className="mt-1 text-xl font-black text-white sm:text-2xl">
                {overallStats.totalSubSub} Sheet
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-200/70">
                Interaktif &amp; Visual Real-time
              </p>
            </div>

            <div className="rounded-xl border border-emerald-500/20 bg-emerald-900/40 p-3.5 backdrop-blur-md">
              <span className="text-[11px] font-medium tracking-wide text-emerald-300/80 uppercase">
                Skema Lisensi Resmi
              </span>
              <p className="mt-1 text-xl font-black text-white sm:text-2xl">
                Rp 100rb
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-200/70">
                Per Modul / Thn (2 Perangkat)
              </p>
            </div>
          </div>
        </div>

        {/* Decorative background glow */}
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 h-72 w-72 rounded-full bg-teal-500/10 blur-3xl" />
      </section>

      {/* Toolbar Filter & Pencarian Interaktif */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-emerald-800/80 dark:bg-[#031C13]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Kolom Pencarian */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-emerald-300/60" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama modul utama, modul induk, topik konsep, atau sub-sub sheet..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pl-10 pr-4 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-emerald-800 dark:bg-[#021A11] dark:text-white dark:placeholder:text-emerald-200/50"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-600 dark:text-emerald-300/70"
              >
                Reset
              </button>
            )}
          </div>

          {/* Filter Status & Expand Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-emerald-800 dark:bg-[#021A11]">
              {(
                [
                  { id: 'all', label: 'Semua Status' },
                  { id: 'available', label: 'Siap Dipesan' },
                  { id: 'coming_soon', label: 'Pengembangan' },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                    statusFilter === st.id
                      ? 'bg-emerald-800 text-white shadow-xs dark:bg-emerald-600'
                      : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/80 dark:hover:text-white'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 border-l border-slate-200 pl-2 dark:border-emerald-800/80">
              <button
                type="button"
                onClick={handleExpandAll}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-200"
              >
                Buka Semua Sub
              </button>
              <button
                type="button"
                onClick={handleCollapseAll}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-200"
              >
                Tutup Semua
              </button>
            </div>
          </div>
        </div>

        {/* Lab Group Selector Pills */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-emerald-900/50">
          <span className="text-[11px] font-bold text-slate-500 uppercase dark:text-emerald-200/60">
            Laboratorium:
          </span>
          <button
            type="button"
            onClick={() => setSelectedGroupFilter('all')}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
              selectedGroupFilter === 'all'
                ? 'bg-emerald-900 text-white shadow-xs dark:bg-emerald-600'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-emerald-800/70 dark:bg-[#021A11] dark:text-emerald-200'
            }`}
          >
            Semua Modul Utama ({overallStats.totalMainLabs})
          </button>

          {rawGroups.map((g) => {
            const Icon = LAB_ICONS[g.id] || Compass;
            const count = (g.categories || []).reduce((acc, c) => acc + (c.modules || []).length, 0);

            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGroupFilter(g.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                  selectedGroupFilter === g.id
                    ? 'bg-emerald-900 text-white shadow-xs dark:bg-emerald-600'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-emerald-800/70 dark:bg-[#021A11] dark:text-emerald-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{g.shortTitle || g.title}</span>
                <span className="text-[10px] opacity-75">({count})</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Ringkasan Hasil Filter */}
      {searchQuery && (
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-emerald-200/80">
          <span>
            Menampilkan <strong className="text-slate-900 dark:text-white">{totalFilteredModules} modul induk</strong> cocok dengan kata kunci &quot;{searchQuery}&quot;.
          </span>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="text-emerald-700 hover:underline dark:text-emerald-400 font-semibold"
          >
            Bersihkan pencarian
          </button>
        </div>
      )}

      {/* Daftar Hierarki Lengkap Level 1 -> Level 2 -> Level 3 */}
      {filteredGroups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-emerald-800 dark:bg-[#031C13]">
          <Layers className="mx-auto h-12 w-12 text-slate-300 dark:text-emerald-700" />
          <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
            Tidak ada modul yang cocok
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/70">
            Coba sesuaikan kata kunci pencarian atau ubah filter status modul.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedGroupFilter('all');
              setStatusFilter('all');
            }}
            className="mt-4 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 dark:bg-emerald-600"
          >
            Tampilkan Semua Modul
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {filteredGroups.map((group) => {
            const GroupIcon = LAB_ICONS[group.id] || Compass;

            return (
              <div
                key={group.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-emerald-800/80 dark:bg-[#031C13]"
              >
                {/* LEVEL 1: HEADER MODUL UTAMA (LAB) */}
                <div className="border-b border-slate-200 bg-slate-50/90 p-5 dark:border-emerald-800/80 dark:bg-[#021A11]">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-800 text-white shadow-sm dark:bg-emerald-600">
                        <GroupIcon className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider dark:text-emerald-300">
                            Level 1 · Modul Utama
                          </span>
                          <span aria-hidden="true" className="text-slate-300 dark:text-emerald-700">·</span>
                          <span className="text-xs font-semibold text-slate-600 dark:text-emerald-200/80">
                            {group.shortTitle}
                          </span>
                        </div>

                        <h3 className="mt-0.5 text-lg font-black text-slate-900 sm:text-xl dark:text-white">
                          {group.title}
                        </h3>

                        <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/70">
                          {group.tagline || group.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-center">
                      <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                        {group.badgeText || (group.status === 'available' ? 'Tersedia' : 'Dalam Pengembangan')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* LEVEL 2 & 3: DAFTAR KATEGORI & MODUL INDUK */}
                <div className="divide-y divide-slate-100 p-5 dark:divide-emerald-900/40">
                  {group.categories.map((cat) => (
                    <div key={cat.id} className="pt-4 first:pt-0">
                      <div className="mb-3 flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase dark:text-emerald-300/60">
                              Kategori
                            </span>
                            <span aria-hidden="true" className="text-slate-300 dark:text-emerald-800">/</span>
                            <h4 className="text-sm font-bold text-slate-800 dark:text-emerald-100">
                              {cat.name}
                            </h4>
                          </div>
                          {cat.description && (
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-emerald-200/60">
                              {cat.description}
                            </p>
                          )}
                        </div>

                        <span className="text-xs font-medium text-slate-400 dark:text-emerald-200/60">
                          {cat.modules.length} Modul Induk
                        </span>
                      </div>

                      {/* DAFTAR MODUL INDUK */}
                      <div className="grid gap-4 md:grid-cols-2">
                        {cat.modules.map((m: CatalogLeafModule) => {
                          const isCollapsed = Boolean(collapsedModules[m.id || m.code]);
                          const isAvailable = m.status === 'available';
                          const subTopics = m.contents || [];

                          return (
                            <div
                              key={m.code || m.id}
                              className={`flex flex-col justify-between rounded-xl border transition-all ${
                                isAvailable
                                  ? 'border-emerald-200 bg-white hover:border-emerald-300 hover:shadow-md dark:border-emerald-800/80 dark:bg-[#021A11]'
                                  : 'border-slate-200 bg-slate-50/60 dark:border-slate-800/80 dark:bg-[#02140D]'
                              }`}
                            >
                              <div className="p-4 sm:p-5">
                                {/* LEVEL 2 HEADER: MODUL INDUK */}
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="text-[10px] font-bold tracking-wide text-emerald-800 uppercase dark:text-emerald-300">
                                        Level 2 · Modul Induk
                                      </span>
                                      <span aria-hidden="true" className="text-slate-300 dark:text-emerald-800">·</span>
                                      <span
                                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                          isAvailable
                                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                                            : 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200'
                                        }`}
                                      >
                                        {isAvailable ? 'Siap Dipesan' : 'Dalam Pengembangan'}
                                      </span>
                                    </div>

                                    <h5 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                                      {m.name}
                                    </h5>
                                  </div>

                                  <div className="shrink-0 text-right">
                                    <p className="text-sm font-black text-emerald-800 dark:text-emerald-300">
                                      Rp {((m.pricePerYear || 100000) / 1000).toLocaleString('id-ID')}rb
                                    </p>
                                    <p className="text-[10px] text-slate-400 dark:text-slate-500">
                                      per tahun
                                    </p>
                                  </div>
                                </div>

                                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-emerald-100/70">
                                  {m.summary}
                                </p>

                                {/* LEVEL 3: SUB-SUB MODUL (INTERACTIVE SHEETS) */}
                                <div className="mt-4 border-t border-slate-100 pt-3 dark:border-emerald-900/50">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold text-slate-700 dark:text-emerald-200">
                                      Level 3 · Sub-Sub Modul Interaktif ({subTopics.length} Sheet)
                                    </span>

                                    <button
                                      type="button"
                                      onClick={() => toggleModuleCollapse(m.id || m.code)}
                                      className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
                                    >
                                      <span>{isCollapsed ? 'Tampilkan Rincian' : 'Sembunyikan'}</span>
                                      {isCollapsed ? (
                                        <ChevronDown className="h-3.5 w-3.5" />
                                      ) : (
                                        <ChevronUp className="h-3.5 w-3.5" />
                                      )}
                                    </button>
                                  </div>

                                  {!isCollapsed && (
                                    <div className="mt-2.5 space-y-2">
                                      {subTopics.length === 0 ? (
                                        <p className="text-[11px] italic text-slate-400">
                                          Sub-sub topik sedang dalam penyusunan kurikulum laboratorium.
                                        </p>
                                      ) : (
                                        <div className="grid gap-2 sm:grid-cols-2">
                                          {subTopics.map((st, sIdx) => (
                                            <div
                                              key={st.id || sIdx}
                                              className="flex items-start gap-2 rounded-lg border border-slate-100 bg-slate-50/80 p-2.5 transition hover:border-emerald-200 hover:bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-[#031A12] dark:hover:border-emerald-700"
                                            >
                                              <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-emerald-100 text-[10px] font-bold text-emerald-800 dark:bg-emerald-900/80 dark:text-emerald-300">
                                                {sIdx + 1}
                                              </div>
                                              <div className="min-w-0">
                                                <p className="text-[11px] font-bold text-slate-900 dark:text-white">
                                                  {st.label}
                                                </p>
                                                {st.description && (
                                                  <p className="mt-0.5 text-[10px] text-slate-500 dark:text-emerald-200/60">
                                                    {st.description}
                                                  </p>
                                                )}
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Action Footer per Modul Induk */}
                              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-4 py-3 dark:border-emerald-900/50 dark:bg-[#01140D]">
                                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-emerald-200/60">
                                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                                  <span>Format File: Excel .xlsm (VBA Aktif)</span>
                                </div>

                                {isAvailable ? (
                                  <button
                                    type="button"
                                    onClick={() => onSelectModuleOrder?.(m.code)}
                                    className="flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                                  >
                                    <ShoppingCart className="h-3.5 w-3.5" />
                                    <span>Pesan Modul Ini</span>
                                  </button>
                                ) : (
                                  <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                                    Segera Hadir
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer Info & Panduan Pemesanan */}
      <section className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-6 text-slate-800 sm:p-8 dark:border-emerald-900/60 dark:bg-[#021A11] dark:text-emerald-100">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <h4 className="text-base font-bold text-slate-900 dark:text-white">
              Bagaimana Cara Menggunakan Lisensi Modul?
            </h4>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-emerald-200/80">
              Setiap pemesanan modul menyertakan file Excel (.xlsm) lengkap dengan seluruh lembar sub-sub modul interaktif di dalamnya, kode lisensi resmi, serta kuota aktivasi hingga 2 perangkat aktif secara bersamaan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectModuleOrder?.('AHA111')}
              className="flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              <ShoppingCart className="h-4 w-4" />
              <span>Pesan Lisensi Modul Sekarang</span>
            </button>

            {onRequestExtend && (
              <button
                type="button"
                onClick={onRequestExtend}
                className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-xs font-bold text-emerald-900 shadow-sm transition hover:bg-emerald-50 dark:border-emerald-700 dark:bg-[#031C13] dark:text-emerald-200 dark:hover:bg-emerald-950/60"
              >
                <span>Perpanjang / Cek Pesanan</span>
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
