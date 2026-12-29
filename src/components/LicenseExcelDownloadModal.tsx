import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, KeyRound, Layers, Loader2, Wand2, X } from 'lucide-react';
import {
  downloadCatalogSheetVbsBuilder,
  downloadCatalogSheetXlsm,
  downloadCombinedLicenseWorkbookVbsBuilder,
  downloadCombinedLicenseWorkbookXlsm,
  getActiveEntriesForLicense,
  type CatalogSheetEntry,
  type LicenseWorkbookMeta,
} from '../data/catalogSheetGenerator';
import { MODULE_CATALOG_GROUPS } from '../data/productCatalog';
import { formatDateIndo } from '../services/dateFormat';
import { useSiteConfig } from '../services/siteConfig';
import type { LicenseItem } from '../types/license';

interface LicenseExcelDownloadModalProps {
  item: LicenseItem | null;
  gasUrl: string;
  onClose: () => void;
}

export const LicenseExcelDownloadModal: React.FC<LicenseExcelDownloadModalProps> = ({
  item,
  gasUrl,
  onClose,
}) => {
  const siteConfig = useSiteConfig();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const liveGroups = useMemo(
    () =>
      Array.isArray(siteConfig.catalogGroups) && siteConfig.catalogGroups.length > 0
        ? siteConfig.catalogGroups
        : MODULE_CATALOG_GROUPS,
    [siteConfig.catalogGroups]
  );

  const prefixConfig = useMemo(
    () => ({
      groupPrefixes: siteConfig.groupPrefixes || {},
      moduleSegmentPrefixes: siteConfig.moduleSegmentPrefixes || {},
      subTopicPrefixes: siteConfig.subTopicPrefixes || {},
      modulePrefixes: siteConfig.modulePrefixes || {},
    }),
    [
      siteConfig.groupPrefixes,
      siteConfig.moduleSegmentPrefixes,
      siteConfig.subTopicPrefixes,
      siteConfig.modulePrefixes,
    ]
  );

  const activeData = useMemo(() => {
    if (!item) return { moduleEntries: [], allEntries: [] };
    return getActiveEntriesForLicense(
      item.kode_modul,
      item.allowed_labs,
      liveGroups,
      prefixConfig
    );
  }, [item, liveGroups, prefixConfig]);

  if (!item) return null;

  const licenseMeta: LicenseWorkbookMeta = {
    licenseKey: item.license_key,
    clientName: item.nama_klien,
    expiredDate: item.expired_date || 'Selamanya',
    adminPassword: siteConfig.excelAdminPassword,
  };

  const handleDownloadCombinedXlsm = async () => {
    setErrorMsg('');
    setBusyId('__combined__');
    try {
      await downloadCombinedLicenseWorkbookXlsm(activeData.allEntries, gasUrl, licenseMeta);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Gagal membuat file gabungan .xlsm: ${err.message}`
          : 'Gagal membuat file gabungan .xlsm.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadModuleXlsm = async (
    entry: CatalogSheetEntry,
    subEntries: CatalogSheetEntry[]
  ) => {
    setErrorMsg('');
    setBusyId(entry.id);
    try {
      await downloadCatalogSheetXlsm(entry, gasUrl, licenseMeta, subEntries);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Gagal membuat file .xlsm: ${err.message}`
          : 'Gagal membuat file .xlsm.'
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#031A12]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-2xl border border-emerald-200 bg-white shadow-2xl sm:rounded-2xl dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-50">
        <div className="flex items-center justify-between gap-4 border-b border-emerald-100 px-6 py-4 dark:border-emerald-900/70">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
              <FileSpreadsheet className="h-4 w-4" />
              <span>Download Excel VBA (.xlsm) &amp; Generator Excel VBA</span>
            </div>
            <h2 className="mt-0.5 truncate text-base font-bold text-slate-900 dark:text-white">
              {item.nama_klien}
            </h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-xs text-slate-600 dark:text-emerald-200/80">
              <span className="inline-flex items-center gap-1 font-bold text-emerald-900 dark:text-emerald-200">
                <KeyRound className="h-3.5 w-3.5" />
                {item.license_key}
              </span>
              <span aria-hidden="true">·</span>
              <span>Exp: {item.expired_date ? formatDateIndo(item.expired_date) : 'Selamanya'}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal unduh Excel VBA"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/75 p-4 dark:border-emerald-800 dark:bg-[#031A12]/80">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-emerald-950 dark:text-emerald-100">
                Workbook .XLSM Siap Pakai &amp; Terproteksi Gerbang Lisensi / Admin
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-800/90 dark:text-emerald-200/75">
                <strong>Download .xlsm</strong> langsung menyematkan kode VBA, logo resmi, Dashboard hijau, dan seluruh sheet Sub Judul. Gunakan <strong>Generator Excel VBA</strong> di Windows jika ingin membuat popup grafis <em>UserForm</em>.
              </p>
            </div>
            {activeData.allEntries.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busyId !== null}
                  onClick={() => void handleDownloadCombinedXlsm()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                >
                  {busyId === '__combined__' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  <span>
                    {busyId === '__combined__' ? 'Membuat...' : 'Download Gabungan (.xlsm)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadCombinedLicenseWorkbookVbsBuilder(
                      activeData.allEntries,
                      gasUrl,
                      licenseMeta
                    )
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-700 bg-white px-3 py-2 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-50 dark:border-emerald-700 dark:bg-[#062117] dark:text-emerald-200 whitespace-nowrap"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>Generator Excel VBA (Gabungan)</span>
                </button>
              </div>
            )}
          </div>

          {errorMsg && (
            <p className="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
              {errorMsg}
            </p>
          )}

          {activeData.moduleEntries.length === 0 ? (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-center text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              Belum ada modul aktif yang terpasang pada lisensi ini. Aktifkan minimal 1 modul terlebih dahulu melalui tombol Edit atau strip modul.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 dark:divide-emerald-800/70 dark:border-emerald-800">
              {activeData.moduleEntries.map((entry) => {
                const subEntries = activeData.allEntries.filter(
                  (e) => e.moduleCode === entry.moduleCode && e.level === 'subtopic'
                );
                const isThisBusy = busyId === entry.id;
                return (
                  <div
                    key={entry.id}
                    className="flex flex-col justify-between gap-3 bg-white p-4 sm:flex-row sm:items-center dark:bg-[#062117]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {entry.moduleName}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-emerald-200/70">
                        {entry.groupName} · {entry.categoryName} · {subEntries.length} Sub Judul
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[10px] text-emerald-800 dark:text-emerald-300">
                        Prefix: {entry.prefixCode || entry.moduleCode} · {entry.canonicalName}
                      </p>
                      {subEntries.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {subEntries.slice(0, 6).map((sub) => (
                            <span
                              key={sub.id}
                              className="inline-flex rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-900 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-200"
                            >
                              {sub.excelTabName}
                            </span>
                          ))}
                          {subEntries.length > 6 && (
                            <span className="inline-flex rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-600 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-200/80">
                              +{subEntries.length - 6} sheet lagi
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() => void handleDownloadModuleXlsm(entry, subEntries)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                      >
                        {isThisBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        <span>{isThisBusy ? 'Membuat...' : 'Download .xlsm'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadCatalogSheetVbsBuilder(
                            entry,
                            gasUrl,
                            licenseMeta,
                            subEntries
                          )
                        }
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-700 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-[#092C1F] dark:text-emerald-200 whitespace-nowrap"
                      >
                        <Wand2 className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" />
                        <span>Generator Excel VBA</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-6 py-3.5 dark:border-emerald-800">
          <p className="text-[11px] text-slate-500 dark:text-emerald-200/75">
            <strong>Generator Excel VBA</strong> otomatis membersihkan blokir makro &amp; membangun UserForm interaktif 2-tab. Untuk <code>.xlsm</code> langsung dari browser, klik kanan → Properties → centang <strong>Unblock</strong> bila diminta Excel.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
