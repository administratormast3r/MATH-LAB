import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Code2,
  Download,
  Eye,
  FileSpreadsheet,
  Info,
  KeyRound,
  Lock,
  Shield,
  UserCheck,
  X,
} from 'lucide-react';
import type { CatalogSheetEntry, LicenseWorkbookMeta } from '../data/catalogSheetGenerator';
import { OFFICIAL_LOGO_LIGHT_BG, OFFICIAL_SLOGAN } from '../data/productCatalog';
import { APP_VERSION } from '../data/versionHistory';

interface ExcelPreviewModalProps {
  modEntry: CatalogSheetEntry;
  subEntries: CatalogSheetEntry[];
  workbookMeta: LicenseWorkbookMeta;
  customSheetNames?: string[];
  hasAppliedVba?: boolean;
  onClose: () => void;
  onDownloadXlsm: (adminDirectMode: boolean) => void;
  onGenerateVba: () => void;
  canDownload?: boolean;
}

const SHEET_ACCENTS = [
  { hero: '#064E3B', bar: '#047857', accent: '#10B981', canvas: '#ECFDF5', border: '#6EE7B7' },
  { hero: '#1E3A8A', bar: '#1D4ED8', accent: '#2563EB', canvas: '#EFF6FF', border: '#93C5FD' },
  { hero: '#4C1D95', bar: '#6D28D9', accent: '#7C3AED', canvas: '#F5F3FF', border: '#C4B5FD' },
  { hero: '#881337', bar: '#BE123C', accent: '#E11D48', canvas: '#FFF1F2', border: '#FDA4AF' },
  { hero: '#7C2D12', bar: '#C2410C', accent: '#EA580C', canvas: '#FFF7ED', border: '#FDBA74' },
  { hero: '#134E4A', bar: '#0F766E', accent: '#0D9488', canvas: '#F0FDFA', border: '#5EEAD4' },
  { hero: '#713F12', bar: '#A16207', accent: '#CA8A04', canvas: '#FEFCE8', border: '#FDE047' },
  { hero: '#0C4A6E', bar: '#0369A1', accent: '#0284C7', canvas: '#F0F9FF', border: '#7DD3FC' },
];

