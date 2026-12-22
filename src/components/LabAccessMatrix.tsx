import React from 'react';
import { Check, Lock } from 'lucide-react';
import { type LabId } from '../types/license';
import {
  SELLABLE_MODULES,
  extractModuleCodeFromKey,
  getModuleByCode,
  type CatalogLeafModule,
} from '../data/productCatalog';
import { normalizeAllowedLabs } from '../services/licenseApi';

const SELLABLE_CODE_SET = new Set(SELLABLE_MODULES.map((m) => m.code.toUpperCase()));

/**
 * Daftar unik LabId yang dipetakan dari sub-modul yang sedang dijual (bukan dalam pengembangan).
 */
export const SELLABLE_LAB_IDS: LabId[] = Array.from(
  new Set(SELLABLE_MODULES.flatMap((m) => m.labMapping))
);

/**
 * Ambil daftar kode sub-modul yang sedang dijual & aktif pada suatu lisensi.
 * Kompatibel mundur dengan lisensi lama yang hanya menyimpan allowed_labs atau license_key ber-prefix.
 */
export function parseSellableModuleCodes(
  kodeModul?: string | null,
  licenseKey?: string | null,
  allowedLabs?: LabId[]
): string[] {
  // Jika allowed_labs secara eksplisit kosong (0 lab aktif), tidak ada sub-modul yang aktif.
  if (Array.isArray(allowedLabs) && allowedLabs.length === 0) {
    return [];
  }

  // 1) Utamakan nilai kode_modul (mendukung single "AHA111" atau multi "AHA111,AHA116")
  if (kodeModul !== undefined && kodeModul !== null && String(kodeModul).trim() !== '') {
    const rawTokens = String(kodeModul)
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    const matched = Array.from(new Set(rawTokens.filter((code) => SELLABLE_CODE_SET.has(code))));
    if (matched.length > 0) {
      return matched;
    }
  }

  // 2) Fallback: cocokkan prefix kode dari license_key jika mengarah ke sub-modul yang dijual
  if (licenseKey) {
    const keyCode = extractModuleCodeFromKey(licenseKey).toUpperCase();
    if (SELLABLE_CODE_SET.has(keyCode)) {
      const mod = getModuleByCode(keyCode);
      const hasRequiredLab =
        !Array.isArray(allowedLabs) ||
        !mod ||
        mod.labMapping.every((labId) => allowedLabs.includes(labId));
      if (hasRequiredLab) {
        return [keyCode];
      }
    }
  }

  // 3) Fallback terakhir: cek irisan allowed_labs dengan labMapping dari sub-modul yang dijual
  if (Array.isArray(allowedLabs)) {
    const activeSet = new Set(allowedLabs);
    return SELLABLE_MODULES.filter((mod) =>
      mod.labMapping.every((labId) => activeSet.has(labId))
    ).map((mod) => mod.code);
  }

  return [];
}

/**
 * Turunkan array LabId (untuk kompatibilitas Google Sheets / Code.gs) dari daftar kode sub-modul.
 */
export function deriveAllowedLabsFromModuleCodes(codes: string[]): LabId[] {
  const labSet = new Set<LabId>();
  for (const raw of codes) {
    const mod = getModuleByCode(raw);
    if (mod && mod.status === 'available') {
      mod.labMapping.forEach((id) => labSet.add(id));
    }
  }
  return Array.from(labSet);
}

/**
 * Gabungkan label nama modul dari daftar kode sub-modul yang aktif.
 */
export function formatModuleNamesFromCodes(codes: string[]): string {
  const labels = codes
    .map((code) => getModuleByCode(code))
    .filter((m): m is CatalogLeafModule => Boolean(m && m.status === 'available'))
    .map((m) => m.legacyLabel);
  return labels.join(' + ');
}

