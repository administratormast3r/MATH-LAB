import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FolderPlus,
  Layers,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  cloneCatalogGroups,
  MODULE_CATALOG_GROUPS,
  PRICE_PER_MODULE_PER_YEAR,
  type CatalogCategoryNode,
  type CatalogGroupNode,
  type CatalogItemStatus,
  type CatalogLeafModule,
} from '../data/productCatalog';

interface CatalogHierarchyEditorProps {
  groups: CatalogGroupNode[];
  onChange: (next: CatalogGroupNode[]) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
  groupPrefixes?: Record<string, string>;
  moduleSegmentPrefixes?: Record<string, string>;
  onChangeModuleSegmentPrefixes?: (next: Record<string, string>) => void;
  subTopicPrefixes?: Record<string, string>;
  modulePrefixes?: Record<string, string>;
  onChangeModulePrefixes?: (next: Record<string, string>) => void;
}

function makeSlug(text: string): string {
  return (
    String(text || 'item')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'item'
  );
}

export const CatalogHierarchyEditor: React.FC<CatalogHierarchyEditorProps> = ({
  groups,
  onChange,
  onToast,
  groupPrefixes = {},
  moduleSegmentPrefixes = {},
  onChangeModuleSegmentPrefixes,
  subTopicPrefixes = {},
  modulePrefixes = {},
  onChangeModulePrefixes,
}) => {
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    if (groups[0]) init[groups[0].id] = true;
    return init;
  });
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    const firstCat = groups[0]?.categories?.[0];
    if (firstCat) init[firstCat.id] = true;
    return init;
  });
  const [expandedMods, setExpandedMods] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    const firstMod = groups[0]?.categories?.[0]?.modules?.[0];
    if (firstMod) init[firstMod.id] = true;
    return init;
  });
  const [newSubTopicText, setNewSubTopicText] = useState<Record<string, string>>({});

  const inputClass =
    'min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 transition-colors focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:placeholder:text-emerald-200/40';
  const labelClass = 'mb-1 block text-[11px] font-semibold text-slate-600 dark:text-emerald-200/80';

  const toggle = (
    setter: React.Dispatch<React.SetStateAction<Record<string, boolean>>>,
    id: string
  ) => {
    setter((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const updateGroup = (groupIdx: number, patch: Partial<CatalogGroupNode>) => {
    onChange(
      groups.map((g, i) => (i === groupIdx ? { ...g, ...patch } : g))
    );
  };

  const handleAddGroup = () => {
    const nextCode = String(groups.length + 1);
    const id = `lab-baru-${Date.now()}`;
    const catId = `cat-baru-${Date.now()}`;
    const modId = `mod-baru-${Date.now()}`;
    const newGroup: CatalogGroupNode = {
      id,
      code: nextCode,
      shortTitle: `LAB ${nextCode}`,
      title: `LAB BARU ${nextCode}`,
      tagline: 'Deskripsi singkat laboratorium baru',
      description: 'Penjelasan mengenai fokus pembelajaran laboratorium ini.',
      status: 'coming_soon',
      badgeText: 'Dalam Proses Pengembangan',
      categories: [
        {
          id: catId,
          code: `${nextCode}1`,
          name: 'Sub-Menu Baru',
          description: 'Deskripsi kategori/sub-menu.',
          status: 'coming_soon',
          pricePerYear: PRICE_PER_MODULE_PER_YEAR,
          labMapping: ['GEO_LAB'],
          modules: [
            {
              code: `AHA${nextCode}11`,
              id: modId,
              name: 'Modul Baru',
              groupCode: nextCode,
              groupName: `LAB BARU ${nextCode}`,
              categoryCode: '1',
              categoryName: 'Sub-Menu Baru',
              status: 'coming_soon',
              pricePerYear: PRICE_PER_MODULE_PER_YEAR,
              summary: 'Ringkasan materi modul ini.',
              contents: [],
              labMapping: ['GEO_LAB'],
              legacyLabel: `LAB BARU ${nextCode} → Sub-Menu Baru → Modul Baru`,
            },
          ],
        },
      ],
    };
    onChange([...groups, newGroup]);
    setExpandedGroups((prev) => ({ ...prev, [id]: true }));
    setExpandedCats((prev) => ({ ...prev, [catId]: true }));
    setExpandedMods((prev) => ({ ...prev, [modId]: true }));
  };

  const handleRemoveGroup = (groupIdx: number) => {
    if (groups.length <= 1) {
      onToast('error', 'Minimal harus ada 1 grup laboratorium di katalog.');
      return;
    }
    onChange(groups.filter((_, i) => i !== groupIdx));
  };

  const updateCategory = (
    groupIdx: number,
    catIdx: number,
    patch: Partial<CatalogCategoryNode>
  ) => {
    onChange(
      groups.map((g, gi) =>
        gi !== groupIdx
          ? g
          : {
              ...g,
              categories: g.categories.map((c, ci) =>
                ci === catIdx ? { ...c, ...patch } : c
              ),
            }
      )
    );
  };

  const handleAddCategory = (groupIdx: number) => {
    const group = groups[groupIdx];
    const nextNum = group.categories.length + 1;
    const catId = `cat-${makeSlug(group.shortTitle)}-${Date.now()}`;
    const newCat: CatalogCategoryNode = {
      id: catId,
      code: `${group.code}${nextNum}`,
      name: `Sub-Menu ${nextNum}`,
      description: 'Deskripsi singkat sub-menu ini.',
      status: group.status === 'available' ? 'available' : 'coming_soon',
      pricePerYear: PRICE_PER_MODULE_PER_YEAR,
      labMapping: ['GEO_LAB'],
      modules: [],
    };
    onChange(
      groups.map((g, gi) =>
        gi !== groupIdx ? g : { ...g, categories: [...g.categories, newCat] }
      )
    );
    setExpandedGroups((prev) => ({ ...prev, [group.id]: true }));
    setExpandedCats((prev) => ({ ...prev, [catId]: true }));
  };

  const handleRemoveCategory = (groupIdx: number, catIdx: number) => {
    onChange(
      groups.map((g, gi) =>
        gi !== groupIdx
          ? g
          : { ...g, categories: g.categories.filter((_, ci) => ci !== catIdx) }
      )
    );
  };

  const updateModule = (
    groupIdx: number,
    catIdx: number,
    modIdx: number,
    patch: Partial<CatalogLeafModule>
  ) => {
    onChange(
      groups.map((g, gi) =>
        gi !== groupIdx
          ? g
          : {
              ...g,
              categories: g.categories.map((c, ci) =>
                ci !== catIdx
                  ? c
                  : {
                      ...c,
                      modules: c.modules.map((m, mi) => {
                        if (mi !== modIdx) return m;
                        const updated = { ...m, ...patch };
                        updated.groupName = g.title || g.shortTitle;
                        updated.categoryName = c.name;
                        updated.legacyLabel = `${updated.groupName} → ${updated.categoryName} → ${updated.name}`;
                        return updated;
                      }),
                    }
              ),
            }
      )
    );
  };

  const handleAddModule = (groupIdx: number, catIdx: number) => {
    const group = groups[groupIdx];
    const cat = group.categories[catIdx];
    const nextNum = cat.modules.length + 1;
    const modId = `mod-${Date.now()}`;
    const codeSuffix = String(nextNum).slice(-1);
    const code = `AHA${cat.code.slice(0, 2).padEnd(2, '0')}${codeSuffix}`.toUpperCase();
    const newMod: CatalogLeafModule = {
      code,
      id: modId,
      name: `Modul Baru ${nextNum}`,
      groupCode: group.code,
      groupName: group.title || group.shortTitle,
      categoryCode: String(catIdx + 1),
      categoryName: cat.name,
      status: 'coming_soon',
      pricePerYear: cat.pricePerYear || PRICE_PER_MODULE_PER_YEAR,
      summary: 'Ringkasan fitur interaktif modul.',
      contents: [],
      labMapping: cat.labMapping || ['FUNCTION_LAB'],
      legacyLabel: `${group.title || group.shortTitle} → ${cat.name} → Modul Baru ${nextNum}`,
    };
    onChange(
      groups.map((g, gi) =>
        gi !== groupIdx
          ? g
          : {
              ...g,
              categories: g.categories.map((c, ci) =>
                ci !== catIdx ? c : { ...c, modules: [...c.modules, newMod] }
              ),
            }
      )
    );
    setExpandedCats((prev) => ({ ...prev, [cat.id]: true }));
    setExpandedMods((prev) => ({ ...prev, [modId]: true }));
  };

  const handleRemoveModule = (groupIdx: number, catIdx: number, modIdx: number) => {
    onChange(
      groups.map((g, gi) =>
        gi !== groupIdx
          ? g
          : {
              ...g,
              categories: g.categories.map((c, ci) =>
                ci !== catIdx
                  ? c
                  : { ...c, modules: c.modules.filter((_, mi) => mi !== modIdx) }
              ),
            }
      )
    );
  };

  const handleAddSubTopic = (groupIdx: number, catIdx: number, modIdx: number, modId: string) => {
    const label = String(newSubTopicText[modId] || '').trim();
    if (!label) return;
    const mod = groups[groupIdx].categories[catIdx].modules[modIdx];
    const nextContents = [
      ...(mod.contents || []),
      { id: `${makeSlug(label)}-${Date.now().toString(36)}`, label },
    ];
    updateModule(groupIdx, catIdx, modIdx, { contents: nextContents });
    setNewSubTopicText((prev) => ({ ...prev, [modId]: '' }));
  };

  const handleUpdateSubTopic = (
    groupIdx: number,
    catIdx: number,
    modIdx: number,
    subIdx: number,
    label: string
  ) => {
    const mod = groups[groupIdx].categories[catIdx].modules[modIdx];
    const nextContents = (mod.contents || []).map((s, si) =>
      si === subIdx ? { ...s, label } : s
    );
    updateModule(groupIdx, catIdx, modIdx, { contents: nextContents });
  };

  const handleRemoveSubTopic = (
    groupIdx: number,
    catIdx: number,
    modIdx: number,
    subIdx: number
  ) => {
    const mod = groups[groupIdx].categories[catIdx].modules[modIdx];
    const nextContents = (mod.contents || []).filter((_, si) => si !== subIdx);
    updateModule(groupIdx, catIdx, modIdx, { contents: nextContents });
  };

  const totalCategories = groups.reduce((acc, g) => acc + g.categories.length, 0);
  const totalModules = groups.reduce(
    (acc, g) => acc + g.categories.reduce((ca, c) => ca + c.modules.length, 0),
    0
  );
  const totalSubTopics = groups.reduce(
    (acc, g) =>
      acc +
      g.categories.reduce(
        (ca, c) => ca + c.modules.reduce((ma, m) => ma + (m.contents?.length || 0), 0),
        0
      ),
    0
  );

  return (
    <section className="rounded-xl border border-slate-200 bg-white/95 p-5 backdrop-blur-md dark:border-emerald-800/80 dark:bg-[#062117]/95">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <Layers className="h-4 w-4" />
            <span>Editor Hierarki Katalog Modul</span>
          </div>
          <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
            Pengaturan Laboratorium, Sub-Menu, Modul &amp; Sub-Sub Topik
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-emerald-200/70">
            Saat ini: <strong>{groups.length}</strong> lab utama ·{' '}
            <strong>{totalCategories}</strong> sub-menu · <strong>{totalModules}</strong> modul ·{' '}
            <strong>{totalSubTopics}</strong> sub-sub topik. Perubahan langsung memengaruhi
            katalog konsumen, alur pemesanan, dan arsip sheet.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              onChange(cloneCatalogGroups(MODULE_CATALOG_GROUPS));
              onToast('success', 'Katalog modul dikembalikan ke struktur bawaan. Klik Simpan untuk menerapkan.');
            }}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Bawaan</span>
          </button>
          <button
            type="button"
            onClick={handleAddGroup}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-3.5 text-xs font-semibold text-white hover:bg-[#065F46]"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            <span>Tambah Lab Utama</span>
          </button>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {groups.map((group, gi) => {
          const isGroupOpen = Boolean(expandedGroups[group.id]);
          return (
            <div
              key={group.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 dark:border-emerald-800/80 dark:bg-[#031A12]"
            >
              {/* Header Grup */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 dark:border-emerald-800/70 dark:bg-[#07281C]">
                <button
                  type="button"
                  onClick={() => toggle(setExpandedGroups, group.id)}
                  className="flex flex-1 items-center gap-2 text-left"
                >
                  {isGroupOpen ? (
                    <ChevronDown className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  )}
                  <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    #{group.code}
                  </span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {group.title || group.shortTitle}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      group.status === 'available'
                        ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200'
                        : 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200'
                    }`}
                  >
                    {group.status === 'available' ? 'Tersedia' : 'Dalam Proses Pengembangan'}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-emerald-200/60">
                    ({group.categories.length} sub-menu)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRemoveGroup(gi)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400"
                  title="Hapus Lab Utama"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              {isGroupOpen && (
                <div className="space-y-4 p-4">
                  {/* Form Grup */}
                  <div className="grid gap-3 md:grid-cols-4">
                    <div>
                      <label className={labelClass}>Judul Lab</label>
                      <input
                        type="text"
                        value={group.title}
                        onChange={(e) =>
                          updateGroup(gi, { title: e.target.value, shortTitle: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Status Lab</label>
                      <select
                        value={group.status}
                        onChange={(e) => {
                          const status = e.target.value as CatalogItemStatus;
                          updateGroup(gi, {
                            status,
                            badgeText:
                              status === 'available'
                                ? 'Tersedia'
                                : 'Dalam Proses Pengembangan',
                          });
                        }}
                        className={inputClass}
                      >
                        <option value="available">Tersedia</option>
                        <option value="coming_soon">Dalam Proses Pengembangan</option>
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <label className={labelClass}>Label Badge</label>
                      <input
                        type="text"
                        value={group.badgeText}
                        onChange={(e) => updateGroup(gi, { badgeText: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className={labelClass}>Tagline</label>
                      <input
                        type="text"
                        value={group.tagline}
                        onChange={(e) => updateGroup(gi, { tagline: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className={labelClass}>Deskripsi</label>
                      <input
                        type="text"
                        value={group.description}
                        onChange={(e) => updateGroup(gi, { description: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {/* Daftar Kategori / Sub-Menu */}
                  <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-emerald-800/70">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-emerald-200">
                        Sub-Menu di dalam {group.title || group.shortTitle}
                      </h4>
                      <button
                        type="button"
                        onClick={() => handleAddCategory(gi)}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Tambah Sub-Menu</span>
                      </button>
                    </div>

                    {group.categories.map((cat, ci) => {
                      const isCatOpen = Boolean(expandedCats[cat.id]);
                      return (
                        <div
                          key={cat.id}
                          className="rounded-lg border border-slate-200 bg-white dark:border-emerald-800/70 dark:bg-[#062117]"
                        >
                          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-2.5 dark:border-emerald-800/50">
                            <button
                              type="button"
                              onClick={() => toggle(setExpandedCats, cat.id)}
                              className="flex flex-1 items-center gap-2 text-left"
                            >
                              {isCatOpen ? (
                                <ChevronDown className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                              )}
                              <span className="text-xs font-bold text-slate-900 dark:text-white">
                                {cat.name}
                              </span>
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                  cat.status === 'available'
                                    ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200'
                                    : 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200'
                                }`}
                              >
                                {cat.status === 'available' ? 'Tersedia' : 'Pengembangan'}
                              </span>
                              <span className="text-[10px] text-slate-500 dark:text-emerald-200/60">
                                {cat.modules.length} modul
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveCategory(gi, ci)}
                              className="inline-flex h-7 w-7 items-center justify-center rounded border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400"
                              title="Hapus Sub-Menu"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>

                          {isCatOpen && (
                            <div className="space-y-3 p-3">
                              <div className="grid gap-2.5 md:grid-cols-3">
                                <div>
                                  <label className={labelClass}>Nama Sub-Menu</label>
                                  <input
                                    type="text"
                                    value={cat.name}
                                    onChange={(e) =>
                                      updateCategory(gi, ci, { name: e.target.value })
                                    }
                                    className={inputClass}
                                  />
                                </div>
                                <div>
                                  <label className={labelClass}>Status Sub-Menu</label>
                                  <select
                                    value={cat.status}
                                    onChange={(e) =>
                                      updateCategory(gi, ci, {
                                        status: e.target.value as CatalogItemStatus,
                                      })
                                    }
                                    className={inputClass}
                                  >
                                    <option value="available">Tersedia</option>
                                    <option value="coming_soon">Dalam Proses Pengembangan</option>
                                  </select>
                                </div>
                                <div>
                                  <label className={labelClass}>Harga Default / Thn (Rp)</label>
                                  <input
                                    type="number"
                                    min={0}
                                    value={cat.pricePerYear}
                                    onChange={(e) =>
                                      updateCategory(gi, ci, {
                                        pricePerYear: Math.max(0, Number(e.target.value) || 0),
                                      })
                                    }
                                    className={inputClass}
                                  />
                                </div>
                                <div className="md:col-span-3">
                                  <label className={labelClass}>Deskripsi Sub-Menu</label>
                                  <input
                                    type="text"
                                    value={cat.description}
                                    onChange={(e) =>
                                      updateCategory(gi, ci, { description: e.target.value })
                                    }
                                    className={inputClass}
                                  />
                                </div>
                              </div>

                              {/* Daftar Modul */}
                              <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-emerald-800/50">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-bold text-slate-700 dark:text-emerald-200">
                                    Modul &amp; Sub-Sub Topik di {cat.name}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleAddModule(gi, ci)}
                                    className="inline-flex min-h-[28px] items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-2 text-[10px] font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200"
                                  >
                                    <Plus className="h-3 w-3" />
                                    <span>Tambah Modul</span>
                                  </button>
                                </div>

                                {cat.modules.map((mod, mi) => {
                                  const isModOpen = Boolean(expandedMods[mod.id]);
                                  return (
                                    <div
                                      key={mod.id}
                                      className="rounded-lg border border-slate-200 bg-slate-50/80 dark:border-emerald-900 dark:bg-[#041C14]"
                                    >
                                      <div className="flex items-center justify-between gap-2 px-3 py-2">
                                        <button
                                          type="button"
                                          onClick={() => toggle(setExpandedMods, mod.id)}
                                          className="flex flex-1 flex-wrap items-center gap-2 text-left"
                                        >
                                          {isModOpen ? (
                                            <ChevronDown className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                                          ) : (
                                            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                                          )}
                                          <span className="text-xs font-semibold text-slate-900 dark:text-white">
                                            {mod.name}
                                          </span>
                                          <span
                                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                              mod.status === 'available'
                                                ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/60 dark:text-emerald-200'
                                                : 'bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200'
                                            }`}
                                          >
                                            {mod.status === 'available'
                                              ? 'Siap Dijual'
                                              : 'Dalam Proses'}
                                          </span>
                                          <span className="text-[10px] text-slate-500 dark:text-emerald-200/60">
                                            {mod.contents?.length || 0} sub-sub topik
                                          </span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveModule(gi, ci, mi)}
                                          className="inline-flex h-6 w-6 items-center justify-center rounded border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400"
                                          title="Hapus Modul"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      </div>

                                      {isModOpen && (
                                        <div className="space-y-3 border-t border-slate-200 p-3 dark:border-emerald-900">
                                          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                                            <div>
                                              <label className={labelClass}>Nama Modul</label>
                                              <input
                                                type="text"
                                                value={mod.name}
                                                onChange={(e) =>
                                                  updateModule(gi, ci, mi, { name: e.target.value })
                                                }
                                                className={inputClass}
                                              />
                                            </div>
                                            <div>
                                              <label className={labelClass}>
                                                Kode Modul Induk (Huruf/Angka · AHA + Utama + Induk + Sub)
                                              </label>
                                              <input
                                                type="text"
                                                maxLength={3}
                                                value={(() => {
                                                  const mMatch = String(mod.code || '').match(/^AHA\d\d([A-Z0-9])$/i);
                                                  const fallbackDigit = mMatch ? mMatch[1].toUpperCase() : String(mi + 1);
                                                  return (
                                                    moduleSegmentPrefixes[mod.code] ?? fallbackDigit
                                                  ).toUpperCase();
                                                })()}
                                                onChange={(e) => {
                                                  const cleaned = e.target.value
                                                    .toUpperCase()
                                                    .replace(/[^A-Z0-9]/g, '')
                                                    .slice(0, 3);
                                                  if (onChangeModuleSegmentPrefixes) {
                                                    onChangeModuleSegmentPrefixes({
                                                      ...moduleSegmentPrefixes,
                                                      [mod.code]: cleaned,
                                                    });
                                                  } else if (onChangeModulePrefixes) {
                                                    const gDigit = (groupPrefixes[group.id] || group.code || '1').toUpperCase();
                                                    const sDigit = (subTopicPrefixes[`${mod.code.toUpperCase()}::01`] || '1').toUpperCase();
                                                    onChangeModulePrefixes({
                                                      ...modulePrefixes,
                                                      [mod.code]: `AHA${gDigit}${cleaned || '1'}${sDigit}`,
                                                    });
                                                  }
                                                }}
                                                className={`${inputClass} font-mono font-bold uppercase`}
                                              />
                                              <p className="mt-1 font-mono text-[10px] text-emerald-700 dark:text-emerald-300">
                                                {(() => {
                                                  const gDigit = (groupPrefixes[group.id] || group.code || '1').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || '1';
                                                  const mMatch = String(mod.code || '').match(/^AHA\d\d([A-Z0-9])$/i);
                                                  const fallbackDigit = mMatch ? mMatch[1].toUpperCase() : String(mi + 1);
                                                  const mDigit = (moduleSegmentPrefixes[mod.code] || fallbackDigit).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || '1';
                                                  const sDigit = (subTopicPrefixes[`${mod.code.toUpperCase()}::01`] || '1').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || '1';
                                                  return `Hasil: AHA${gDigit}${mDigit}${sDigit}-XXXX-XXXX`;
                                                })()}
                                              </p>
                                            </div>
                                            <div>
                                              <label className={labelClass}>Status</label>
                                              <select
                                                value={mod.status}
                                                onChange={(e) =>
                                                  updateModule(gi, ci, mi, {
                                                    status: e.target.value as CatalogItemStatus,
                                                  })
                                                }
                                                className={inputClass}
                                              >
                                                <option value="available">Tersedia (Dijual)</option>
                                                <option value="coming_soon">
                                                  Dalam Proses Pengembangan
                                                </option>
                                              </select>
                                            </div>
                                            <div>
                                              <label className={labelClass}>Harga / Thn (Rp)</label>
                                              <input
                                                type="number"
                                                min={0}
                                                value={mod.pricePerYear}
                                                onChange={(e) =>
                                                  updateModule(gi, ci, mi, {
                                                    pricePerYear: Math.max(
                                                      0,
                                                      Number(e.target.value) || 0
                                                    ),
                                                  })
                                                }
                                                className={inputClass}
                                              />
                                            </div>
                                            <div className="sm:col-span-2 lg:col-span-4">
                                              <label className={labelClass}>Ringkasan Modul</label>
                                              <input
                                                type="text"
                                                value={mod.summary}
                                                onChange={(e) =>
                                                  updateModule(gi, ci, mi, {
                                                    summary: e.target.value,
                                                  })
                                                }
                                                className={inputClass}
                                              />
                                            </div>
                                          </div>

                                          {/* Editor Sub-Sub Topik (contents) */}
                                          <div className="rounded-lg border border-dashed border-emerald-300 bg-white p-3 dark:border-emerald-800 dark:bg-[#062117]">
                                            <p className="mb-2 text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
                                              Sub-Sub Topik / Isi di dalam {mod.name} (contoh:
                                              Terhadap Sumbu X, Dengan Sudut 90°)
                                            </p>
                                            <div className="space-y-1.5">
                                              {(mod.contents || []).map((sub, si) => (
                                                <div key={sub.id} className="flex items-center gap-2">
                                                  <span className="w-5 text-center font-mono text-[10px] text-slate-400">
                                                    {si + 1}.
                                                  </span>
                                                  <input
                                                    type="text"
                                                    value={sub.label}
                                                    onChange={(e) =>
                                                      handleUpdateSubTopic(
                                                        gi,
                                                        ci,
                                                        mi,
                                                        si,
                                                        e.target.value
                                                      )
                                                    }
                                                    className={inputClass}
                                                  />
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      handleRemoveSubTopic(gi, ci, mi, si)
                                                    }
                                                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400"
                                                    title="Hapus Sub-Sub Topik"
                                                  >
                                                    <Trash2 className="h-3 w-3" />
                                                  </button>
                                                </div>
                                              ))}
                                              {(mod.contents || []).length === 0 && (
                                                <p className="text-[11px] italic text-slate-400">
                                                  Belum ada sub-sub topik. Tambahkan di bawah.
                                                </p>
                                              )}
                                            </div>

                                            <div className="mt-2.5 flex gap-2">
                                              <input
                                                type="text"
                                                value={newSubTopicText[mod.id] || ''}
                                                onChange={(e) =>
                                                  setNewSubTopicText((prev) => ({
                                                    ...prev,
                                                    [mod.id]: e.target.value,
                                                  }))
                                                }
                                                onKeyDown={(e) => {
                                                  if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleAddSubTopic(gi, ci, mi, mod.id);
                                                  }
                                                }}
                                                placeholder="Ketik nama sub-sub topik baru..."
                                                className={inputClass}
                                              />
                                              <button
                                                type="button"
                                                onClick={() => handleAddSubTopic(gi, ci, mi, mod.id)}
                                                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#064E3B] px-3 text-xs font-semibold text-white hover:bg-[#065F46]"
                                              >
                                                <Plus className="h-3.5 w-3.5" />
                                                <span>Tambah</span>
                                              </button>
                                            </div>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}

                                {cat.modules.length === 0 && (
                                  <p className="text-[11px] italic text-slate-400">
                                    Belum ada modul di sub-menu ini.
                                  </p>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
