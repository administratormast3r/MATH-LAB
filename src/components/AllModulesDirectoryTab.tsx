import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Compass,
  FolderTree,
  Grid3X3,
  HelpCircle,
  Layers,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  MODULE_CATALOG_GROUPS,
  PRICE_PER_MODULE_PER_YEAR,
  type CatalogGroupNode,
  type CatalogLeafModule,
} from '../data/productCatalog';
import type { LabId } from '../types/license';

interface AllModulesDirectoryTabProps {
  groups?: CatalogGroupNode[];
  accentColor: string;
  availableBadgeText?: string;
  comingSoonText?: string;
  onOrderModule: (module: CatalogLeafModule, labs: LabId[]) => void;
  onBackHome: () => void;
}

function getGroupIcon(groupId: string) {
  if (groupId.includes('geo')) return Compass;
  if (groupId.includes('matrix')) return Grid3X3;
  if (groupId.includes('stat')) return BarChart3;
  return HelpCircle;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const AllModulesDirectoryTab: React.FC<AllModulesDirectoryTabProps> = ({
  groups,
  accentColor,
  availableBadgeText = 'Siap Dipesan',
  comingSoonText = 'Dalam Proses Pengembangan',
  onOrderModule,
  onBackHome,
}) => {
  const catalogGroups =
    Array.isArray(groups) && groups.length > 0 ? groups : MODULE_CATALOG_GROUPS;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'coming_soon'>('all');
  const [expandedModuleIds, setExpandedModuleIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    catalogGroups.forEach((g) => {
      g.categories.forEach((c) => {
        c.modules.forEach((m) => {
          if (m.status === 'available' || m.contents.length > 0) {
            initial[m.code] = true;
          }
        });
      });
    });
    return initial;
  });

  const totals = useMemo(() => {
    let groupCount = catalogGroups.length;
    let categoryCount = 0;
    let moduleCount = 0;
    let availableModuleCount = 0;
    let subTopicCount = 0;

    catalogGroups.forEach((g) => {
      categoryCount += g.categories.length;
      g.categories.forEach((c) => {
        moduleCount += c.modules.length;
        c.modules.forEach((m) => {
          if (m.status === 'available') availableModuleCount++;
          subTopicCount += (m.contents || []).length;
        });
      });
    });

    return {
      groupCount,
      categoryCount,
      moduleCount,
      availableModuleCount,
      subTopicCount,
    };
  }, [catalogGroups]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return catalogGroups
      .filter((g) => selectedGroupId === 'all' || g.id === selectedGroupId)
      .map((g) => {
        const groupMatches =
          !q ||
          g.title.toLowerCase().includes(q) ||
          g.tagline.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q);

        const nextCategories = g.categories
          .map((cat) => {
            const catMatches =
              groupMatches ||
              cat.name.toLowerCase().includes(q) ||
              cat.description.toLowerCase().includes(q);

            const nextModules = cat.modules
              .filter((mod) => {
                if (statusFilter !== 'all' && mod.status !== statusFilter) return false;
                if (!q || catMatches) return true;
                const modMatch =
                  mod.name.toLowerCase().includes(q) ||
                  mod.summary.toLowerCase().includes(q);
                const subMatch = (mod.contents || []).some(
                  (sub) =>
                    sub.label.toLowerCase().includes(q) ||
                    (sub.description || '').toLowerCase().includes(q)
                );
                return modMatch || subMatch;
              })
              .map((mod) => {
                if (!q || catMatches || mod.name.toLowerCase().includes(q) || mod.summary.toLowerCase().includes(q)) {
                  return mod;
                }
                const matchedSubs = (mod.contents || []).filter(
                  (sub) =>
                    sub.label.toLowerCase().includes(q) ||
                    (sub.description || '').toLowerCase().includes(q)
                );
                return {
                  ...mod,
                  contents: matchedSubs.length > 0 ? matchedSubs : mod.contents,
                };
              });

            return {
              ...cat,
              modules: nextModules,
            };
          })
          .filter((cat) => cat.modules.length > 0);

        return {
          ...g,
          categories: nextCategories,
        };
      })
      .filter((g) => g.categories.length > 0);
  }, [catalogGroups, searchQuery, selectedGroupId, statusFilter]);

  const setAllExpanded = (expanded: boolean) => {
    const next: Record<string, boolean> = {};
    catalogGroups.forEach((g) => {
      g.categories.forEach((c) => {
        c.modules.forEach((m) => {
          next[m.code] = expanded;
        });
      });
    });
    setExpandedModuleIds(next);
  };

  const toggleModuleExpanded = (moduleCode: string) => {
    setExpandedModuleIds((prev) => ({
      ...prev,
      [moduleCode]: !prev[moduleCode],
    }));
  };

  return (
    <main className="flex-1 py-10 sm:py-12">
      <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
        {/* Tajuk Halaman Informasi Hierarki Modul */}
        <section className="rounded-2xl border border-emerald-950/10 bg-white/95 p-6 shadow-sm backdrop-blur-md sm:p-8 dark:border-emerald-800/70 dark:bg-[#062117]/95">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#065F46] dark:text-emerald-300">
                <FolderTree className="h-4 w-4" />
                <span>Peta Kurikulum &amp; Struktur Modul</span>
              </div>
              <h1
                className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white"
                style={{ textWrap: 'balance' }}
              >
                Informasi Lengkap Modul Utama, Modul Induk &amp; Sub-Sub Modul
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-emerald-100/80">
                Telusuri seluruh susunan laboratorium pembelajaran AHA MATH LAB dari tingkat Modul Utama, sub-menu kategori, daftar Modul Induk siap pakai maupun dalam pengembangan, hingga rincian sub-sub topik eksperimen di setiap workbook Excel VBA.
              </p>
            </div>

            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-emerald-50 hover:text-[#064E3B] whitespace-nowrap dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-100 dark:hover:bg-emerald-900/50"
            >
              <span>Kembali ke Beranda</span>
            </button>
          </div>

          {/* Ringkasan Angka 3 Tingkat — Tipografi Bersih Tanpa Pill Clutter */}
          <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-emerald-950/10 pt-5 sm:grid-cols-4 dark:border-emerald-900/70">
            <div>
              <dt className="text-xs text-slate-500 dark:text-emerald-200/70">
                Tingkat 1 · Modul Utama
              </dt>
              <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {totals.groupCount}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-emerald-200/70">
                Kategori / Sub-Menu
              </dt>
              <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {totals.categoryCount}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-emerald-200/70">
                Tingkat 2 · Modul Induk
              </dt>
              <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {totals.moduleCount}{' '}
                <span className="font-sans text-xs font-semibold text-[#065F46] dark:text-emerald-300">
                  ({totals.availableModuleCount} siap)
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-emerald-200/70">
                Tingkat 3 · Sub-Sub Modul
              </dt>
              <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {totals.subTopicCount}
              </dd>
            </div>
          </dl>
        </section>

        {/* Bilah Pencarian & Filter */}
        <section className="rounded-2xl border border-slate-200 bg-white/95 p-4 backdrop-blur-md sm:p-5 dark:border-emerald-800/70 dark:bg-[#062117]/95">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari Modul Utama, Modul Induk, atau Sub-Sub Modul (misal: Transformasi, Rotasi, Sumbu X, Matriks)..."
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-9 pl-10 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:placeholder:text-emerald-200/40"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-emerald-200"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: 'Semua Status' },
                  { id: 'available', label: availableBadgeText },
                  { id: 'coming_soon', label: 'Pengembangan' },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    statusFilter === st.id
                      ? 'border-transparent text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-100'
                  }`}
                  style={statusFilter === st.id ? { backgroundColor: accentColor } : undefined}
                >
                  {st.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setAllExpanded(true)}
                className="min-h-[36px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-emerald-800 dark:text-emerald-200 dark:hover:bg-emerald-900/40"
              >
                Buka Semua
              </button>
              <button
                type="button"
                onClick={() => setAllExpanded(false)}
                className="min-h-[36px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-emerald-800 dark:text-emerald-200 dark:hover:bg-emerald-900/40"
              >
                Ringkas
              </button>
            </div>
          </div>

          {/* Filter Tab Modul Utama */}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5 dark:border-emerald-900/60">
            <button
              type="button"
              onClick={() => setSelectedGroupId('all')}
              className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedGroupId === 'all'
                  ? 'border-transparent text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-100'
              }`}
              style={selectedGroupId === 'all' ? { backgroundColor: accentColor } : undefined}
            >
              Semua Modul Utama ({catalogGroups.length})
            </button>
            {catalogGroups.map((g) => {
              const Icon = getGroupIcon(g.id);
              const active = selectedGroupId === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedGroupId(g.id)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'border-transparent text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-100'
                  }`}
                  style={active ? { backgroundColor: accentColor } : undefined}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{g.title}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Daftar Lengkap 3 Tingkat: Modul Utama -> Kategori -> Modul Induk -> Sub-Sub Modul */}
        {filteredGroups.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-emerald-800 dark:bg-[#062117]">
            <BookOpen className="mx-auto h-8 w-8 text-slate-400 dark:text-emerald-300/60" />
            <p className="mt-3 text-sm font-bold text-slate-800 dark:text-white">
              Tidak ada modul yang cocok dengan pencarian Anda.
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-emerald-200/70">
              Coba hapus kata kunci atau pilih filter Semua Modul Utama.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedGroupId('all');
                setStatusFilter('all');
              }}
              className="mt-4 inline-flex min-h-[38px] items-center rounded-lg px-4 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: accentColor }}
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {filteredGroups.map((group, groupIdx) => {
              const Icon = getGroupIcon(group.id);
              const groupModuleCount = group.categories.reduce(
                (acc, c) => acc + c.modules.length,
                0
              );
              const groupSubCount = group.categories.reduce(
                (acc, c) =>
                  acc + c.modules.reduce((subAcc, m) => subAcc + (m.contents || []).length, 0),
                0
              );

              return (
                <section
                  key={group.id}
                  className="overflow-hidden rounded-2xl border border-emerald-950/10 bg-white/95 shadow-sm backdrop-blur-md dark:border-emerald-800/80 dark:bg-[#062117]/95"
                >
                  {/* Header Tingkat 1: Modul Utama */}
                  <div className="border-b border-slate-200 bg-slate-50/70 px-6 py-5 dark:border-emerald-900/70 dark:bg-[#041D14]">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-white text-[#064E3B] dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-300">
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold">
                            <span className="font-mono text-slate-500 dark:text-emerald-300/75">
                              MODUL UTAMA {String(groupIdx + 1).padStart(2, '0')}
                            </span>
                            <span className="text-slate-300 dark:text-emerald-800" aria-hidden="true">
                              ·
                            </span>
                            <span
                              className={
                                group.status === 'available'
                                  ? 'text-[#065F46] dark:text-emerald-300'
                                  : 'text-amber-700 dark:text-amber-300'
                              }
                            >
                              {group.status === 'available'
                                ? availableBadgeText
                                : comingSoonText}
                            </span>
                          </div>
                          <h2 className="mt-0.5 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                            {group.title}
                          </h2>
                          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-emerald-100/80">
                            {group.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-600 dark:text-emerald-200/80">
                        <span>{group.categories.length} Kategori</span>
                        <span aria-hidden="true">·</span>
                        <span>{groupModuleCount} Modul Induk</span>
                        <span aria-hidden="true">·</span>
                        <span>{groupSubCount} Sub-Sub</span>
                      </div>
                    </div>
                  </div>

                  {/* Daftar Kategori & Tingkat 2 (Modul Induk) */}
                  <div className="divide-y divide-slate-200 dark:divide-emerald-900/70">
                    {group.categories.map((category, catIdx) => (
                      <div key={category.id} className="p-6">
                        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                              <span className="font-mono text-[11px] font-bold text-slate-400 dark:text-emerald-300/65">
                                {String(groupIdx + 1)}.{catIdx + 1}
                              </span>
                              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                                {category.name}
                              </h3>
                              <span aria-hidden="true" className="text-slate-300 dark:text-emerald-800">
                                ·
                              </span>
                              <span
                                className={`text-[11px] font-semibold ${
                                  category.status === 'available'
                                    ? 'text-[#065F46] dark:text-emerald-300'
                                    : 'text-amber-700 dark:text-amber-300'
                                }`}
                              >
                                {category.status === 'available'
                                  ? availableBadgeText
                                  : comingSoonText}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-600 dark:text-emerald-100/75">
                              {category.description}
                            </p>
                          </div>
                        </div>

                        {/* Daftar Modul Induk dalam Kategori */}
                        <div className="space-y-3">
                          {category.modules.map((mod, modIdx) => {
                            const isAvailable = mod.status === 'available';
                            const isExpanded = Boolean(expandedModuleIds[mod.code]);
                            const subTopics = mod.contents || [];

                            return (
                              <div
                                key={mod.code}
                                className="rounded-xl border border-slate-200 bg-[#F8FBFA] transition-colors dark:border-emerald-800/70 dark:bg-[#031A12]"
                              >
                                {/* Baris Header Modul Induk */}
                                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                                  <button
                                    type="button"
                                    onClick={() => toggleModuleExpanded(mod.code)}
                                    className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                                  >
                                    {isExpanded ? (
                                      <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-emerald-300" />
                                    ) : (
                                      <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-emerald-300" />
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                        <span className="font-mono text-[11px] font-bold text-slate-400 dark:text-emerald-300/65">
                                          MODUL INDUK {String(modIdx + 1).padStart(2, '0')}
                                        </span>
                                        <span className="text-slate-300 dark:text-emerald-800" aria-hidden="true">
                                          ·
                                        </span>
                                        <span
                                          className={`text-[11px] font-bold ${
                                            isAvailable
                                              ? 'text-[#065F46] dark:text-emerald-300'
                                              : 'text-amber-700 dark:text-amber-300'
                                          }`}
                                        >
                                          {isAvailable ? availableBadgeText : comingSoonText}
                                        </span>
                                        <span className="text-slate-300 dark:text-emerald-800" aria-hidden="true">
                                          ·
                                        </span>
                                        <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-emerald-200/75">
                                          {subTopics.length > 0
                                            ? `${subTopics.length} Sub-Sub Modul`
                                            : 'Sub-Sub Segera Hadir'}
                                        </span>
                                      </div>
                                      <h4 className="mt-0.5 text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                                        {mod.name}
                                      </h4>
                                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-emerald-100/75">
                                        {mod.summary}
                                      </p>
                                    </div>
                                  </button>

                                  <div className="flex shrink-0 items-center gap-3 pl-6 sm:pl-0">
                                    {isAvailable && (
                                      <div className="text-right">
                                        <p className="font-mono text-xs font-extrabold tabular-nums text-[#064E3B] dark:text-emerald-300">
                                          {formatRupiah(mod.pricePerYear || PRICE_PER_MODULE_PER_YEAR)}
                                        </p>
                                        <p className="text-[10px] text-slate-500 dark:text-emerald-200/70">
                                          / tahun
                                        </p>
                                      </div>
                                    )}
                                    {isAvailable && (
                                      <button
                                        type="button"
                                        onClick={() => onOrderModule(mod, mod.labMapping)}
                                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap"
                                        style={{ backgroundColor: accentColor }}
                                      >
                                        <ShoppingBag className="h-3.5 w-3.5" />
                                        <span>Pesan Modul</span>
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {/* Tingkat 3: Daftar Sub-Sub Modul */}
                                {isExpanded && (
                                  <div className="border-t border-slate-200/80 bg-white px-4 py-3.5 dark:border-emerald-900/60 dark:bg-[#051F16]">
                                    <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-emerald-200/70">
                                      <Layers className="h-3.5 w-3.5" />
                                      <span>Daftar Sub-Sub Modul ({mod.name})</span>
                                    </div>

                                    {subTopics.length > 0 ? (
                                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                        {subTopics.map((sub, subIdx) => (
                                          <div
                                            key={sub.id}
                                            className="flex items-start gap-2.5 rounded-lg border border-slate-200/90 bg-slate-50/70 px-3 py-2 text-xs dark:border-emerald-800/60 dark:bg-[#031A12]"
                                          >
                                            <span className="mt-0.5 font-mono text-[11px] font-bold tabular-nums text-[#065F46] dark:text-emerald-400">
                                              {String(subIdx + 1).padStart(2, '0')}
                                            </span>
                                            <div className="min-w-0">
                                              <p className="font-semibold text-slate-800 dark:text-emerald-50">
                                                {sub.label}
                                              </p>
                                              {sub.description && (
                                                <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-emerald-200/70">
                                                  {sub.description}
                                                </p>
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <p className="text-xs italic text-slate-500 dark:text-emerald-200/70">
                                        Rincian sub-sub sheet eksperimen sedang disiapkan oleh tim pengembang AHA MATH LAB.
                                      </p>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* Ajakan Bawah */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-950/10 bg-white/95 p-6 dark:border-emerald-800/70 dark:bg-[#062117]/95">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Siap menggunakan modul interaktif AHA MATH LAB di kelas?
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-emerald-100/75">
              Pilih modul yang tersedia, nikmati diskon paket bundel atau kode promo, dan terima file Excel VBA langsung ke email Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const firstReady =
                catalogGroups
                  .flatMap((g) => g.categories)
                  .flatMap((c) => c.modules)
                  .find((m) => m.status === 'available') || null;
              if (firstReady) {
                onOrderModule(firstReady, firstReady.labMapping);
              } else {
                onBackHome();
              }
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg px-5 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 whitespace-nowrap"
            style={{ backgroundColor: accentColor }}
          >
            <span>Lanjut ke Pemesanan Lisensi</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      </div>
    </main>
  );
};