export function formatSellableModulesShortSummary(item: {
  kode_modul?: string;
  license_key?: string;
  allowed_labs?: LabId[];
}): string {
  const codes = parseSellableModuleCodes(
    item.kode_modul,
    item.license_key,
    item.allowed_labs !== undefined ? normalizeAllowedLabs(item.allowed_labs) : undefined
  );
  if (codes.length === 0) return `Nonaktif (0/${SELLABLE_MODULES.length})`;
  if (codes.length === SELLABLE_MODULES.length) {
    return `Semua (${SELLABLE_MODULES.length}/${SELLABLE_MODULES.length})`;
  }
  return codes.map((c) => getModuleByCode(c)?.name || c).join(', ');
}

export function formatSellableModulesFullSummary(item: {
  kode_modul?: string;
  license_key?: string;
  allowed_labs?: LabId[];
}): string {
  const codes = parseSellableModuleCodes(
    item.kode_modul,
    item.license_key,
    item.allowed_labs !== undefined ? normalizeAllowedLabs(item.allowed_labs) : undefined
  );
  if (codes.length === 0) return `Belum Ada Sub-Modul Aktif (0/${SELLABLE_MODULES.length})`;
  if (codes.length === SELLABLE_MODULES.length) {
    return `Semua ${SELLABLE_MODULES.length} Sub-Modul Dijual Aktif (${codes
      .map((c) => getModuleByCode(c)?.name || c)
      .join(', ')})`;
  }
  return codes.map((c) => getModuleByCode(c)?.legacyLabel || c).join(', ');
}

interface LabSelectorGridProps {
  value: LabId[];
  onChange: (next: LabId[]) => void;
  selectedModuleCodes?: string[];
  onChangeModuleCodes?: (codes: string[]) => void;
  disabled?: boolean;
  compact?: boolean;
}

export const LabSelectorGrid: React.FC<LabSelectorGridProps> = ({
  value,
  onChange,
  selectedModuleCodes,
  onChangeModuleCodes,
  disabled = false,
  compact = false,
}) => {
  const activeCodes =
    selectedModuleCodes !== undefined
      ? Array.from(
          new Set(selectedModuleCodes.map((c) => c.toUpperCase()).filter((c) => SELLABLE_CODE_SET.has(c)))
        )
      : parseSellableModuleCodes(undefined, undefined, value);

  const activeCodeSet = new Set(activeCodes);
  const allCodes = SELLABLE_MODULES.map((m) => m.code);
  const allActive = allCodes.length > 0 && allCodes.every((code) => activeCodeSet.has(code));

  const applySelection = (nextCodes: string[]) => {
    const clean = Array.from(new Set(nextCodes.filter((c) => SELLABLE_CODE_SET.has(c))));
    onChangeModuleCodes?.(clean);
    onChange(deriveAllowedLabsFromModuleCodes(clean));
  };

  const toggleModule = (mod: CatalogLeafModule) => {
    if (disabled) return;
    if (activeCodeSet.has(mod.code)) {
      applySelection(activeCodes.filter((code) => code !== mod.code));
    } else {
      applySelection([...activeCodes, mod.code]);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          Modul LAB Aktif ({activeCodes.length}/{SELLABLE_MODULES.length})
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled || allActive}
            onClick={() => applySelection(allCodes)}
            className="min-h-[28px] rounded-md border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-900 transition-colors hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-200 dark:hover:bg-emerald-900"
          >
            Semua ({SELLABLE_MODULES.length})
          </button>
          <button
            type="button"
            disabled={disabled || activeCodes.length === 0}
            onClick={() => applySelection([])}
            className="min-h-[28px] rounded-md border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 transition-colors hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-200/80 dark:hover:bg-emerald-900"
          >
            Kosongkan
          </button>
        </div>
      </div>

      <div className={`grid gap-2 ${compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {SELLABLE_MODULES.map((mod) => {
          const enabled = activeCodeSet.has(mod.code);
          return (
            <button
              key={mod.code}
              type="button"
              disabled={disabled}
              onClick={() => toggleModule(mod)}
              aria-pressed={enabled}
              title={`${mod.legacyLabel}: ${enabled ? 'Aktif (klik untuk nonaktifkan)' : 'Nonaktif (klik untuk aktifkan)'}`}
              className={`flex min-h-[46px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors disabled:opacity-60 ${
                enabled
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-950 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-100 dark:hover:bg-emerald-900/60'
                  : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <div className="min-w-0">
                <span className="block truncate text-[10px] font-semibold uppercase tracking-wide opacity-75">
                  {mod.groupName} · {mod.categoryName}
                </span>
                <span className="block truncate text-xs font-bold">
                  {mod.name}
                </span>
              </div>
              {enabled ? (
                <Check className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
              ) : (
                <Lock className="h-3.5 w-3.5 shrink-0 opacity-60" />
              )}
            </button>
          );
        })}
      </div>

      <p className="text-[10px] text-slate-500 dark:text-emerald-200/70">
        Hanya menampilkan sub-menu yang sudah tersedia dan dijual (modul dalam proses pengembangan disembunyikan).
      </p>
    </div>
  );
};

