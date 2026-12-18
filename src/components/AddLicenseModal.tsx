import React, { useEffect, useState } from 'react';
import { Layers, RefreshCw, X } from 'lucide-react';
import { addDaysToToday, generateLicenseKey } from '../services/licenseApi';
import { ALL_LAB_IDS, type LabId } from '../types/license';
import { LabSelectorGrid } from './LabAccessMatrix';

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
  }) => Promise<void>;
}

const DURATION_SHORTCUTS = [
  { label: '30 Hari', days: '30' },
  { label: '90 Hari', days: '90' },
  { label: '180 Hari', days: '180' },
  { label: '1 Tahun', days: '365' },
  { label: 'Selamanya', days: '' },
];

export const AddLicenseModal: React.FC<AddLicenseModalProps> = ({
  isOpen,
  defaultValidityDays,
  onClose,
  onOpenBulk,
  onSubmit,
}) => {
  const [licenseKey, setLicenseKey] = useState('');
  const [namaKlien, setNamaKlien] = useState('');
  const [expiredDate, setExpiredDate] = useState('');
  const [allowedLabs, setAllowedLabs] = useState<LabId[]>([...ALL_LAB_IDS]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setLicenseKey(generateLicenseKey());
      setNamaKlien('');
      setExpiredDate(addDaysToToday(defaultValidityDays));
      setAllowedLabs([...ALL_LAB_IDS]);
      setError('');
    }
  }, [isOpen, defaultValidityDays]);

  if (!isOpen) return null;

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
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Tambah Lisensi AHA MATH LAB
          </h2>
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
              htmlFor="new-license-key"
              className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
            >
              Kode Lisensi (Format AHA-XXXX-XXXX)
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="new-license-key"
                type="text"
                required
                value={licenseKey}
                onChange={(e) => setLicenseKey(e.target.value.toUpperCase())}
                className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm font-semibold tracking-wider text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
              />
              <button
                type="button"
                onClick={() => setLicenseKey(generateLicenseKey())}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/60 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Acak</span>
              </button>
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
            <LabSelectorGrid value={allowedLabs} onChange={setAllowedLabs} />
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

