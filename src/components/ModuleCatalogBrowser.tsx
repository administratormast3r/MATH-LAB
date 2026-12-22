import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronRight,
  Clock,
  Compass,
  Grid3X3,
  HelpCircle,
  Layers,
  Lock,
  Sparkles,
} from 'lucide-react';
import {
  MODULE_CATALOG_GROUPS,
  type CatalogGroupNode,
  type CatalogLeafModule,
} from '../data/productCatalog';
import type { LabId } from '../types/license';

interface ModuleCatalogBrowserProps {
  onOrderModule: (module: CatalogLeafModule, labs: LabId[]) => void;
  accentColor: string;
  groups?: CatalogGroupNode[];
  availableBadgeText?: string;
  comingSoonText?: string;
  orderButtonLabel?: string;
}

function getGroupIcon(groupId: string) {
  if (groupId.includes('geo')) return Compass;
  if (groupId.includes('matrix')) return Grid3X3;
  if (groupId.includes('stat')) return BarChart3;
  return HelpCircle;
}

/**
 * Watermark & badge status "Dalam Proses Pengembangan" dengan kontras warna tinggi
 * agar jelas terlihat di mode terang maupun gelap.
 */
function DevelopmentStamp({ text }: { text: string }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden rounded-[inherit]"
    >
      <div className="-rotate-12 select-none border-2 border-amber-500/80 bg-amber-100/95 px-3.5 py-1.5 text-center shadow-sm backdrop-blur-[2px] dark:border-amber-400/90 dark:bg-amber-950/95">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[10px] font-extrabold uppercase tracking-[0.12em] text-amber-800 sm:text-[11px] dark:text-amber-300">
          <Clock className="h-3 w-3 shrink-0" />
          <span>{text}</span>
        </span>
      </div>
    </div>
  );
}