interface InlineLabStripProps {
  licenseKey: string;
  kodeModul?: string;
  allowedLabs?: LabId[];
  canToggle: boolean;
  busy?: boolean;
  onToggleLab?: (licenseKey: string, labId: LabId, nextEnabled: boolean) => Promise<void>;
  onToggleModuleCode?: (licenseKey: string, moduleCode: string, nextEnabled: boolean) => Promise<void>;
}

export const InlineLabStrip: React.FC<InlineLabStripProps> = ({
  licenseKey,
  kodeModul,
  allowedLabs,
  canToggle,
  busy = false,
  onToggleLab,
  onToggleModuleCode,
}) => {
  const normalized = normalizeAllowedLabs(allowedLabs);
  const activeCodes = parseSellableModuleCodes(kodeModul, licenseKey, normalized);
  const activeSet = new Set(activeCodes);
  const canInteract = canToggle && Boolean(onToggleModuleCode || onToggleLab);

  return (
    <div className="mt-3 rounded-lg border border-emerald-200/80 bg-[#F2F7F4] p-2.5 dark:border-emerald-800/70 dark:bg-[#031A12]">
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-slate-700 dark:text-slate-300">
          Modul LAB Aktif
        </span>
        <span className="font-mono font-semibold tabular-nums text-slate-600 dark:text-slate-400">
          {activeCodes.length}/{SELLABLE_MODULES.length} aktif
        </span>
      </div>

      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {SELLABLE_MODULES.map((mod) => {
          const enabled = activeSet.has(mod.code);
          const handleClick = () => {
            if (onToggleModuleCode) {
              void onToggleModuleCode(licenseKey, mod.code, !enabled);
            } else if (onToggleLab && mod.labMapping[0]) {
              void onToggleLab(licenseKey, mod.labMapping[0], !enabled);
            }
          };
          return (
            <button
              key={mod.code}
              type="button"
              disabled={busy || !canInteract}
              onClick={handleClick}
              title={
                canInteract
                  ? `${mod.legacyLabel}: ${enabled ? 'Aktif — klik untuk nonaktifkan' : 'Nonaktif — klik untuk aktifkan'}`
                  : `${mod.legacyLabel}: ${enabled ? 'Aktif' : 'Nonaktif'}`
              }
              className={`inline-flex min-h-[28px] items-center justify-between gap-1.5 rounded border px-2 py-1 text-[11px] font-semibold transition-colors disabled:cursor-default ${
                enabled
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-200'
                  : 'border-slate-200 bg-white text-slate-400 line-through hover:bg-slate-100 hover:text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500'
              }`}
            >
              <span className="truncate">{mod.name}</span>
              {enabled ? (
                <Check className="h-3 w-3 shrink-0 text-emerald-700 dark:text-emerald-400" />
              ) : (
                <Lock className="h-3 w-3 shrink-0 opacity-60" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
