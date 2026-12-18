import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Lock,
  Maximize2,
  Minimize2,
  Sigma,
  TableProperties,
  Wand2,
} from 'lucide-react';
import {
  buildGeoLabVbaScript,
  downloadGeoLabAutoXlsmBuilderVbs,
  downloadGeoLabExcelStarterWithVba,
} from '../data/geoLabScripts';
import {
  buildExtraLabVbaScript,
  downloadExtraLabAutoXlsmBuilderVbs,
  downloadExtraLabExcelStarterWithVba,
  EXTRA_LABS,
  EXTRA_LAB_IDS,
  type ExtraLabId,
} from '../data/mathLabsSuite';
import { APP_VERSION } from '../data/versionHistory';

import { CustomExcelLabUploader } from './CustomExcelLabUploader';

interface ScriptsVaultViewProps {
  gasUrl: string;
}

type LabId = 'GEO_LAB' | ExtraLabId;

const ALL_LAB_TABS: { id: LabId; label: string; sub: string }[] = [
  { id: 'GEO_LAB', label: 'GEO_LAB', sub: 'Transformasi Geometri' },
  { id: 'MATRIX_LAB', label: 'MATRIX_LAB', sub: 'Matriks & Cramer' },
  { id: 'FUNCTION_LAB', label: 'FUNCTION_LAB', sub: 'Fungsi, Invers & Log' },
  { id: 'ALGEBRA_LAB', label: 'ALGEBRA_LAB', sub: 'Kuadrat, Deret & PL' },
  { id: 'POLYNOM_LAB', label: 'POLYNOM_LAB', sub: 'Horner, Faktor & Vieta' },
  { id: 'CALCULUS_LAB', label: 'CALCULUS_LAB', sub: 'Limit, Turunan & Integral' },
  { id: 'TRIGONO_LAB', label: 'TRIGONO_LAB', sub: 'Trigonometri & Segitiga' },
  { id: 'VECTOR_LAB', label: 'VECTOR_LAB', sub: 'Vektor R2/R3 & Cross' },
  { id: 'STATPROB_LAB', label: 'STATPROB_LAB', sub: 'Statistika & Peluang' },
];

const STORAGE_LAB_PREFS = 'aha_math_lab_vault_prefs';

interface LabVisibilityPrefs {
  panelMinimized: boolean;
  showCode: boolean;
}

function readLabPrefs(): LabVisibilityPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_LAB_PREFS);
    if (!raw) {
      return { panelMinimized: false, showCode: false };
    }
    const parsed = JSON.parse(raw) as Partial<LabVisibilityPrefs>;
    return {
      panelMinimized: Boolean(parsed.panelMinimized),
      showCode: Boolean(parsed.showCode),
    };
  } catch {
    return { panelMinimized: false, showCode: false };
  }
}

