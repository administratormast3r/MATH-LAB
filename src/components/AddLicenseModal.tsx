import React, { useEffect, useState } from 'react';
import { Layers, Lock, RefreshCw, X } from 'lucide-react';
import { addDaysToToday, generateLicenseKey } from '../services/licenseApi';
import {
  SELLABLE_MODULES,
  getModuleByCode,
  getModulePrefix,
} from '../data/productCatalog';
import { type LabId } from '../types/license';
import { useSiteConfig } from '../services/siteConfig';
import {
  LabSelectorGrid,
  SELLABLE_LAB_IDS,
  deriveAllowedLabsFromModuleCodes,
  formatModuleNamesFromCodes,
} from './LabAccessMatrix';

interface AddLicenseModalProps {
  isOpen: boolean;
  defaultValidityDays: string;
  onClose: () => void;
  onOpenBulk?: () => void;
  onSubmit: (payload: {
    license_key: string;
    nama_klien: string;
    expired_date: string;
    allowed_labs: LabId[];
    kode_modul?: string;
    nama_modul?: string;
  }) => Promise<void>;
}

const DURATION_SHORTCUTS = [
  { label: '30 Hari', days: '30' },
  { label: '90 Hari', days: '90' },
  { label: '180 Hari', days: '180' },
  { label: '1 Tahun', days: '365' },
  { label: '2 Tahun', days: '730' },
  { label: 'Selamanya', days: '' },
];

