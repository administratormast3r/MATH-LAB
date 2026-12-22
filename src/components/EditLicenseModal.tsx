import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { addDaysToToday, normalizeAllowedLabs } from '../services/licenseApi';
import { type LabId, type LicenseItem, type LicenseStatus } from '../types/license';
import { SELLABLE_MODULES, getModuleByCode } from '../data/productCatalog';
import {
  LabSelectorGrid,
  SELLABLE_LAB_IDS,
  deriveAllowedLabsFromModuleCodes,
  formatModuleNamesFromCodes,
  parseSellableModuleCodes,
} from './LabAccessMatrix';

interface EditLicenseModalProps {
  item: LicenseItem | null;
  onClose: () => void;
  onSave: (payload: {
    license_key: string;
    nama_klien: string;
    status: LicenseStatus;
    expired_date: string;
    allowed_labs: LabId[];
    kode_modul?: string;
    nama_modul?: string;
  }) => Promise<void>;
}

const PRESETS = [
  { label: '+30 Hari', days: '30' },
  { label: '+90 Hari', days: '90' },
  { label: '+1 Tahun', days: '365' },
  { label: 'Selamanya', days: '' },
];

export const EditLicenseModal: React.FC<EditLicenseModalProps> = ({
  item,
  onClose,
  onSave,
}) => {
  const [namaKlien, setNamaKlien] = useState('');
  const [status, setStatus] = useState<LicenseStatus>('Aktif');
  const [expiredDate, setExpiredDate] = useState('');
  const [allowedLabs, setAllowedLabs] = useState<LabId[]>([...SELLABLE_LAB_IDS]);
  const [selectedModuleCodes, setSelectedModuleCodes] = useState<string[]>([]);
  const [kodeModul, setKodeModul] = useState('');
  const [namaModul, setNamaModul] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (item) {
      const normalizedLabs = normalizeAllowedLabs(item.allowed_labs);
      const initialCodes = parseSellableModuleCodes(
        item.kode_modul,
        item.license_key,
        normalizedLabs
      );
      setNamaKlien(item.nama_klien);
      setStatus(item.status);
      setExpiredDate(item.expired_date || '');
      setAllowedLabs(normalizedLabs);
      setSelectedModuleCodes(initialCodes);
      setKodeModul(initialCodes.length > 0 ? initialCodes[0] : item.kode_modul || '');
      setNamaModul(item.nama_modul || '');
      setError('');
    }
  }, [item]);

  if (!item) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!namaKlien.trim()) {
      setError('Nama klien wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        license_key: item.license_key,
        nama_klien: namaKlien.trim(),
        status,
        expired_date: expiredDate.trim(),
        allowed_labs: allowedLabs,
        kode_modul: selectedModuleCodes.join(','),
        nama_modul:
          selectedModuleCodes.length > 0
            ? formatModuleNamesFromCodes(selectedModuleCodes)
            : namaModul.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui lisensi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#031A12]/75 p-0 backdrop-blur-sm transition-opacity duration-200 sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-2xl border border-slate-200 bg-white shadow-2xl transition-colors duration-200 sm:rounded-2xl dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-50">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-emerald-800">
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold text-slate-900 dark:text-white">
              Edit Data Lisensi
            </h2>
            <p className="truncate font-mono text-xs text-slate-500 dark:text-emerald-200/80">
              {item.license_key}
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

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-6">
          <div>
            <label
              htmlFor="edit-client-name"
              className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
            >
              Nama Klien / Sekolah / Pengguna
            </label>
            <input
              id="edit-client-name"
              type="text"
              required
              value={namaKlien}
              onChange={(e) => setNamaKlien(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="edit-license-status"
              className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
            >
              Status Lisensi
            </label>
            <select
              id="edit-license-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as LicenseStatus)}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
            >
              <option value="Aktif">Aktif</option>
              <option value="Nonaktif">Nonaktif</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="edit-license-expiry"
              className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
            >
              Masa Berlaku (Kosongkan jika Selamanya)
            </label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {PRESETS.map((p) => {
                const target = addDaysToToday(p.days);
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setExpiredDate(target)}
                    className={`min-h-[34px] rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                      expiredDate === target
                        ? 'border-[#064E3B] bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-900/60 dark:text-emerald-200'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/40'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
            <input
              id="edit-license-expiry"
              type="date"
              value={expiredDate}
              onChange={(e) => setExpiredDate(e.target.value)}
              className="mt-2 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="edit-module-select"
              className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
            >
              Modul Lisensi (Khusus Admin)
            </label>
            <select
              id="edit-module-select"
              value={kodeModul}
              onChange={(e) => {
                const next = e.target.value;
                setKodeModul(next);
                if (!next) {
                  setSelectedModuleCodes([]);
                  setNamaModul('');
                  setAllowedLabs([]);
                  return;
                }
                const found = getModuleByCode(next);
                if (found && found.status === 'available') {
                  setSelectedModuleCodes([found.code]);
                  setNamaModul(found.legacyLabel);
                  setAllowedLabs(deriveAllowedLabsFromModuleCodes([found.code]));
                }
              }}
              className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
            >
              <option value="">-- Tidak Ada Sub-Modul Aktif --</option>
              {SELLABLE_MODULES.map((m) => (
                <option key={m.code} value={m.code}>
                  [{m.code}] {m.legacyLabel}
                </option>
              ))}
              {kodeModul && !SELLABLE_MODULES.some((m) => m.code === kodeModul) && (
                <option value={kodeModul} disabled>
                  [{kodeModul}] Data lama (tidak dijual)
                </option>
              )}
            </select>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-3.5 dark:border-emerald-800 dark:bg-[#031A12]/60">
            <LabSelectorGrid
              value={allowedLabs}
              onChange={setAllowedLabs}
              selectedModuleCodes={selectedModuleCodes}
              onChangeModuleCodes={(codes) => {
                setSelectedModuleCodes(codes);
                setKodeModul(codes[0] || '');
                setNamaModul(formatModuleNamesFromCodes(codes));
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
              disabled={saving}
              className="min-h-[44px] flex-1 rounded-lg bg-[#064E3B] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