export const ScriptsVaultView: React.FC<ScriptsVaultViewProps> = ({ gasUrl }) => {
  const [vaultTab, setVaultTab] = useState<'catalog' | 'custom_upload'>('catalog');
  const [activeLab, setActiveLab] = useState<LabId>('GEO_LAB');
  const [copied, setCopied] = useState(false);
  const [prefs, setPrefs] = useState<LabVisibilityPrefs>(() => readLabPrefs());

  useEffect(() => {
    localStorage.setItem(STORAGE_LAB_PREFS, JSON.stringify(prefs));
  }, [prefs]);

  const geoVbaCode = useMemo(() => buildGeoLabVbaScript(gasUrl), [gasUrl]);
  const extraVbaMap = useMemo(() => {
    const map = {} as Record<ExtraLabId, string>;
    for (const id of EXTRA_LAB_IDS) {
      map[id] = buildExtraLabVbaScript(id, gasUrl);
    }
    return map;
  }, [gasUrl]);

  const isGeo = activeLab === 'GEO_LAB';
  const activeExtra = !isGeo ? EXTRA_LABS[activeLab] : null;
  const displayedCode = isGeo ? geoVbaCode : extraVbaMap[activeLab];
  const currentBasFilename = isGeo
    ? 'AHA_MATH_LAB_GEO_LAB.bas'
    : activeExtra!.basFilename;

  const toggleShowCode = () => {
    setPrefs((prev) => ({ ...prev, showCode: !prev.showCode }));
  };

  const togglePanelMinimized = () => {
    setPrefs((prev) => ({ ...prev, panelMinimized: !prev.panelMinimized }));
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(displayedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadBas = () => {
    const blob = new Blob([displayedCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentBasFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadXls = () => {
    if (isGeo) {
      downloadGeoLabExcelStarterWithVba(gasUrl);
    } else {
      downloadExtraLabExcelStarterWithVba(activeLab, gasUrl);
    }
  };

  const handleDownloadVbs = () => {
    if (isGeo) {
      downloadGeoLabAutoXlsmBuilderVbs(gasUrl);
    } else {
      downloadExtraLabAutoXlsmBuilderVbs(activeLab, gasUrl);
    }
  };

  return (
    <section className="space-y-6">
      {/* Sub-Navigasi Menu LAB: 9 Modul Bawaan vs Upload File Excel Sendiri */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200/90 bg-white/95 p-2 backdrop-blur-md dark:border-emerald-800/80 dark:bg-[#062117]/95">
        <button
          type="button"
          onClick={() => setVaultTab('catalog')}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            vaultTab === 'catalog'
              ? 'bg-[#064E3B] text-white shadow-xs'
              : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:bg-[#092C1F] dark:text-emerald-200 dark:hover:bg-emerald-900'
          }`}
        >
          <Sigma className="h-4 w-4" />
          <span>9 Modul Spesialis Matematika</span>
        </button>

        <button
          type="button"
          onClick={() => setVaultTab('custom_upload')}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            vaultTab === 'custom_upload'
              ? 'bg-[#064E3B] text-white shadow-xs'
              : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:bg-[#092C1F] dark:text-emerald-200 dark:hover:bg-emerald-900'
          }`}
        >
          <Wand2 className="h-4 w-4 text-amber-400" />
          <span>Upload Excel Anda &amp; Terapkan VBA</span>
          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
            BARU
          </span>
        </button>
      </div>

      {vaultTab === 'custom_upload' ? (
        <CustomExcelLabUploader gasUrl={gasUrl} />
      ) : (
        <div className="rounded-xl border border-emerald-200/90 bg-white/95 p-5 backdrop-blur-md transition-colors duration-200 sm:p-6 dark:border-emerald-800/80 dark:bg-[#062117]/95">
          {/* Header Menu LAB */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-emerald-100 pb-4 dark:border-emerald-900/70">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <Lock className="h-3.5 w-3.5" />
                <span>Menu LAB Terproteksi · 9 Modul Spesialis Matematika</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-600 dark:text-slate-300">{APP_VERSION}</span>
              </div>
              <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                AHA MATH LAB — Generator Excel &amp; Script VBA (9 Suite LAB)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Pilih salah satu dari 9 modul LAB (<strong>GEO_LAB</strong>, <strong>MATRIX_LAB</strong>,{' '}
                <strong>FUNCTION_LAB</strong>, <strong>ALGEBRA_LAB</strong>, <strong>POLYNOM_LAB</strong>,{' '}
                <strong>CALCULUS_LAB</strong>, <strong>TRIGONO_LAB</strong>, <strong>VECTOR_LAB</strong>,{' '}
                <strong>STATPROB_LAB</strong>) untuk mengunduh file Excel (.xls), generator .XLSM (.vbs), atau skrip .bas.
              </p>
            </div>

            <button
              type="button"
              onClick={togglePanelMinimized}
              aria-expanded={!prefs.panelMinimized}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              {prefs.panelMinimized ? (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Tampilkan Panel LAB</span>
                </>
              ) : (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span>Minimize Panel</span>
                </>
              )}
            </button>
          </div>

          {prefs.panelMinimized ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/90 px-4 py-3 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-300">
              <span>
                Panel script 9 modul <strong>AHA MATH LAB</strong> sedang disembunyikan (minimized).
              </span>
              <button
                type="button"
                onClick={() => setPrefs((p) => ({ ...p, panelMinimized: false }))}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Sigma className="h-3.5 w-3.5" />
                <span>Buka 9 Modul LAB</span>
              </button>
            </div>
          ) : (
            <>
              {/* Selector Grid 9 Modul LAB */}
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {ALL_LAB_TABS.map((tab) => {
                const selected = activeLab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveLab(tab.id);
                      setCopied(false);
                    }}
                    className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-colors ${
                      selected
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-950 shadow-xs dark:border-emerald-500 dark:bg-emerald-900/60 dark:text-emerald-100'
                        : 'border-emerald-200/80 bg-[#F2F7F4] text-slate-700 hover:border-emerald-300 hover:bg-white dark:border-emerald-800/70 dark:bg-[#031A12] dark:text-slate-300 dark:hover:bg-[#092C1F]'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 font-mono text-xs font-bold">
                      {tab.id === 'GEO_LAB' ? (
                        <Compass className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
                      ) : (
                        <Sigma className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                      )}
                      <span className="truncate">{tab.label}</span>
                    </span>
                    <span className="mt-0.5 line-clamp-1 text-[11px] opacity-80">{tab.sub}</span>
                  </button>
                );
              })}
            </div>

            {/* Instruksi Pemasangan Ringkas */}
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700 transition-colors duration-200 dark:border-slate-700/80 dark:bg-slate-950/90 dark:text-slate-300">
              {isGeo ? (
                <ol className="space-y-1.5">
                  <li>
                    <strong>1. File Excel GEO_LAB Macro-Enabled Otomatis (.XLSM):</strong> Klik{' '}
                    <span className="font-semibold">Generator .XLSM GEO_LAB (.vbs)</span> untuk menghasilkan{' '}
                    <span className="font-mono">AHA_GEO_LAB_Protected.xlsm</span> dengan sheet kontrol{' '}
                    <span className="font-mono">AHA_GEO_LAB</span> tersembunyi (<span className="font-mono">VeryHidden</span> &amp; terproteksi) serta sheet utama <span className="font-mono">Dashboard</span>. Admin dapat memakai <span className="font-semibold">Mode Edit Admin</span> (login akun AHA MATH LAB) untuk membuka &amp; mengedit seluruh sheet maupun menu.
                  </li>
                  <li>
                    <strong>2. 5 Sheet Transformasi Geometri + Sub-Modul Lengkap:</strong> Workbook berisi{' '}
                    <span className="font-mono">1_Transformasi_Titik</span>, <span className="font-mono">2_Translasi_Fungsi</span>,{' '}
                    <span className="font-mono">3_Refleksi_Fungsi</span> (5 sub-modul: <span className="font-mono">x=h</span>,{' '}
                    <span className="font-mono">y=k</span>, <span className="font-mono">(0,0)</span>, <span className="font-mono">x=y</span>,{' '}
                    <span className="font-mono">x=-y</span>), <span className="font-mono">4_Dilatasi_Fungsi</span>, dan{' '}
                    <span className="font-mono">5_Rotasi_Fungsi</span> (5 sub-modul: sudut <span className="font-mono">θ</span>,{' '}
                    <span className="font-mono">90°</span>, <span className="font-mono">180°</span>, <span className="font-mono">270°</span>,{' '}
                    <span className="font-mono">-90°</span>).
                  </li>
                  <li>
                    <strong>3. Cara Manual:</strong> Tekan <span className="font-mono font-semibold">Alt + F11</span> di Excel &rarr;{' '}
                    <span className="font-mono font-semibold">Insert &gt; Module</span> &rarr; tempel kode VBA{' '}
                    <span className="font-mono">{currentBasFilename}</span> di bawah.
                  </li>
                </ol>
              ) : (
                <ol className="space-y-1.5">
                  <li>
                    <strong>1. File Excel {activeExtra!.shortName} Macro-Enabled (.XLSM):</strong> Klik{' '}
                    <span className="font-semibold">Generator .XLSM {activeExtra!.shortName} (.vbs)</span> untuk menghasilkan{' '}
                    <span className="font-mono">{activeExtra!.xlsmFilename}</span> dengan sheet kontrol{' '}
                    <span className="font-mono">{activeExtra!.controlSheet}</span> tersembunyi (<span className="font-mono">VeryHidden</span> &amp; terproteksi) serta sheet utama <span className="font-mono">Dashboard</span> dan fitur{' '}
                    <span className="font-semibold">Mode Edit Admin</span> (Username &amp; Password akun AHA MATH LAB).
                  </li>
                  <li>
                    <strong>2. 5 Sheet Berumus Otomatis ({activeExtra!.shortName}):</strong>{' '}
                    {activeExtra!.modules.map((m, idx) => (
                      <React.Fragment key={m.sheetName}>
                        {idx > 0 && ', '}
                        <span className="font-mono">{m.sheetName}</span>
                      </React.Fragment>
                    ))}
                    . Seluruh sheet memiliki sel input biru muda dan sel hasil berumus Excel otomatis.
                  </li>
                  <li>
                    <strong>3. Cara Manual:</strong> Tekan <span className="font-mono font-semibold">Alt + F11</span> di Excel &rarr;{' '}
                    <span className="font-mono font-semibold">Insert &gt; Module</span> &rarr; tempel kode VBA{' '}
                    <span className="font-mono">{currentBasFilename}</span> di bawah.
                  </li>
                </ol>
              )}
            </div>

            {/* Pratinjau Tampilan Dashboard Workbook Excel */}
            {isGeo ? (
              <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/80 dark:bg-slate-950">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                  <div className="flex items-center gap-2">
                    <Compass className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                    <span>Pratinjau Workbook Excel: GEO_LAB ({APP_VERSION})</span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    <Lock className="h-3 w-3" />
                    <span>Sheet AHA_GEO_LAB: VeryHidden &amp; Protected</span>
                  </span>
                </div>

                <div className="overflow-x-auto p-3">
                  <div className="min-w-[600px] overflow-hidden rounded-lg border border-slate-200 bg-slate-100 text-xs dark:border-slate-800 dark:bg-slate-900/70">
                    <div className="flex items-center justify-between gap-3 bg-slate-900 px-4 py-2.5 text-white">
                      <div>
                        <p className="font-bold">
                          AHA MATH LAB :: GEO_LAB — Transformasi Geometri Interaktif ({APP_VERSION})
                        </p>
                        <p className="text-[10px] text-teal-300">
                          5 Modul Transformasi Geometri · 5 Sub-Modul Refleksi &amp; 5 Sub-Modul Rotasi
                        </p>
                      </div>
                      <div className="rounded bg-emerald-700 px-2.5 py-1 font-mono text-[10px] font-bold text-white">
                        LISENSI AKTIF · AHA-XXXX
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-3 p-3">
                      <div className="col-span-4 space-y-2">
                        <div className="overflow-hidden rounded border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                          <div className="bg-slate-800 px-2.5 py-1.5 text-[10px] font-bold text-white">
                            5 SHEET GEO_LAB
                          </div>
                          <ul className="divide-y divide-slate-100 text-[11px] font-semibold text-teal-700 dark:divide-slate-800 dark:text-teal-400">
                            <li className="px-2.5 py-1">1. TRANSFORMASI TITIK</li>
                            <li className="px-2.5 py-1">2. TRANSLASI FUNGSI</li>
                            <li className="px-2.5 py-1">3. REFLEKSI FUNGSI (5 Sub)</li>
                            <li className="px-2.5 py-1">4. DILATASI FUNGSI</li>
                            <li className="px-2.5 py-1">5. ROTASI FUNGSI (5 Sub)</li>
                          </ul>
                        </div>

                        <div className="overflow-hidden rounded border border-slate-200 bg-white p-2 text-[10px] dark:border-slate-700 dark:bg-slate-900">
                          <p className="font-bold text-slate-900 dark:text-white">
                            Sub-Modul Refleksi &amp; Rotasi:
                          </p>
                          <p className="mt-1 text-slate-600 dark:text-slate-300">
                            Refleksi: <span className="font-mono">x=h, y=k, (0,0), x=y, x=-y</span>
                          </p>
                          <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                            Rotasi: <span className="font-mono">θ, 90°, 180°, 270°, -90°</span>
                          </p>
                        </div>
                      </div>

                      <div className="col-span-8 space-y-2.5">
                        <div className="grid grid-cols-3 gap-2 text-[10px]">
                          {[
                            {
                              title: '1. TRANSFORMASI TITIK',
                              sheet: '1_Transformasi_Titik',
                              sub: 'Translasi, Refleksi, Dilatasi, Rotasi titik P(x, y)',
                            },
                            {
                              title: '2. TRANSLASI FUNGSI',
                              sheet: '2_Translasi_Fungsi',
                              sub: 'Pergeseran kurva y = ax² + bx + c oleh T(p, q)',
                            },
                            {
                              title: '3. REFLEKSI FUNGSI',
                              sheet: '3_Refleksi_Fungsi',
                              sub: 'Sub: x=h, y=k, (0,0), x=y, dan x=-y',
                            },
                            {
                              title: '4. DILATASI FUNGSI',
                              sheet: '4_Dilatasi_Fungsi',
                              sub: 'Faktor skala k pada pusat O(0,0) & P(p,q)',
                            },
                            {
                              title: '5. ROTASI FUNGSI',
                              sheet: '5_Rotasi_Fungsi',
                              sub: 'Sub: sudut θ, 90°, 180°, 270°, dan -90°',
                            },
                          ].map((mod) => (
                            <div
                              key={mod.sheet}
                              className="flex flex-col justify-between rounded border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900"
                            >
                              <div>
                                <p className="font-bold text-slate-900 dark:text-white">{mod.title}</p>
                                <p className="mt-0.5 font-mono text-[9px] text-slate-500 dark:text-slate-400">
                                  {mod.sheet}
                                </p>
                                <p className="mt-1 text-[9.5px] text-slate-600 dark:text-slate-300">
                                  {mod.sub}
                                </p>
                              </div>
                              <span className="mt-1.5 rounded bg-teal-700 px-2 py-0.5 text-center font-semibold text-white">
                                Buka Modul &rarr;
                              </span>
                            </div>
                          ))}
                          <div className="flex flex-col justify-between rounded border border-slate-300 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800/80">
                            <p className="font-bold text-slate-900 dark:text-white">Keamanan Lisensi</p>
                            <p className="mt-0.5 text-[9px] text-slate-500 dark:text-slate-400">
                              AHA_GEO_LAB VeryHidden
                            </p>
                            <span className="mt-1.5 rounded bg-slate-900 px-2 py-0.5 text-center font-semibold text-white">
                              Verifikasi Ulang
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-4 gap-2 rounded border border-slate-200 bg-white p-2 text-[9.5px] dark:border-slate-700 dark:bg-slate-900">
                          <span className="flex items-center rounded bg-slate-800 px-2 py-1 font-bold text-white">
                            KONTROL ADMIN (.XLSM)
                          </span>
                          <span className="flex items-center justify-center rounded bg-indigo-600 px-2 py-1 text-center font-semibold text-white">
                            Mode Edit Admin
                          </span>
                          <span className="flex items-center justify-center rounded bg-teal-700 px-2 py-1 text-center font-semibold text-white">
                            Edit Menu / Sheet
                          </span>
                          <span className="flex items-center justify-center rounded bg-slate-600 px-2 py-1 text-center font-semibold text-white">
                            Kunci Mode User
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 overflow-hidden rounded-xl border border-emerald-200/80 bg-white dark:border-emerald-800/80 dark:bg-[#031A12]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 bg-[#F2F7F4] px-4 py-2.5 text-xs font-semibold text-slate-700 dark:border-emerald-900/70 dark:bg-[#062117] dark:text-slate-200">
                  <div className="flex items-center gap-2">
                    <TableProperties className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                    <span>
                      Pratinjau Workbook Excel: {activeExtra!.shortName} ({APP_VERSION})
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    <Lock className="h-3 w-3" />
                    <span>Sheet {activeExtra!.controlSheet}: VeryHidden &amp; Protected</span>
                  </span>
                </div>

                <div className="overflow-x-auto p-3">
                  <div className="min-w-[600px] overflow-hidden rounded-lg border border-emerald-200 bg-[#F2F7F4] text-xs dark:border-emerald-800 dark:bg-[#062117]/70">
                    <div className="flex items-center justify-between gap-3 bg-[#064E3B] px-4 py-2.5 text-white">
                      <div>
                        <p className="font-bold">
                          AHA MATH LAB :: {activeExtra!.fullTitle} ({APP_VERSION})
                        </p>
                        <p className="text-[10px] text-emerald-200">{activeExtra!.tagline}</p>
                      </div>
                      <div className="rounded bg-emerald-700 px-2.5 py-1 font-mono text-[10px] font-bold text-white">
                        LISENSI AKTIF · AHA-XXXX
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-3 p-3">
                      <div className="col-span-4 space-y-2">
                        <div className="overflow-hidden rounded border border-emerald-200 bg-white dark:border-emerald-800 dark:bg-[#062117]">
                          <div className="bg-[#065F46] px-2.5 py-1.5 text-[10px] font-bold text-white">
                            5 SHEET {activeExtra!.shortName}
                          </div>
                          <ul className="divide-y divide-emerald-100 text-[11px] font-semibold text-emerald-800 dark:divide-emerald-900/70 dark:text-emerald-300">
                            {activeExtra!.modules.map((m) => (
                              <li key={m.sheetName} className="px-2.5 py-1">
                                {m.title}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="overflow-hidden rounded border border-slate-200 bg-white p-2 text-[10px] dark:border-slate-700 dark:bg-slate-900">
                          <p className="font-bold text-slate-900 dark:text-white">
                            Struktur Sel Sheet:
                          </p>
                          <p className="mt-1 text-slate-600 dark:text-slate-300">
                            Input Biru Muda = parameter soal bebas diubah; Output Hijau = rumus Excel otomatis.
                          </p>
                        </div>
                      </div>

                      <div className="col-span-8 space-y-2.5">
                        <div className="grid grid-cols-3 gap-2 text-[10px]">
                          {activeExtra!.modules.map((mod) => (
                            <div
                              key={mod.sheetName}
                              className="flex flex-col justify-between rounded border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900"
                            >
                              <div>
                                <p className="font-bold text-slate-900 dark:text-white">{mod.title}</p>
                                <p className="mt-0.5 font-mono text-[9px] text-slate-500 dark:text-slate-400">
                                  {mod.sheetName}
                                </p>
                                <p className="mt-1 text-[9.5px] text-slate-600 dark:text-slate-300">
                                  {mod.shortDesc}
                                </p>
                              </div>
                              <span
                                className="mt-1.5 rounded px-2 py-0.5 text-center font-semibold text-white"
                                style={{ backgroundColor: activeExtra!.accentHex }}
                              >
                                Buka Modul &rarr;
                              </span>
                            </div>
                          ))}
                          <div className="flex flex-col justify-between rounded border border-slate-300 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800/80">
                            <p className="font-bold text-slate-900 dark:text-white">Keamanan Lisensi</p>
                            <p className="mt-0.5 text-[9px] text-slate-500 dark:text-slate-400">
                              {activeExtra!.controlSheet} VeryHidden
                            </p>
                            <span className="mt-1.5 rounded bg-slate-900 px-2 py-0.5 text-center font-semibold text-white">
                              Verifikasi Ulang
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-4 gap-2 rounded border border-slate-200 bg-white p-2 text-[9.5px] dark:border-slate-700 dark:bg-slate-900">
                          <span className="flex items-center rounded bg-slate-800 px-2 py-1 font-bold text-white">
                            KONTROL ADMIN (.XLSM)
                          </span>
                          <span className="flex items-center justify-center rounded bg-indigo-600 px-2 py-1 text-center font-semibold text-white">
                            Mode Edit Admin
                          </span>
                          <span className="flex items-center justify-center rounded bg-teal-700 px-2 py-1 text-center font-semibold text-white">
                            Edit Menu / Sheet
                          </span>
                          <span className="flex items-center justify-center rounded bg-slate-600 px-2 py-1 text-center font-semibold text-white">
                            Kunci Mode User
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tombol Unduh Excel, Generator XLSM, .bas & Salin Script */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
              <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                {currentBasFilename} ({activeLab} · {APP_VERSION})
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadXls}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200 dark:hover:bg-emerald-900/70 whitespace-nowrap"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  <span>Download Excel {activeLab} (.xls)</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadVbs}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-900 transition-colors hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/70 dark:text-teal-200 dark:hover:bg-teal-900/70 whitespace-nowrap"
                >
                  <Wand2 className="h-4 w-4" />
                  <span>Generator .XLSM {activeLab} (.vbs)</span>
                </button>

                <button
                  type="button"
                  onClick={toggleShowCode}
                  aria-expanded={prefs.showCode}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900 whitespace-nowrap"
                >
                  {prefs.showCode ? (
                    <>
                      <EyeOff className="h-4 w-4" />
                      <span>Sembunyikan Script</span>
                      <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4" />
                      <span>Tampilkan Script</span>
                      <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadBas}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100 dark:hover:bg-emerald-900 whitespace-nowrap"
                >
                  <Download className="h-4 w-4" />
                  <span>Unduh .bas</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] whitespace-nowrap"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  <span>{copied ? 'Kode Tersalin' : 'Salin Script'}</span>
                </button>
              </div>
            </div>

            {prefs.showCode ? (
              <pre className="mt-3 max-h-[480px] overflow-auto rounded-xl border border-emerald-200 bg-[#031A12] p-4 font-mono text-xs leading-relaxed text-emerald-50 dark:border-emerald-800/80">
                {displayedCode}
              </pre>
            ) : (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-emerald-300 bg-[#F2F7F4] px-4 py-3 text-xs text-slate-600 dark:border-emerald-800 dark:bg-[#031A12] dark:text-slate-300">
                <span>
                  Kode sumber{' '}
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                    {currentBasFilename}
                  </span>{' '}
                  disembunyikan (minimized). Anda tetap dapat langsung menyalin atau mengunduhnya,
                  atau klik <strong>Tampilkan Script</strong> untuk melihat isi kode.
                </span>
                <button
                  type="button"
                  onClick={toggleShowCode}
                  className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Tampilkan</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
      )}
    </section>
  );
};
