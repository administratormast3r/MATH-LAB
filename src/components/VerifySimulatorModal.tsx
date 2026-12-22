import React, { useEffect, useState } from 'react';
import { CheckCircle2, Play, ShieldAlert, X } from 'lucide-react';
import { type LabId, type LicenseItem, type VerifyResponse } from '../types/license';
import { SELLABLE_MODULES } from '../data/productCatalog';
import { SELLABLE_LAB_IDS } from './LabAccessMatrix';

interface VerifySimulatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  licenses: LicenseItem[];
  initialKey?: string;
  gasUrl: string;
  mode: 'gas' | 'demo';
  onVerify: (params: {
    key: string;
    dev_id: string;
    dev_name: string;
    lab?: LabId | '';
  }) => Promise<VerifyResponse>;
}

const PRESET_DEVICES = [
  { id: 'HW-PC-001', name: 'PC-KASIR-UTAMA' },
  { id: 'HW-LAPTOP-002', name: 'LAPTOP-ADMIN-2' },
  { id: 'HW-PC-003', name: 'PC-TAMU-SLOT3' },
];

export const VerifySimulatorModal: React.FC<VerifySimulatorModalProps> = ({
  isOpen,
  onClose,
  licenses,
  initialKey,
  gasUrl,
  mode,
  onVerify,
}) => {
  const [key, setKey] = useState('');
  const [devId, setDevId] = useState('HW-PC-001');
  const [devName, setDevName] = useState('PC-KASIR-UTAMA');
  const [lab, setLab] = useState<LabId | ''>(SELLABLE_LAB_IDS[0] || '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerifyResponse | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setKey(initialKey || licenses[0]?.license_key || '');
      setResult(null);
      setError('');
    }
  }, [isOpen, initialKey, licenses]);

  if (!isOpen) return null;

  const handleRunVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await onVerify({ key, dev_id: devId, dev_name: devName, lab });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menjalankan simulasi verify.');
    } finally {
      setLoading(false);
    }
  };

  const getQueryPreview = () => {
    const base = mode === 'gas' && gasUrl ? gasUrl : 'https://script.google.com/macros/s/YOUR_DEPLOY_ID/exec';
    const qs = new URLSearchParams({
      action: 'verify',
      key: key.trim().toUpperCase(),
      dev_id: devId.trim(),
      dev_name: devName.trim(),
      ...(lab ? { lab } : {}),
    });
    return `${base}?${qs.toString()}`;
  };

  const isSuccess = result?.status === 'VALID';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#031A12]/75 p-0 backdrop-blur-sm transition-opacity duration-200 sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-2xl border border-slate-200 bg-white shadow-2xl transition-colors duration-200 sm:rounded-2xl dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-50">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-emerald-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Simulasi Test API (verify)
            </h2>
            <p className="text-xs text-slate-500 dark:text-emerald-200/80">
              Uji alur Slot 1 &rarr; Slot 2 &rarr; Ditolak di perangkat ke-3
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

        <form onSubmit={handleRunVerify} className="flex-1 space-y-4 overflow-y-auto p-6">
          <div>
            <label
              htmlFor="sim-key"
              className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
            >
              Kode Lisensi (key)
            </label>
            <input
              id="sim-key"
              list="sim-license-options"
              type="text"
              required
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase())}
              placeholder="XXXX-XXXX-XXXX"
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm font-semibold text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:placeholder:text-emerald-200/40"
            />
            <datalist id="sim-license-options">
              {licenses.map((l) => (
                <option key={l.license_key} value={l.license_key}>
                  {l.nama_klien}
                </option>
              ))}
            </datalist>
          </div>

          <div>
            <label
              htmlFor="sim-lab"
              className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
            >
              Modul LAB Target (lab)
            </label>
            <select
              id="sim-lab"
              value={lab}
              onChange={(e) => setLab(e.target.value as LabId | '')}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
            >
              <option value="">Umum / Tanpa Filter Lab</option>
              {SELLABLE_LAB_IDS.map((labId) => {
                const subNames = SELLABLE_MODULES.filter((m) => m.labMapping.includes(labId))
                  .map((m) => m.name)
                  .join(', ');
                return (
                  <option key={labId} value={labId}>
                    {labId} — {subNames || 'Modul Dijual'}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
              Preset Perangkat Simulasi
            </span>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {PRESET_DEVICES.map((preset, idx) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setDevId(preset.id);
                    setDevName(preset.name);
                  }}
                  className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    devId === preset.id
                      ? 'border-[#064E3B] bg-emerald-50 text-emerald-900 dark:border-emerald-400 dark:bg-emerald-900/60 dark:text-emerald-200'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900/40'
                  }`}
                >
                  Perangkat {idx + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sim-dev-id"
                className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
              >
                Dummy Device ID (dev_id)
              </label>
              <input
                id="sim-dev-id"
                type="text"
                required
                value={devId}
                onChange={(e) => setDevId(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="sim-dev-name"
                className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
              >
                Nama PC / Perangkat (dev_name)
              </label>
              <input
                id="sim-dev-name"
                type="text"
                required
                value={devName}
                onChange={(e) => setDevName(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-600 dark:text-emerald-200/80">
              Contoh Endpoint GET Eksternal
            </span>
            <p className="mt-1 break-all rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-[11px] text-slate-700 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-100">
              {getQueryPreview()}
            </p>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200">
              {error}
            </div>
          )}

          {result && (
            <div
              className={`rounded-xl border p-4 ${
                isSuccess
                  ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-900/60 dark:bg-emerald-950/40'
                  : 'border-red-200 bg-red-50 dark:border-red-900/60 dark:bg-red-950/40'
              }`}
            >
              <div className="flex items-center gap-2">
                {isSuccess ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                ) : (
                  <ShieldAlert className="h-4 w-4 shrink-0 text-red-700 dark:text-red-400" />
                )}
                <span
                  className={`font-mono text-xs font-bold ${
                    isSuccess
                      ? 'text-emerald-800 dark:text-emerald-300'
                      : 'text-red-800 dark:text-red-300'
                  }`}
                >
                  {result.status} — {result.message}
                </span>
              </div>
              <pre className="mt-2.5 overflow-x-auto rounded-lg bg-[#031A12] p-3 font-mono text-xs text-emerald-100">
                {JSON.stringify(result, null, 2)}
              </pre>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#064E3B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#065F46] disabled:opacity-60"
          >
            <Play className="h-4 w-4" />
            <span>{loading ? 'Mengirim Request...' : 'Kirim Request Verify'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