export const ModuleCatalogBrowser: React.FC<ModuleCatalogBrowserProps> = ({
  onOrderModule,
  accentColor,
  groups,
  availableBadgeText = 'Siap Dipesan',
  comingSoonText = 'Dalam Proses Pengembangan',
  orderButtonLabel = 'Pesan Modul Ini',
}) => {
  const catalogGroups =
    Array.isArray(groups) && groups.length > 0 ? groups : MODULE_CATALOG_GROUPS;
  const [activeGroupId, setActiveGroupId] = useState<string>(catalogGroups[0]?.id || 'geo-lab');
  const [activeCategoryId, setActiveCategoryId] = useState<string>(
    catalogGroups[0]?.categories?.[0]?.id || 'function-lab'
  );

  const activeGroup =
    catalogGroups.find((g) => g.id === activeGroupId) || catalogGroups[0];
  const activeCategory =
    activeGroup.categories.find((c) => c.id === activeCategoryId) || activeGroup.categories[0];

  return (
    <div className="space-y-6">
      {/* Switcher Laboratorium Utama — Desain Modern */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {catalogGroups.map((group, idx) => {
          const isAvailable = group.status === 'available';
          const isSelected = activeGroup.id === group.id;
          const Icon = getGroupIcon(group.id);
          const readyCount = group.categories.reduce(
            (sum, cat) => sum + cat.modules.filter((m) => m.status === 'available').length,
            0
          );

          return (
            <button
              key={group.id}
              type="button"
              onClick={() => {
                setActiveGroupId(group.id);
                setActiveCategoryId(group.categories[0]?.id || '');
              }}
              className={`group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border p-5 text-left transition-all duration-200 ${
                isSelected && isAvailable
                  ? 'border-transparent text-white shadow-xl ring-2 ring-emerald-500/30'
                  : isSelected && !isAvailable
                  ? 'border-amber-500 bg-amber-50 shadow-md dark:border-amber-400 dark:bg-amber-950/60'
                  : isAvailable
                  ? 'border-emerald-200 bg-white hover:-translate-y-0.5 hover:border-emerald-500 hover:shadow-md dark:border-emerald-800/80 dark:bg-[#062117] dark:hover:border-emerald-500'
                  : 'border-amber-300/80 bg-gradient-to-br from-amber-50/90 to-orange-50/70 hover:border-amber-500 dark:border-amber-700/70 dark:from-amber-950/40 dark:to-orange-950/30'
              }`}
              style={isSelected && isAvailable ? { backgroundColor: accentColor } : undefined}
            >
              <div className="flex w-full items-start justify-between gap-2">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${
                    isSelected && isAvailable
                      ? 'bg-white/15 text-white'
                      : isAvailable
                      ? 'bg-emerald-100 text-[#064E3B] dark:bg-emerald-900/70 dark:text-emerald-200'
                      : 'bg-amber-200/80 text-amber-900 dark:bg-amber-900/80 dark:text-amber-200'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span
                  className={`font-mono text-[11px] font-bold ${
                    isSelected && isAvailable
                      ? 'text-emerald-100/85'
                      : isAvailable
                      ? 'text-slate-400 dark:text-emerald-300/60'
                      : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </div>

              <div className="mt-4">
                <h3
                  className={`text-base font-extrabold tracking-tight sm:text-lg ${
                    isSelected && isAvailable
                      ? 'text-white'
                      : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {group.title}
                </h3>
                <p
                  className={`mt-1 line-clamp-2 text-[11px] leading-relaxed ${
                    isSelected && isAvailable
                      ? 'text-emerald-50/90'
                      : isAvailable
                      ? 'text-slate-600 dark:text-emerald-100/75'
                      : 'text-amber-900/80 dark:text-amber-100/80'
                  }`}
                >
                  {group.tagline}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t pt-3 text-[11px] font-bold border-current/10">
                {isAvailable ? (
                  <>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        isSelected
                          ? 'text-emerald-200'
                          : 'text-[#065F46] dark:text-emerald-300'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{readyCount} Modul {availableBadgeText}</span>
                    </span>
                    <ChevronRight
                      className={`h-4 w-4 transition-transform ${
                        isSelected ? 'translate-x-0.5 text-white' : 'text-slate-400'
                      }`}
                    />
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-800 dark:bg-amber-500/25 dark:text-amber-300">
                    <Clock className="h-3 w-3" />
                    <span>{comingSoonText}</span>
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Panel Isi Laboratorium Aktif */}
      <div className="overflow-hidden rounded-3xl border border-emerald-950/10 bg-white shadow-xl dark:border-emerald-800/70 dark:bg-[#062117]">
        {/* Header Panel */}
        <div
          className={`flex flex-wrap items-center justify-between gap-4 border-b px-6 py-5 sm:px-7 ${
            activeGroup.status === 'available'
              ? 'border-emerald-100 bg-gradient-to-r from-emerald-50/90 via-white to-teal-50/60 dark:border-emerald-900/70 dark:from-[#042419] dark:via-[#062117] dark:to-[#041E1C]'
              : 'border-amber-200 bg-gradient-to-r from-amber-50 via-orange-50/60 to-amber-50/40 dark:border-amber-800/70 dark:from-amber-950/50 dark:via-[#062117] dark:to-orange-950/30'
          }`}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <Layers
                className={`h-5 w-5 ${
                  activeGroup.status === 'available'
                    ? 'text-[#064E3B] dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              />
              <h3 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {activeGroup.title}
              </h3>
              {activeGroup.status === 'coming_soon' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-xs">
                  <Clock className="h-3 w-3" />
                  <span>{comingSoonText}</span>
                </span>
              )}
            </div>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-emerald-100/80">
              {activeGroup.description}
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-7">
          {activeGroup.status === 'available' ? (
            <div className="space-y-6">
              {/* Sub-Menu Pills (Function Lab, Plane Geometry, Solid Geometry, dst.) */}
              <div>
                <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-emerald-200/70">
                  Pilih Sub-Menu di dalam {activeGroup.title}
                </p>
                <div className="flex flex-wrap gap-2">
                  {activeGroup.categories.map((cat) => {
                    const isCatAvailable = cat.status === 'available';
                    const isCatActive = activeCategory?.id === cat.id;

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCategoryId(cat.id)}
                        className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition-all ${
                          isCatActive && isCatAvailable
                            ? 'border-transparent text-white shadow-md'
                            : isCatActive && !isCatAvailable
                            ? 'border-amber-500 bg-amber-100 text-amber-900 dark:border-amber-400 dark:bg-amber-950/80 dark:text-amber-200'
                            : isCatAvailable
                            ? 'border-emerald-200 bg-emerald-50/70 text-[#064E3B] hover:border-emerald-500 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                            : 'border-amber-300/80 bg-amber-50/70 text-amber-800 hover:border-amber-400 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-300'
                        }`}
                        style={
                          isCatActive && isCatAvailable
                            ? { backgroundColor: accentColor }
                            : undefined
                        }
                      >
                        <span>{cat.name}</span>
                        {!isCatAvailable && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-amber-800 dark:bg-amber-400/20 dark:text-amber-200">
                            <Lock className="h-2.5 w-2.5" />
                            <span>Segera</span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Detail Sub-Menu Aktif */}
              {activeCategory && (
                <div className="space-y-4 border-t border-slate-100 pt-5 dark:border-emerald-900/60">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
                        {activeCategory.name}
                      </h4>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-emerald-100/75">
                        {activeCategory.description}
                      </p>
                    </div>
                    {activeCategory.status === 'coming_soon' && (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-xs">
                        <Clock className="h-3.5 w-3.5" />
                        <span>{comingSoonText}</span>
                      </span>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {activeCategory.modules.map((mod) => {
                      const isReady = mod.status === 'available';

                      return (
                        <article
                          key={mod.id}
                          className={`group relative flex flex-col overflow-hidden rounded-2xl border p-5 transition-all duration-200 ${
                            isReady
                              ? 'border-emerald-200 bg-gradient-to-b from-white to-emerald-50/40 shadow-sm hover:-translate-y-1 hover:border-[#064E3B] hover:shadow-lg dark:border-emerald-700/80 dark:from-[#07261B] dark:to-[#051E15] dark:hover:border-emerald-400'
                              : 'border-amber-300/80 bg-gradient-to-b from-amber-50/50 to-orange-50/30 dark:border-amber-700/70 dark:from-amber-950/30 dark:to-orange-950/20'
                          }`}
                        >
                          {!isReady && <DevelopmentStamp text={comingSoonText} />}

                          <div className={`flex flex-1 flex-col ${!isReady ? 'opacity-55' : ''}`}>
                            <div className="flex items-start justify-between gap-2">
                              <h5 className="text-sm font-extrabold leading-snug text-slate-900 sm:text-base dark:text-white">
                                {mod.name}
                              </h5>
                              {isReady && (
                                <span className="inline-flex shrink-0 items-center rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#064E3B] dark:bg-emerald-900/90 dark:text-emerald-200">
                                  {availableBadgeText}
                                </span>
                              )}
                            </div>

                            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-emerald-100/75">
                              {mod.summary}
                            </p>

                            {mod.contents.length > 0 && (
                              <ul className="mt-3.5 flex-1 space-y-1.5 border-t border-slate-100 pt-3 text-[11px] font-medium text-slate-700 dark:border-emerald-900/60 dark:text-emerald-100/90">
                                {mod.contents.map((topic) => (
                                  <li key={topic.id} className="flex items-start gap-2">
                                    <span
                                      className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-white"
                                      style={{ backgroundColor: accentColor }}
                                    >
                                      <Check className="h-2.5 w-2.5" />
                                    </span>
                                    <span>{topic.label}</span>
                                  </li>
                                ))}
                              </ul>
                            )}

                            {isReady ? (
                              <div className="mt-5 border-t border-emerald-100 pt-3.5 dark:border-emerald-900/60">
                                <button
                                  type="button"
                                  onClick={() => onOrderModule(mod, mod.labMapping)}
                                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:opacity-95 hover:shadow-md"
                                  style={{ backgroundColor: accentColor }}
                                >
                                  <span>{orderButtonLabel}</span>
                                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="mt-5 border-t border-amber-200/70 pt-3 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:border-amber-800/60 dark:text-amber-300">
                                Segera Hadir
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-2xl border-2 border-dashed border-amber-400 bg-gradient-to-br from-amber-50 via-orange-50/70 to-amber-100/50 p-10 text-center dark:border-amber-500/80 dark:from-amber-950/50 dark:via-orange-950/30 dark:to-amber-950/40">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-md">
                <Clock className="h-7 w-7" />
              </div>
              <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-600 px-4 py-1 text-xs font-extrabold uppercase tracking-widest text-white shadow-sm">
                <span>{comingSoonText}</span>
              </p>
              <h4 className="mt-3 text-lg font-extrabold text-slate-900 dark:text-white">
                {activeGroup.title} sedang kami siapkan
              </h4>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-700 sm:text-sm dark:text-amber-100/85">
                Tim pengembang AHA MATH LAB sedang menyempurnakan materi interaktif untuk{' '}
                <strong>{activeGroup.title}</strong>. Silakan jelajahi modul{' '}
                <strong>GEO LAB → Function Lab</strong> yang sudah siap dipesan.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveGroupId('geo-lab');
                  setActiveCategoryId('function-lab');
                }}
                className="mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-xl px-5 py-2 text-xs font-bold text-white shadow-sm transition-opacity hover:opacity-90"
                style={{ backgroundColor: accentColor }}
              >
                <span>Lihat Modul Tersedia (GEO LAB)</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
