import React, { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { addYearsToToday, normalizeAllowedLabs } from '../services/licenseApi';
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
    max_slots?: number;
    email_klien?: string;
    no_whatsapp?: string;
  }) => Promise<void>;
}

const YEAR_SHORTCUTS = [1, 2, 3, 4, 5];

function splitClientNameAndInstansi(raw: string): { nama: string; instansi: string } {
  const trimmed = String(raw || '').trim();
  const match = trimmed.match(/^(.+?)\s*\(([^)]+)\)$/);
  if (match) {
    return { nama: match[1].trim(), instansi: match[2].trim() };
  }
  return { nama: trimmed, instansi: '' };
}

export const EditLicenseModal: React.FC<EditLicenseModalProps> = ({
  item,
  onClose,
  onSave,
}) => {
  const [namaKlien, setNamaKlien] = useState('');
  const [instansi, setInstansi] = useState('');
  const [emailKlien, setEmailKlien] = useState('');
  const [noWhatsapp, setNoWhatsapp] = useState('');
  const [maxSlots, setMaxSlots] = useState<number>(2);
  const [status, setStatus] = useState<LicenseStatus>('Aktif');
  const [validityYears, setValidityYears] = useState<number>(1);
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
      const parsedClient = splitClientNameAndInstansi(item.nama_klien);
      setNamaKlien(parsedClient.nama);
      setInstansi(parsedClient.instansi);
      setEmailKlien(item.email_klien || '');
      setNoWhatsapp(item.no_whatsapp || '');
      setMaxSlots(Math.max(2, Number(item.max_slots || 2) || 2));
      setStatus(item.status);
      setValidityYears(1);
      setExpiredDate(item.expired_date || '');
      setAllowedLabs(normalizedLabs);
      setSelectedModuleCodes(initialCodes);
      setKodeModul(initialCodes.length > 0 ? initialCodes[0] : item.kode_modul || '');
      setNamaModul(item.nama_modul || '');
      setError('');
    }
  }, [item]);

  if (!item) return null;

  const handleSelectYears = (years: number) => {
    const clamped = Math.max(1, Math.min(20, years));
    setValidityYears(clamped);
    setExpiredDate(addYearsToToday(clamped));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanName = namaKlien.trim();
    const cleanInstansi = instansi.trim();
    if (!cleanName) {
      setError('Nama klien wajib diisi.');
      return;
    }
    const fullClientLabel = cleanInstansi ? `${cleanName} (${cleanInstansi})` : cleanName;

    setSaving(true);
    try {
      await onSave({
        license_key: item.license_key,
        nama_klien: fullClientLabel,
        status,
        expired_date: expiredDate.trim(),
        allowed_labs: allowedLabs,
        kode_modul: selectedModuleCodes.join(','),
        nama_modul:
          selectedModuleCodes.length > 0
            ? formatModuleNamesFromCodes(selectedModuleCodes)
            : namaModul.trim(),
        max_slots: Math.max(2, maxSlots),
        email_klien: emailKlien.trim(),
        no_whatsapp: noWhatsapp.trim(),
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
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-client-name"
                className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
              >
                Nama Klien *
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
                htmlFor="edit-client-instansi"
                className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
              >
                Asal Sekolah / Instansi
              </label>
              <input
                id="edit-client-instansi"
                type="text"
                value={instansi}
                onChange={(e) => setInstansi(e.target.value)}
                placeholder="Contoh: SMA Negeri 1 Nusantara"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="edit-client-email"
                className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
              >
                Email Klien
              </label>
              <input
                id="edit-client-email"
                type="email"
                value={emailKlien}
                onChange={(e) => setEmailKlien(e.target.value)}
                placeholder="klien@sekolah.sch.id"
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="edit-client-wa"
                className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
              >
                No. WhatsApp Klien
              </label>
              <input
                id="edit-client-wa"
                type="tel"
                value={noWhatsapp}
                onChange={(e) => setNoWhatsapp(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="edit-max-slots"
                className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
              >
                Kuota Perangkat
              </label>
              <div className="mt-1.5 inline-flex h-[42px] w-full items-center justify-between rounded-lg border border-slate-300 bg-white dark:border-emerald-800 dark:bg-[#031A12]">
                <button
                  type="button"
                  aria-label="Kurangi kuota perangkat"
                  onClick={() => setMaxSlots((prev) => Math.max(2, prev - 1))}
                  className="inline-flex h-full w-9 items-center justify-center text-slate-600 hover:bg-slate-100 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  id="edit-max-slots"
                  type="number"
                  min={2}
                  max={25}
                  value={maxSlots}
                  onChange={(e) => setMaxSlots(Math.max(2, Math.min(25, Number(e.target.value) || 2)))}
                  className="w-12 bg-transparent text-center font-mono text-xs font-bold text-slate-900 focus:outline-none dark:text-white"
                />
                <button
                  type="button"
                  aria-label="Tambah kuota perangkat"
                  onClick={() => setMaxSlots((prev) => Math.min(25, prev + 1))}
                  className="inline-flex h-full w-9 items-center justify-center text-slate-600 hover:bg-slate-100 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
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

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-emerald-800 dark:bg-[#031A12]/60">
            <label
              htmlFor="edit-license-expiry"
              className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
            >
              Masa Berlaku / Siklus Tahunan (Kosongkan jika Selamanya)
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {YEAR_SHORTCUTS.map((yrs) => {
                const target = addYearsToToday(yrs);
                return (
                  <button
                    key={yrs}
                    type="button"
                    onClick={() => handleSelectYears(yrs)}
                    className={`min-h-[34px] rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                      expiredDate === target
                        ? 'border-[#064E3B] bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-900/60 dark:text-emerald-200'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/40'
                    }`}
                  >
                    {yrs} Tahun
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setExpiredDate('')}
                className={`min-h-[34px] rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  expiredDate === ''
                    ? 'border-[#064E3B] bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-900/60 dark:text-emerald-200'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/40'
                }`}
              >
                Selamanya
              </button>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white dark:border-emerald-800 dark:bg-[#062117]">
                <button
                  type="button"
                  aria-label="Kurangi siklus tahun"
                  onClick={() => handleSelectYears(validityYears - 1)}
                  className="inline-flex h-9 w-9 items-center justify-center text-slate-600 hover:bg-slate-100 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={20}
                  aria-label="Jumlah siklus tahun"
                  value={validityYears}
                  onChange={(e) => handleSelectYears(Number(e.target.value) || 1)}
                  className="h-9 w-12 bg-transparent text-center font-mono text-xs font-bold text-slate-900 focus:outline-none dark:text-white"
                />
                <span className="pr-2 text-[11px] font-semibold text-slate-500 dark:text-emerald-200/75">
                  Tahun
                </span>
                <button
                  type="button"
                  aria-label="Tambah siklus tahun"
                  onClick={() => handleSelectYears(validityYears + 1)}
                  className="inline-flex h-9 w-9 items-center justify-center text-slate-600 hover:bg-slate-100 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                id="edit-license-expiry"
                type="date"
                value={expiredDate}
                onChange={(e) => setExpiredDate(e.target.value)}
                className="min-h-[38px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
              />
            </div>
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
