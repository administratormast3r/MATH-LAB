import React from 'react';
import { Check, Lock } from 'lucide-react';
import { ALL_LAB_IDS, LAB_CATALOG, type LabId } from '../types/license';
import { normalizeAllowedLabs } from '../services/licenseApi';

interface LabSelectorGridProps {
  value: LabId[];
  onChange: (next: LabId[]) => void;
  disabled?: boolean;
  compact?: boolean;
}

export const LabSelectorGrid: React.FC<LabSelectorGridProps> = ({
  value,
  onChange,
  disabled = false,
  compact = false,
}) => {
  const activeSet = new Set(value);
  const allActive = ALL_LAB_IDS.every((id) => activeSet.has(id));

  const toggleLab = (labId: LabId) => {
    if (disabled) return;
    if (activeSet.has(labId)) {
      onChange(value.filter((id) => id !== labId));
    } else {
      onChange([...value, labId]);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          Modul LAB Aktif ({value.length}/{ALL_LAB_IDS.length})
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled || allActive}
            onClick={() => onChange([...ALL_LAB_IDS])}
            className="min-h-[28px] rounded-md border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-900 transition-colors hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-200 dark:hover:bg-emerald-900"
          >
            Semua (9)
          </button>
          <button
            type="button"
            disabled={disabled || value.length === 0}
            onClick={() => onChange([])}
            className="min-h-[28px] rounded-md border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 transition-colors hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-200/80 dark:hover:bg-emerald-900"
          >
            Kosongkan
          </button>
        </div>
      </div>

      <div className={`grid gap-1.5 ${compact ? 'grid-cols-3' : 'grid-cols-3'}`}>
        {LAB_CATALOG.map((lab) => {
          const enabled = activeSet.has(lab.id);
          return (
            <button
              key={lab.id}
              type="button"
              disabled={disabled}
              onClick={() => toggleLab(lab.id)}
              aria-pressed={enabled}
              title={`${lab.title}: ${enabled ? 'Aktif (klik untuk nonaktifkan)' : 'Nonaktif (klik untuk aktifkan)'}`}
              className={`flex min-h-[34px] items-center justify-between gap-1.5 rounded-md border px-2.5 py-1 text-left font-mono text-[11px] font-semibold transition-colors disabled:opacity-60 ${
                enabled
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60'
                  : 'border-slate-200 bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-500 dark:hover:text-slate-300'
              }`}
            >
              <span className="truncate">{lab.shortLabel} LAB</span>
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

interface InlineLabStripProps {
  licenseKey: string;
  allowedLabs?: LabId[];
  canToggle: boolean;
  busy?: boolean;
  onToggleLab?: (licenseKey: string, labId: LabId, nextEnabled: boolean) => Promise<void>;
}

export const InlineLabStrip: React.FC<InlineLabStripProps> = ({
  licenseKey,
  allowedLabs,
  canToggle,
  busy = false,
  onToggleLab,
}) => {
  const normalized = normalizeAllowedLabs(allowedLabs);
  const activeSet = new Set(normalized);

  return (
    <div className="mt-3 rounded-lg border border-emerald-200/80 bg-[#F2F7F4] p-2.5 dark:border-emerald-800/70 dark:bg-[#031A12]">
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-slate-700 dark:text-slate-300">
          Akses Modul LAB
        </span>
        <span className="font-mono font-semibold tabular-nums text-slate-600 dark:text-slate-400">
          {normalized.length}/{ALL_LAB_IDS.length} aktif
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1 sm:grid-cols-5">
        {LAB_CATALOG.map((lab) => {
          const enabled = activeSet.has(lab.id);
          return (
            <button
              key={lab.id}
              type="button"
              disabled={busy || !canToggle || !onToggleLab}
              onClick={() => onToggleLab && void onToggleLab(licenseKey, lab.id, !enabled)}
              title={
                canToggle
                  ? `${lab.title}: ${enabled ? 'Aktif — klik untuk nonaktifkan' : 'Nonaktif — klik untuk aktifkan'}`
                  : `${lab.title}: ${enabled ? 'Aktif' : 'Nonaktif'}`
              }
              className={`inline-flex min-h-[26px] items-center justify-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold transition-colors disabled:cursor-default ${
                enabled
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-200'
                  : 'border-slate-200 bg-white text-slate-400 line-through hover:bg-slate-100 hover:text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500'
              }`}
            >
              <span>{lab.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