export const AddLicenseModal: React.FC<AddLicenseModalProps> = ({
  isOpen,
  defaultValidityDays,
  onClose,
  onOpenBulk,
  onSubmit,
}) => {
  const siteConfig = useSiteConfig();
  const [moduleCode, setModuleCode] = useState<string>(SELLABLE_MODULES[0]?.code || 'AHA111');
  const [keyMode, setKeyMode] = useState<'auto' | 'custom'>('auto');
  const [customPrefix, setCustomPrefix] = useState<string>('');
  const [licenseKey, setLicenseKey] = useState('');
  const [namaKlien, setNamaKlien] = useState('');
  const [expiredDate, setExpiredDate] = useState('');
  const [selectedModuleCodes, setSelectedModuleCodes] = useState<string[]>(
    SELLABLE_MODULES[0]?.code ? [SELLABLE_MODULES[0].code] : []
  );
  const [allowedLabs, setAllowedLabs] = useState<LabId[]>(
    SELLABLE_MODULES[0]?.labMapping ? [...SELLABLE_MODULES[0].labMapping] : [...SELLABLE_LAB_IDS]
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const defaultMod = SELLABLE_MODULES[0];
      const defaultCode = defaultMod?.code || 'AHA111';
      const resolvedPrefix = getModulePrefix(defaultCode, siteConfig.modulePrefixes);
      setModuleCode(defaultCode);
      setKeyMode('auto');
      setCustomPrefix(resolvedPrefix);
      setLicenseKey(generateLicenseKey(defaultCode, resolvedPrefix));
      setNamaKlien('');
      setExpiredDate(addDaysToToday(defaultValidityDays));
      setSelectedModuleCodes(defaultMod?.code ? [defaultMod.code] : []);
      setAllowedLabs(defaultMod?.labMapping ? [...defaultMod.labMapping] : [...SELLABLE_LAB_IDS]);
      setError('');
    }
  }, [isOpen, defaultValidityDays, siteConfig.modulePrefixes]);

  if (!isOpen) return null;

  const selectedModule = getModuleByCode(moduleCode);

  const handleModuleChange = (nextCode: string) => {
    setModuleCode(nextCode);
    const resolvedPrefix = getModulePrefix(nextCode, siteConfig.modulePrefixes);
    setCustomPrefix(resolvedPrefix);
    if (keyMode === 'auto') {
      setLicenseKey(generateLicenseKey(nextCode, resolvedPrefix));
    }
    setSelectedModuleCodes(nextCode ? [nextCode] : []);
    setAllowedLabs(nextCode ? deriveAllowedLabsFromModuleCodes([nextCode]) : []);
  };

  const handleRegenerateKey = () => {
    const pfx = customPrefix.trim() || getModulePrefix(moduleCode, siteConfig.modulePrefixes);
    setLicenseKey(generateLicenseKey(moduleCode, pfx));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!licenseKey.trim() || !namaKlien.trim()) {
      setError('Kode lisensi dan nama klien wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        license_key: licenseKey.trim().toUpperCase(),
        nama_klien: namaKlien.trim(),
        expired_date: expiredDate.trim(),
        allowed_labs: allowedLabs,
        kode_modul: selectedModuleCodes.join(','),
        nama_modul: formatModuleNamesFromCodes(selectedModuleCodes),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah lisensi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#031A12]/75 p-0 backdrop-blur-sm transition-opacity duration-200 sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-2xl border border-slate-200 bg-white shadow-2xl transition-colors duration-200 sm:rounded-2xl dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-50">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-emerald-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Tambah Lisensi AHA MATH LAB
            </h2>
            <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-300">
              <Lock className="h-3 w-3" />
              <span>Prefix &amp; kode lisensi bersifat rahasia khusus Admin</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 dark:text-emerald-200/70 dark:hover:bg-emerald-900/60 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="flex-1 space-y-4 overflow-y-auto p-6">
          <div>
            <label
              htmlFor="new-module-code"
              className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
            >
              Modul Lisensi (4 Laboratorium)
            </label>
            <select
              id="new-module-code"
              value={moduleCode}
              onChange={(e) => handleModuleChange(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
            >
              {SELLABLE_MODULES.map((m) => {
                const pfx = getModulePrefix(m.code, siteConfig.modulePrefixes);
                return (
                  <option key={m.code} value={m.code}>
                    [{pfx}] {m.legacyLabel}
                  </option>
                );
              })}
            </select>
            {selectedModule && (
              <p className="mt-1 text-[11px] text-slate-500 dark:text-emerald-200/70">
                Modul: <strong>{selectedModule.legacyLabel}</strong>
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-3.5 space-y-3 dark:border-emerald-800 dark:bg-[#031A12]/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-emerald-100">
                Mode Pembuatan Kode Lisensi
              </span>
              <div className="inline-flex rounded-lg bg-slate-200/80 p-0.5 text-[11px] font-semibold dark:bg-emerald-950">
                <button
                  type="button"
                  onClick={() => {
                    setKeyMode('auto');
                    handleRegenerateKey();
                  }}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    keyMode === 'auto'
                      ? 'bg-[#064E3B] text-white'
                      : 'text-slate-600 dark:text-emerald-200/80'
                  }`}
                >
                  Auto Prefix
                </button>
                <button
                  type="button"
                  onClick={() => setKeyMode('custom')}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    keyMode === 'custom'
                      ? 'bg-[#064E3B] text-white'
                      : 'text-slate-600 dark:text-emerald-200/80'
                  }`}
                >
                  Kode Kustom Bebas
                </button>
              </div>
            </div>

            {keyMode === 'auto' && (
              <div>
                <label
                  htmlFor="new-custom-prefix"
                  className="block text-[11px] font-semibold text-slate-600 dark:text-emerald-200/80"
                >
                  Prefix Kustom (Default dari Pengaturan Admin, bisa diubah langsung)
                </label>
                <input
                  id="new-custom-prefix"
                  type="text"
                  maxLength={12}
                  value={customPrefix}
                  onChange={(e) => {
                    const clean = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
                    setCustomPrefix(clean);
                    if (clean) {
                      setLicenseKey(generateLicenseKey(moduleCode, clean));
                    }
                  }}
                  placeholder="Misal: AHA111 atau GEOTR"
                  className="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="new-license-key"
                className="block text-[11px] font-semibold text-slate-700 dark:text-emerald-100"
              >
                {keyMode === 'custom'
                  ? 'Ketik Kode Lisensi Bebas Sesuai Keinginan Admin'
                  : `Kode Lisensi Terbentuk (${customPrefix || moduleCode}-XXXX-XXXX)`}
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="new-license-key"
                  type="text"
                  required
                  value={licenseKey}
                  onChange={(e) => setLicenseKey(e.target.value.toUpperCase())}
                  placeholder="Masukkan kode lisensi..."
                  className="min-h-[42px] flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm font-semibold tracking-wider text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleRegenerateKey}
                  className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/60 whitespace-nowrap"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Acak</span>
                </button>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="new-client-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Nama Klien / Sekolah / Pengguna
            </label>
            <input
              id="new-client-name"
              type="text"
              required
              value={namaKlien}
              onChange={(e) => setNamaKlien(e.target.value)}
              placeholder="Contoh: SMA Negeri 1 Nusantara"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:placeholder:text-emerald-200/40"
            />
          </div>

          <div>
            <label
              htmlFor="new-expired-date"
              className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
            >
              Lama Masa Berlaku / Tanggal Kedaluwarsa
            </label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {DURATION_SHORTCUTS.map((d) => {
                const targetVal = addDaysToToday(d.days);
                const selected = expiredDate === targetVal;
                return (
                  <button
                    key={d.label}
                    type="button"
                    onClick={() => setExpiredDate(targetVal)}
                    className={`min-h-[34px] rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                      selected
                        ? 'border-[#064E3B] bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-900/60 dark:text-emerald-200'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/40'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
            <input
              id="new-expired-date"
              type="date"
              value={expiredDate}
              onChange={(e) => setExpiredDate(e.target.value)}
              className="mt-2 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-3.5 dark:border-emerald-800 dark:bg-[#031A12]/60">
            <LabSelectorGrid
              value={allowedLabs}
              onChange={setAllowedLabs}
              selectedModuleCodes={selectedModuleCodes}
              onChangeModuleCodes={(codes) => {
                setSelectedModuleCodes(codes);
                if (codes.length > 0 && !codes.includes(moduleCode)) {
                  const nextPrimary = codes[0];
                  setModuleCode(nextPrimary);
                  const resolvedPrefix = getModulePrefix(nextPrimary, siteConfig.modulePrefixes);
                  setCustomPrefix(resolvedPrefix);
                }
              }}
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200">
              {error}
            </div>
          )}

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/60"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] flex-1 rounded-lg bg-[#064E3B] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Lisensi'}
            </button>
          </div>
          {onOpenBulk && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenBulk();
              }}
              className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-200 dark:hover:bg-emerald-800/60"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Buat / Impor Banyak (Hingga 50 Kode via Generator atau CSV/Excel)</span>
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