export const ExcelPreviewModal: React.FC<ExcelPreviewModalProps> = ({
  modEntry,
  subEntries,
  workbookMeta,
  customSheetNames,
  hasAppliedVba = false,
  onClose,
  onDownloadXlsm,
  onGenerateVba,
  canDownload = true,
}) => {
  const [previewMode, setPreviewMode] = useState<'LICENSE' | 'ADMIN'>('LICENSE');
  const [activeSheetIdx, setActiveSheetIdx] = useState<number>(-1); // -1 = Dashboard
  const [infoPopup, setInfoPopup] = useState<'mode' | 'license' | null>(null);
  const [clockText, setClockText] = useState<string>(() =>
    new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockText(
        new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (infoPopup) setInfoPopup(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [infoPopup, onClose]);

  const resolvedTabs = useMemo(() => {
    if (customSheetNames && customSheetNames.length > 0) {
      return customSheetNames.map((name, i) => {
        const matched = subEntries.find(
          (s) =>
            s.excelTabName.toLowerCase() === name.toLowerCase() ||
            (s.subTopicLabel || '').toLowerCase() === name.toLowerCase()
        );
        return {
          tabName: name.slice(0, 31),
          label: matched?.subTopicLabel || name,
          theme: SHEET_ACCENTS[(i + 1) % SHEET_ACCENTS.length],
        };
      });
    }
    if (subEntries.length > 0) {
      return subEntries.map((s, i) => ({
        tabName: s.excelTabName,
        label: s.subTopicLabel || s.moduleName,
        theme: SHEET_ACCENTS[(i + 1) % SHEET_ACCENTS.length],
      }));
    }
    return [
      {
        tabName: modEntry.excelTabName,
        label: modEntry.moduleName,
        theme: SHEET_ACCENTS[1],
      },
    ];
  }, [customSheetNames, subEntries, modEntry]);

  const activeSub = activeSheetIdx >= 0 ? resolvedTabs[activeSheetIdx] : null;
  const activeTheme = activeSub ? activeSub.theme : SHEET_ACCENTS[0];
  const isAdmin = previewMode === 'ADMIN';
  const todayIndo = useMemo(
    () =>
      new Date().toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    []
  );

  const clientDisplay = workbookMeta.clientName || 'Pengguna Lisensi';
  const licenseDisplay = isAdmin ? 'MODE ADMIN' : workbookMeta.licenseKey || 'AHA111-XXXX-XXXX';
  const statusDisplay = isAdmin ? 'AKSES PENUH' : 'AKTIF (SIMULASI)';
  const modeLabel = isAdmin ? 'MODE ADMIN (AKSES PENUH)' : 'PENGGUNA LISENSI';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#031A12]/80 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau Excel ${modEntry.moduleName}`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-emerald-300/70 bg-white shadow-2xl dark:border-emerald-700/80 dark:bg-[#051B13]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 bg-slate-50 px-4 py-3 sm:px-5 dark:border-emerald-900/70 dark:bg-[#031A12]">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#064E3B] text-white">
              <Eye className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                  Pratinjau Langsung Excel VBA — {modEntry.moduleName}
                </h2>
                <span className="font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  {APP_VERSION}
                </span>
                {hasAppliedVba && (
                  <span className="inline-flex items-center gap-1 rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-900 dark:bg-sky-900/70 dark:text-sky-100">
                    <Code2 className="h-3 w-3" />
                    VBA Terbaru Aktif
                  </span>
                )}
              </div>
              <p className="truncate font-mono text-[11px] text-slate-500 dark:text-emerald-200/70">
                {modEntry.canonicalName}.xlsm · {resolvedTabs.length} sheet Sub Judul
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Switcher Mode Pengguna vs Admin */}
            <div className="inline-flex items-center rounded-lg bg-slate-200/80 p-1 dark:bg-[#062117]">
              <button
                type="button"
                onClick={() => {
                  setPreviewMode('LICENSE');
                  setInfoPopup(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  !isAdmin
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/80 dark:hover:text-white'
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>Mode Lisensi</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewMode('ADMIN');
                  setInfoPopup(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  isAdmin
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/80 dark:hover:text-white'
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                <span>Mode Admin</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau Excel"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Simulated Excel Canvas */}
        <div
          className="relative flex-1 overflow-y-auto p-4 sm:p-6"
          style={{ backgroundColor: activeTheme.canvas }}
        >
          <div className="mx-auto max-w-4xl overflow-hidden rounded-xl border-2 bg-white shadow-lg" style={{ borderColor: activeTheme.border }}>
            {/* Top Excel Accent Bar */}
            <div
              className="flex items-center justify-between px-4 py-1.5 text-white"
              style={{ backgroundColor: activeTheme.bar }}
            >
              <span className="font-mono text-[10px] font-semibold opacity-90">
                {isAdmin ? 'EXCEL UNPROTECTED (ADMIN EDIT MODE)' : 'EXCEL PROTECTED (LICENSE MODE)'}
              </span>
              {activeSub && (
                <button
                  type="button"
                  onClick={() => setActiveSheetIdx(-1)}
                  className="inline-flex items-center gap-1 rounded px-2.5 py-0.5 text-[10px] font-bold text-white transition hover:brightness-110"
                  style={{ backgroundColor: activeTheme.hero }}
                >
                  <ArrowLeft className="h-3 w-3" />
                  <span>Kembali ke Dashboard</span>
                </button>
              )}
            </div>

            {/* Hero Banner */}
            <div
              className="flex flex-col items-center justify-center px-4 py-5 text-center text-white"
              style={{ backgroundColor: activeTheme.hero }}
            >
              <div className="mb-2.5 inline-flex items-center justify-center rounded-xl border border-white/50 bg-white px-5 py-2.5 shadow-sm">
                <img
                  src={OFFICIAL_LOGO_LIGHT_BG}
                  alt="AHA MathLab"
                  className="h-14 w-auto max-w-[220px] object-contain"
                />
              </div>
              <p className="mt-0.5 text-xs font-bold text-emerald-100">{OFFICIAL_SLOGAN}</p>
              <p className="text-[11px] text-slate-200/90">Media Pembelajaran Matematika Interaktif</p>
            </div>

            {/* Clickable User/License Strip */}
            <div className="px-4 pt-2.5">
              <button
                type="button"
                onClick={() => setInfoPopup('license')}
                className="w-full rounded-full border px-3 py-1.5 text-center text-[11px] font-bold text-white transition hover:brightness-110"
                style={{ backgroundColor: activeTheme.bar, borderColor: activeTheme.border }}
                title="Klik untuk simulasi popup InfoPenggunaLisensi"
              >
                Pengguna: {clientDisplay} &nbsp;|&nbsp; Lisensi: {licenseDisplay} &nbsp;|&nbsp; Masa Aktif:{' '}
                {workbookMeta.expiredDate || 'Sesuai Lisensi'} &nbsp;|&nbsp; Status: {statusDisplay}
              </button>
            </div>

            {/* Page Title */}
            <h3
              className="px-4 pt-4 text-center text-lg font-extrabold tracking-wide uppercase"
              style={{ color: activeTheme.hero }}
            >
              {activeSub
                ? `${modEntry.moduleName} - ${activeSub.label}`
                : `${modEntry.groupName} - ${modEntry.categoryName} - ${modEntry.moduleName}`}
            </h3>

            {/* Content Area: Dashboard Cards OR Empty Sub-Sheet */}
            <div className="p-4">
              {!activeSub ? (
                <>
                  <div className="overflow-hidden rounded-xl border" style={{ borderColor: activeTheme.border }}>
                    <div
                      className="px-4 py-2 text-xs font-bold text-white"
                      style={{ backgroundColor: '#03382A' }}
                    >
                      Modul Induk: {modEntry.moduleName} &nbsp;|&nbsp; Kategori: {modEntry.categoryName} &nbsp;|&nbsp; Klik Sub Judul untuk membuka sheet:
                    </div>
                    <div className="grid grid-cols-1 gap-4 bg-white p-4 sm:grid-cols-2 md:grid-cols-4">
                      {resolvedTabs.map((t, idx) => (
                        <button
                          key={`${t.tabName}-${idx}`}
                          type="button"
                          onClick={() => setActiveSheetIdx(idx)}
                          className="group flex flex-col items-center rounded-xl border-2 bg-white p-3 text-center transition hover:-translate-y-0.5 hover:shadow-md"
                          style={{ borderColor: t.theme.accent }}
                        >
                          <div
                            className="flex h-16 w-full items-center justify-center rounded-lg text-white"
                            style={{ backgroundColor: t.theme.hero }}
                          >
                            <FileSpreadsheet className="h-8 w-8 opacity-90" />
                          </div>
                          <p className="mt-2.5 line-clamp-2 text-xs font-bold text-slate-900">
                            {t.label}
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                            {t.tabName} ({t.tabName.length}/31)
                          </p>
                          <span
                            className="mt-2.5 inline-flex w-full items-center justify-center rounded-md px-2 py-1 text-[11px] font-bold text-white"
                            style={{ backgroundColor: t.theme.accent }}
                          >
                            Buka Sheet →
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Action Bar (2 buttons matching v1.4.0 Excel rules!) */}
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() => setPreviewMode('LICENSE')}
                        className="rounded-lg bg-[#064E3B] py-2 text-xs font-bold text-white transition hover:bg-[#065F46]"
                      >
                        Mode User
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setInfoPopup('license')}
                        className="rounded-lg bg-[#059669] py-2 text-xs font-bold text-white transition hover:bg-[#047857]"
                      >
                        Ganti Lisensi
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setInfoPopup('mode')}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#B91C1C] py-2 text-xs font-bold text-white transition hover:bg-[#991B1B]"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>Kunci</span>
                    </button>
                  </div>

                  {/* Footer Bar */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-100 px-3.5 py-2 text-[11px] font-bold text-[#064E3B]">
                    <span>{todayIndo}</span>
                    <button
                      type="button"
                      onClick={() => setInfoPopup(isAdmin ? 'mode' : 'license')}
                      className={`rounded-full px-4 py-0.5 text-[10px] font-extrabold transition hover:brightness-95 ${
                        isAdmin
                          ? 'bg-amber-400 text-slate-900'
                          : 'bg-emerald-600 text-white'
                      }`}
                      title={
                        isAdmin
                          ? 'Klik untuk simulasi popup InfoModeAktif'
                          : 'Klik untuk simulasi popup InfoPenggunaLisensi'
                      }
                    >
                      {modeLabel}
                    </button>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Clock className="h-3 w-3" />
                      {clockText}
                    </span>
                  </div>
                </>
              ) : (
                <div className="overflow-hidden rounded-xl border-2" style={{ borderColor: activeTheme.border }}>
                  <div
                    className="flex items-center justify-between px-4 py-2 text-xs font-bold text-white"
                    style={{ backgroundColor: activeTheme.hero }}
                  >
                    <span>{activeSub.label.toUpperCase()}</span>
                    <span className="font-mono text-[10px] opacity-85">
                      Tab: {activeSub.tabName} ({activeSub.tabName.length}/31)
                    </span>
                  </div>
                  <div className="flex min-h-[210px] flex-col items-center justify-center bg-white p-6 text-center text-slate-500">
                    <FileSpreadsheet className="h-10 w-10 opacity-40" style={{ color: activeTheme.accent }} />
                    <p className="mt-2 text-sm font-bold text-slate-800">
                      Area Kerja Sheet Kosong Siap Isi
                    </p>
                    <p className="mt-1 max-w-md text-xs text-slate-500">
                      Seluruh isi, rumus, dan grafik pada sheet ini otomatis mengikuti template standar atau file Excel kustom yang Anda unggah.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Simulated VBA MsgBox Popup */}
          {infoPopup && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
              <div className="w-full max-w-md rounded-xl border border-slate-300 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 dark:border-slate-700">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    {infoPopup === 'mode' ? (
                      <Info className="h-4 w-4 text-amber-600" />
                    ) : (
                      <KeyRound className="h-4 w-4 text-emerald-600" />
                    )}
                    <span>
                      {infoPopup === 'mode'
                        ? 'AHA MATH LAB - Status Mode (Simulasi MsgBox)'
                        : 'AHA MATH LAB - Status Lisensi (Simulasi MsgBox)'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInfoPopup(null)}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 font-mono text-[11px] leading-relaxed text-slate-800 dark:bg-slate-800 dark:text-slate-100">
                  {infoPopup === 'mode'
                    ? `STATUS MODE AKTIF WORKBOOK\n\nMode Digunakan : ${modeLabel}\nModul          : ${modEntry.moduleName} (${modEntry.moduleCode})\nPengguna       : ${clientDisplay}\nHak Edit       : ${isAdmin ? 'Terbuka Penuh (Bebas ubah rumus, desain & sheet)' : 'Terbatas (Hanya area input yang dibuka Admin)'}\nProteksi Sheet : ${isAdmin ? 'Seluruh sheet & Dashboard tidak terproteksi' : 'Rumus & struktur workbook terlindungi'}\nStatus Lisensi : ${statusDisplay} (${licenseDisplay})\nVersi          : ${APP_VERSION}`
                    : `INFORMASI & STATUS LISENSI\n\nModul       : ${modEntry.moduleName} (${modEntry.moduleCode})\nPengguna    : ${clientDisplay}\nLisensi     : ${licenseDisplay}\nMasa Aktif  : ${workbookMeta.expiredDate || 'Sesuai Lisensi'}\nPerangkat   : Simulasi Pratinjau\nMode Akses  : ${modeLabel}\nStatus      : ${statusDisplay}\nVersi       : ${APP_VERSION}`}
                </pre>
                <div className="mt-3 text-right">
                  <button
                    type="button"
                    onClick={() => setInfoPopup(null)}
                    className="rounded-lg bg-[#064E3B] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#065F46]"
                  >
                    OK
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Simulated Excel Sheet Tab Bar */}
        <div className="flex items-center gap-1 overflow-x-auto border-t border-slate-300 bg-slate-100 px-3 py-1.5 dark:border-emerald-900 dark:bg-[#031A12]">
          <button
            type="button"
            onClick={() => setActiveSheetIdx(-1)}
            className={`shrink-0 rounded-t-md border-b-2 px-3 py-1 text-[11px] font-bold transition ${
              activeSheetIdx === -1
                ? 'border-[#064E3B] bg-white text-[#064E3B] shadow-xs dark:bg-[#062117] dark:text-emerald-200'
                : 'border-transparent text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-white/10'
            }`}
          >
            Dashboard
          </button>
          {resolvedTabs.map((t, idx) => (
            <button
              key={`tab-${t.tabName}-${idx}`}
              type="button"
              onClick={() => setActiveSheetIdx(idx)}
              className={`shrink-0 rounded-t-md border-b-2 px-3 py-1 text-[11px] font-semibold transition ${
                activeSheetIdx === idx
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#062117] dark:text-white'
                  : 'border-transparent text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-white/10'
              }`}
              style={{ borderBottomColor: activeSheetIdx === idx ? t.theme.accent : 'transparent' }}
            >
              {t.tabName}
            </button>
          ))}
        </div>

        {/* Modal Action Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-emerald-100 bg-white px-4 py-3 sm:px-5 dark:border-emerald-900/70 dark:bg-[#062117]">
          <p className="text-[11px] text-slate-500 dark:text-emerald-200/70">
            Klik kartu Sub Judul, tab sheet bawah, strip info lisensi, atau lencana mode untuk menguji alur Excel VBA.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!canDownload}
              onClick={() => onGenerateVba()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-sky-600 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-950 hover:bg-sky-100 disabled:opacity-45 dark:border-sky-600/80 dark:bg-sky-950/60 dark:text-sky-100"
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Generate Code VBA</span>
            </button>
            <button
              type="button"
              disabled={!canDownload}
              onClick={() => onDownloadXlsm(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-45"
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Unduh Mode Admin (.xlsm)</span>
            </button>
            <button
              type="button"
              disabled={!canDownload}
              onClick={() => onDownloadXlsm(false)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download Excel (.xlsm)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
