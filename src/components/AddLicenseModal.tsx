import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Layers,
  Loader2,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  Wand2,
  X,
} from 'lucide-react';
import {
  addYearsToToday,
  generateLicenseKey,
} from '../services/licenseApi';
import { formatDateIndo } from '../services/dateFormat';
import {
  downloadCatalogSheetVbsBuilder,
  downloadCatalogSheetXlsm,
  downloadCombinedLicenseWorkbookVbsBuilder,
  downloadCombinedLicenseWorkbookXlsm,
  getActiveEntriesForLicense,
  type LicenseWorkbookMeta,
} from '../data/catalogSheetGenerator';
import {
  MODULE_CATALOG_GROUPS,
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
  gasUrl: string;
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
    max_slots?: number;
    email_klien?: string;
    no_whatsapp?: string;
  }) => Promise<void>;
}

const YEAR_SHORTCUTS = [1, 2, 3, 4, 5];

export const AddLicenseModal: React.FC<AddLicenseModalProps> = ({
  isOpen,
  gasUrl,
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
  const [instansi, setInstansi] = useState('');
  const [emailKlien, setEmailKlien] = useState('');
  const [noWhatsapp, setNoWhatsapp] = useState('');
  const [maxSlots, setMaxSlots] = useState<number>(2);
  const [validityYears, setValidityYears] = useState<number>(1);
  const [expiredDate, setExpiredDate] = useState('');
  const [selectedModuleCodes, setSelectedModuleCodes] = useState<string[]>(
    SELLABLE_MODULES[0]?.code ? [SELLABLE_MODULES[0].code] : []
  );
  const [allowedLabs, setAllowedLabs] = useState<LabId[]>(
    SELLABLE_MODULES[0]?.labMapping ? [...SELLABLE_MODULES[0].labMapping] : [...SELLABLE_LAB_IDS]
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState(false);
  const [downloadingXlsmId, setDownloadingXlsmId] = useState<string | null>(null);
  const [createdPayload, setCreatedPayload] = useState<{
    license_key: string;
    nama_klien: string;
    expired_date: string;
    allowed_labs: LabId[];
    kode_modul: string;
  } | null>(null);

  const liveGroups = useMemo(
    () =>
      Array.isArray(siteConfig.catalogGroups) && siteConfig.catalogGroups.length > 0
        ? siteConfig.catalogGroups
        : MODULE_CATALOG_GROUPS,
    [siteConfig.catalogGroups]
  );

  useEffect(() => {
    if (isOpen) {
      const defaultMod = SELLABLE_MODULES[0];
      const defaultCode = defaultMod?.code || 'AHA111';
      const resolvedPrefix = getModulePrefix(defaultCode, siteConfig.modulePrefixes);
      const daysNum = Number(defaultValidityDays);
      const initialYears =
        Number.isFinite(daysNum) && daysNum > 0
          ? Math.max(1, Math.min(20, Math.round(daysNum / 365) || 1))
          : 1;
      setModuleCode(defaultCode);
      setKeyMode('auto');
      setCustomPrefix(resolvedPrefix);
      setLicenseKey(generateLicenseKey(defaultCode, resolvedPrefix));
      setNamaKlien('');
      setInstansi('');
      setEmailKlien('');
      setNoWhatsapp('');
      setMaxSlots(2);
      setValidityYears(initialYears);
      setExpiredDate(defaultValidityDays === '' ? '' : addYearsToToday(initialYears));
      setSelectedModuleCodes(defaultMod?.code ? [defaultMod.code] : []);
      setAllowedLabs(defaultMod?.labMapping ? [...defaultMod.labMapping] : [...SELLABLE_LAB_IDS]);
      setError('');
      setCreatedPayload(null);
      setCopiedKey(false);
    }
  }, [isOpen, defaultValidityDays, siteConfig.modulePrefixes]);

  const createdEntries = useMemo(() => {
    if (!createdPayload) return [];
    return getActiveEntriesForLicense(
      createdPayload.kode_modul,
      createdPayload.allowed_labs,
      liveGroups,
      {
        groupPrefixes: siteConfig.groupPrefixes || {},
        moduleSegmentPrefixes: siteConfig.moduleSegmentPrefixes || {},
        subTopicPrefixes: siteConfig.subTopicPrefixes || {},
        modulePrefixes: siteConfig.modulePrefixes || {},
      }
    ).allEntries;
  }, [
    createdPayload,
    liveGroups,
    siteConfig.groupPrefixes,
    siteConfig.moduleSegmentPrefixes,
    siteConfig.subTopicPrefixes,
    siteConfig.modulePrefixes,
  ]);

  if (!isOpen) return null;

  const selectedModule = getModuleByCode(moduleCode);

  const handleSelectYears = (years: number) => {
    const clamped = Math.max(1, Math.min(20, years));
    setValidityYears(clamped);
    setExpiredDate(addYearsToToday(clamped));
  };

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
    const cleanName = namaKlien.trim();
    const cleanInstansi = instansi.trim();
    if (!licenseKey.trim() || !cleanName) {
      setError('Kode lisensi dan nama klien wajib diisi.');
      return;
    }

    const fullClientLabel = cleanInstansi ? `${cleanName} (${cleanInstansi})` : cleanName;
    const finalKey = licenseKey.trim().toUpperCase();
    const finalKodeModul = selectedModuleCodes.join(',');

    setSubmitting(true);
    try {
      await onSubmit({
        license_key: finalKey,
        nama_klien: fullClientLabel,
        expired_date: expiredDate.trim(),
        allowed_labs: allowedLabs,
        kode_modul: finalKodeModul,
        nama_modul: formatModuleNamesFromCodes(selectedModuleCodes),
        max_slots: Math.max(2, maxSlots),
        email_klien: emailKlien.trim(),
        no_whatsapp: noWhatsapp.trim(),
      });
      setCreatedPayload({
        license_key: finalKey,
        nama_klien: fullClientLabel,
        expired_date: expiredDate.trim(),
        allowed_labs: allowedLabs,
        kode_modul: finalKodeModul,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah lisensi.');
    } finally {
      setSubmitting(false);
    }
  };

  const createdMeta: LicenseWorkbookMeta | undefined = createdPayload
    ? {
        licenseKey: createdPayload.license_key,
        clientName: createdPayload.nama_klien,
        expiredDate: createdPayload.expired_date || 'Selamanya',
        adminPassword: siteConfig.excelAdminPassword,
      }
    : undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#031A12]/75 p-0 backdrop-blur-sm transition-opacity duration-200 sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col rounded-t-2xl border border-slate-200 bg-white shadow-2xl transition-colors duration-200 sm:rounded-2xl dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-50">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-emerald-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {createdPayload
                ? 'Lisensi Berhasil Dibuat & Siap Unduh Excel VBA'
                : 'Tambah Lisensi AHA MATH LAB'}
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

        {createdPayload ? (
          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            <div className="rounded-xl border border-emerald-300 bg-emerald-50/80 p-4 dark:border-emerald-700 dark:bg-emerald-950/60">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Lisensi Tersimpan di Database</span>
                  </div>
                  <p className="mt-1 truncate text-sm font-bold text-slate-900 dark:text-white">
                    {createdPayload.nama_klien}
                  </p>
                  <p className="mt-1 font-mono text-base font-extrabold tracking-wider text-emerald-900 dark:text-emerald-200">
                    {createdPayload.license_key}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-600 dark:text-emerald-200/75">
                    Masa Berlaku: {createdPayload.expired_date ? formatDateIndo(createdPayload.expired_date) : 'Selamanya'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(createdPayload.license_key);
                    setCopiedKey(true);
                    setTimeout(() => setCopiedKey(false), 1800);
                  }}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-[#062117] dark:text-emerald-200"
                >
                  {copiedKey ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedKey ? 'Tersalin' : 'Salin Kode'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-800 dark:text-emerald-100">
                    Download Excel VBA (.xlsm) per Modul Aktif ({createdEntries.filter((e) => e.level === 'module').length || createdEntries.length})
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-emerald-200/70">
                    Unduh langsung file <strong>.xlsm</strong> siap pakai (VBA &amp; logo tertanam), atau gunakan <strong>Generator Excel VBA</strong> untuk popup grafis UserForm.
                  </p>
                </div>
                {createdEntries.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={downloadingXlsmId !== null}
                      onClick={async () => {
                        setDownloadingXlsmId('__combined__');
                        try {
                          await downloadCombinedLicenseWorkbookXlsm(
                            createdEntries,
                            gasUrl,
                            createdMeta
                          );
                        } finally {
                          setDownloadingXlsmId(null);
                        }
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                    >
                      {downloadingXlsmId === '__combined__' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {downloadingXlsmId === '__combined__'
                          ? 'Membuat...'
                          : 'Download Gabungan (.xlsm)'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadCombinedLicenseWorkbookVbsBuilder(
                          createdEntries,
                          gasUrl,
                          createdMeta
                        )
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-700 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-[#062117] dark:text-emerald-200 whitespace-nowrap"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>Generator Excel VBA (Gabungan)</span>
                    </button>
                  </div>
                )}
              </div>

              {createdEntries.length === 0 ? (
                <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                  Tidak ada modul aktif terpilih pada lisensi ini.
                </p>
              ) : (
                <div className="max-h-64 divide-y divide-slate-200 overflow-y-auto rounded-xl border border-slate-200 dark:divide-emerald-800/70 dark:border-emerald-800">
                  {createdEntries
                    .filter((e) => e.level === 'module')
                    .map((entry) => {
                      const subEntries = createdEntries.filter(
                        (s) => s.moduleCode === entry.moduleCode && s.level === 'subtopic'
                      );
                      const isThisBusy = downloadingXlsmId === entry.id;
                      return (
                        <div
                          key={entry.id}
                          className="flex flex-wrap items-center justify-between gap-2 bg-white px-3.5 py-2.5 dark:bg-[#031A12]"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                              {entry.moduleName} ({subEntries.length} Sub Judul)
                            </p>
                            <p className="truncate font-mono text-[10px] text-slate-500 dark:text-emerald-200/70">
                              {entry.canonicalName}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={downloadingXlsmId !== null}
                              onClick={async () => {
                                setDownloadingXlsmId(entry.id);
                                try {
                                  await downloadCatalogSheetXlsm(
                                    entry,
                                    gasUrl,
                                    createdMeta,
                                    subEntries
                                  );
                                } finally {
                                  setDownloadingXlsmId(null);
                                }
                              }}
                              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-[#064E3B] px-3 text-[11px] font-semibold text-white hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                            >
                              {isThisBusy ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Download className="h-3 w-3" />
                              )}
                              <span>{isThisBusy ? 'Membuat...' : 'Download .xlsm'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                downloadCatalogSheetVbsBuilder(
                                  entry,
                                  gasUrl,
                                  createdMeta,
                                  subEntries
                                )
                              }
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-emerald-700 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-[#062117] dark:text-emerald-200 whitespace-nowrap"
                            >
                              <Wand2 className="h-3 w-3 text-amber-600 dark:text-amber-300" />
                              <span>Generator Excel VBA</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] w-full rounded-lg bg-[#064E3B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#065F46]"
              >
                Selesai / Tutup
              </button>
            </div>
          </div>
        ) : (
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
                      {m.legacyLabel} ({pfx}-XXXX-XXXX)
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

            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/75 p-3.5 dark:border-emerald-800 dark:bg-[#031A12]/60">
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

            {/* Nama Klien & Asal Sekolah / Instansi Terpisah */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="new-client-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Nama Klien *
                </label>
                <input
                  id="new-client-name"
                  type="text"
                  required
                  value={namaKlien}
                  onChange={(e) => setNamaKlien(e.target.value)}
                  placeholder="Contoh: Budi Santoso, S.Pd."
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:placeholder:text-emerald-200/40"
                />
              </div>

              <div>
                <label
                  htmlFor="new-client-instansi"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Asal Sekolah / Instansi
                </label>
                <input
                  id="new-client-instansi"
                  type="text"
                  value={instansi}
                  onChange={(e) => setInstansi(e.target.value)}
                  placeholder="Contoh: SMA Negeri 1 Nusantara"
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors duration-200 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#031A12] dark:text-white dark:placeholder:text-emerald-200/40"
                />
              </div>
            </div>

            {/* Kontak Pengingat Klien & Kuota Perangkat */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="new-client-email"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Email Klien (Pengingat)
                </label>
                <input
                  id="new-client-email"
                  type="email"
                  value={emailKlien}
                  onChange={(e) => setEmailKlien(e.target.value)}
                  placeholder="klien@sekolah.sch.id"
                  className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="new-client-wa"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  No. WhatsApp Klien
                </label>
                <input
                  id="new-client-wa"
                  type="tel"
                  value={noWhatsapp}
                  onChange={(e) => setNoWhatsapp(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="new-max-slots"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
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
                    id="new-max-slots"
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

            {/* Custom Siklus Per Tahun Masa Berlaku / Tanggal Kedaluwarsa */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-emerald-800 dark:bg-[#031A12]/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="new-expired-date"
                  className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
                >
                  Lama Masa Berlaku / Tanggal Kedaluwarsa (Siklus Tahunan)
                </label>
                <span className="font-mono text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                  {expiredDate ? `Exp: ${expiredDate}` : 'Selamanya'}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {YEAR_SHORTCUTS.map((yrs) => {
                  const targetVal = addYearsToToday(yrs);
                  const selected = expiredDate === targetVal;
                  return (
                    <button
                      key={yrs}
                      type="button"
                      onClick={() => handleSelectYears(yrs)}
                      className={`min-h-[34px] rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                        selected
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
                  className={`min-h-[34px] rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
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
                  id="new-expired-date"
                  type="date"
                  value={expiredDate}
                  onChange={(e) => setExpiredDate(e.target.value)}
                  className="min-h-[38px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
                />
              </div>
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
        )}
      </div>
    </div>
  );
};
