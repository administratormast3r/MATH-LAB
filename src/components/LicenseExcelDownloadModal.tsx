import React, { useMemo } from 'react';
import { Download, FileSpreadsheet, KeyRound, Layers, Wand2, X } from 'lucide-react';
import {
  downloadCatalogSheetBas,
  downloadCatalogSheetVbsBuilder,
  downloadCatalogSheetXlsx,
  downloadCombinedLicenseWorkbookXlsx,
  getActiveEntriesForLicense,
  type LicenseWorkbookMeta,
} from '../data/catalogSheetGenerator';
import { MODULE_CATALOG_GROUPS } from '../data/productCatalog';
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

  const liveGroups = useMemo(
    () =>
      Array.isArray(siteConfig.catalogGroups) && siteConfig.catalogGroups.length > 0
        ? siteConfig.catalogGroups
        : MODULE_CATALOG_GROUPS,
    [siteConfig.catalogGroups]
  );

  const activeEntries = useMemo(() => {
    if (!item) return [];
    return getActiveEntriesForLicense(item.kode_modul, item.allowed_labs, liveGroups).allEntries;
  }, [item, liveGroups]);

  if (!item) return null;

  const licenseMeta: LicenseWorkbookMeta = {
    licenseKey: item.license_key,
    clientName: item.nama_klien,
    expiredDate: item.expired_date || 'Selamanya',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#031A12]/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-2xl border border-emerald-200 bg-white shadow-2xl sm:rounded-2xl dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-50">
        <div className="flex items-center justify-between gap-4 border-b border-emerald-100 px-6 py-4 dark:border-emerald-900/70">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
              <FileSpreadsheet className="h-4 w-4" />
              <span>Unduh File Excel VBA per Lab Aktif</span>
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
              <span>Exp: {item.expired_date || 'Selamanya'}</span>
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
            <div>
              <p className="text-xs font-bold text-emerald-950 dark:text-emerald-100">
                Workbook Excel Sudah Terisi Lisensi Otomatis
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-800/90 dark:text-emerald-200/75">
                Kode lisensi, nama klien, dan masa berlaku otomatis tertanam di dalam worksheet dan skrip VBA.
              </p>
            </div>
            {activeEntries.length > 0 && (
              <button
                type="button"
                onClick={() => void downloadCombinedLicenseWorkbookXlsx(activeEntries, gasUrl, licenseMeta)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#065F46] whitespace-nowrap shrink-0"
              >
                <Layers className="h-4 w-4" />
                <span>Unduh Gabungan Semua Lab + VBA (.xlsm)</span>
              </button>
            )}
          </div>

          {activeEntries.length === 0 ? (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-center text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              Belum ada modul atau sub-modul aktif yang terpasang pada lisensi ini. Aktifkan minimal 1 modul terlebih dahulu melalui tombol Edit atau strip modul.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 dark:divide-emerald-800/70 dark:border-emerald-800">
              {activeEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col justify-between gap-3 bg-white p-4 sm:flex-row sm:items-center dark:bg-[#062117]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      {entry.subTopicLabel || entry.moduleName}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-emerald-200/70">
                      {entry.groupName} · {entry.categoryName}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[10px] text-emerald-800 dark:text-emerald-300">
                      {entry.canonicalName}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void downloadCatalogSheetXlsx(entry, gasUrl, licenseMeta)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#064E3B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#065F46] whitespace-nowrap"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      <span>.xlsm (VBA)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadCatalogSheetBas(entry, gasUrl, licenseMeta)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200 whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>.bas</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadCatalogSheetVbsBuilder(entry, gasUrl, licenseMeta)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-100 dark:border-teal-700 dark:bg-teal-950/60 dark:text-teal-200 whitespace-nowrap"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      <span>.vbs</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-200 px-6 py-3.5 dark:border-emerald-800">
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
