import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileUp,
  FolderOpen,
  Layers,
  Loader2,
  Search,
  Shield,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  analyzeUploadedExcel,
  buildCustomExcelAutoBuilderVbs,
  buildCustomExcelVbaScript,
  type CustomLabGenerationOptions,
  type UserUploadedExcelAnalysis,
} from '../data/customExcelLabGenerator';
import {
  buildCatalogSheetEntries,
  downloadCatalogSheetVbsBuilder,
  downloadCatalogSheetXlsm,
  downloadModuleTemplateXlsx,
  extractTemplateMetaFromWorkbook,
  TEMPLATE_META_SHEET_NAME,
  type CatalogSheetEntry,
  type LicenseWorkbookMeta,
} from '../data/catalogSheetGenerator';
import { MODULE_CATALOG_GROUPS } from '../data/productCatalog';
import { DEFAULT_GAS_URL } from '../services/licenseApi';
import { useSiteConfig } from '../services/siteConfig';
import {
  deleteCustomModuleWorkbook,
  listCustomModuleWorkbookMetas,
  saveCustomModuleWorkbook,
  subscribeCustomModuleWorkbooks,
  type CustomModuleWorkbookMeta,
} from '../services/customModuleTemplates';

interface CustomExcelLabUploaderProps {
  gasUrl: string;
  canDownloadSheets?: boolean;
  workbookMeta: LicenseWorkbookMeta;
  onJumpToCatalog?: (groupId?: string) => void;
}

const RESERVED_SHEETS = new Set([
  'dashboard',
  'gerbang_akses',
  'aha_lic_ctrl',
  'aha_math_lab',
  TEMPLATE_META_SHEET_NAME.toLowerCase(),
]);

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface SheetContentStats {
  cells: number;
  formulas: number;
  sample: string;
}

function inspectSheetStats(ws: XLSX.WorkSheet | undefined): SheetContentStats {
  if (!ws) return { cells: 0, formulas: 0, sample: '' };
  let cells = 0;
  let formulas = 0;
  let sample = '';
  for (const key of Object.keys(ws)) {
    if (key.startsWith('!')) continue;
    const cell = ws[key] as XLSX.CellObject | undefined;
    if (!cell) continue;
    const hasVal = cell.v !== undefined && cell.v !== null && String(cell.v).trim() !== '';
    const hasFormula = Boolean(cell.f);
    if (hasFormula) formulas += 1;
    if (hasVal || hasFormula) {
      cells += 1;
      if (!sample && hasVal) {
        const txt = String(cell.v).trim();
        if (txt && !txt.startsWith('⬅') && txt.length <= 40) {
          sample = `${key}: ${txt}`;
        }
      }
    }
  }
  return { cells, formulas, sample };
}

export const CustomExcelLabUploader: React.FC<CustomExcelLabUploaderProps> = ({
  gasUrl,
  canDownloadSheets = true,
  workbookMeta,
  onJumpToCatalog,
}) => {
  const siteConfig = useSiteConfig();
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const allEntries = useMemo(
    () => buildCatalogSheetEntries(liveGroups, prefixConfig),
    [liveGroups, prefixConfig]
  );
  const moduleEntries = useMemo(
    () => allEntries.filter((e) => e.level === 'module'),
    [allEntries]
  );
  const subTopicEntries = useMemo(
    () => allEntries.filter((e) => e.level === 'subtopic'),
    [allEntries]
  );

  const getSubEntriesForModule = (modEntry: CatalogSheetEntry) =>
    subTopicEntries.filter(
      (s) =>
        s.groupId === modEntry.groupId &&
        s.categoryId === modEntry.categoryId &&
        s.id.startsWith(`${modEntry.id}__`)
    );

  // Filter untuk Daftar Template Modul
  const [tplGroupId, setTplGroupId] = useState<string>('all');
  const [tplSearch, setTplSearch] = useState('');

  // Daftar workbook kustom yang tersimpan di IndexedDB
  const [savedMetas, setSavedMetas] = useState<CustomModuleWorkbookMeta[]>([]);
  const savedMetaMap = useMemo(() => {
    const m = new Map<string, CustomModuleWorkbookMeta>();
    for (const item of savedMetas) m.set(item.moduleId, item);
    return m;
  }, [savedMetas]);

  useEffect(() => {
    const refresh = () => {
      void listCustomModuleWorkbookMetas().then(setSavedMetas);
    };
    refresh();
    return subscribeCustomModuleWorkbooks(refresh);
  }, []);

  const filteredTemplateModules = useMemo(() => {
    const q = tplSearch.trim().toLowerCase();
    return moduleEntries.filter((mod) => {
      if (tplGroupId !== 'all' && mod.groupId !== tplGroupId) return false;
      if (!q) return true;
      const subs = getSubEntriesForModule(mod);
      return (
        mod.moduleName.toLowerCase().includes(q) ||
        mod.categoryName.toLowerCase().includes(q) ||
        mod.groupName.toLowerCase().includes(q) ||
        mod.canonicalName.toLowerCase().includes(q) ||
        subs.some((s) => (s.subTopicLabel || '').toLowerCase().includes(q))
      );
    });
  }, [moduleEntries, subTopicEntries, tplGroupId, tplSearch]);

  // Upload & analysis state
  const [analysis, setAnalysis] = useState<UserUploadedExcelAnalysis | null>(null);
  const [detectedModuleId, setDetectedModuleId] = useState<string | null>(null);
  const [targetModuleId, setTargetModuleId] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Standalone fallback options
  const [labTitle, setLabTitle] = useState('');
  const [labId, setLabId] = useState('');
  const [dashboardName, setDashboardName] = useState('Dashboard');
  const [controlName, setControlName] = useState('AHA_MATH_LAB');
  const [selectedSheets, setSelectedSheets] = useState<string[]>([]);
  const [includeBackButtons, setIncludeBackButtons] = useState(true);
  const [generated, setGenerated] = useState(false);
  const [savedLinkedModuleId, setSavedLinkedModuleId] = useState<string | null>(null);

  const effectiveGas = (gasUrl || DEFAULT_GAS_URL).trim();

  const targetModuleEntry = useMemo(
    () => moduleEntries.find((m) => m.id === targetModuleId) || null,
    [moduleEntries, targetModuleId]
  );

  const handleFileChange = async (file: File) => {
    setErrorMsg('');
    setStatusMsg('');
    setLoading(true);
    setGenerated(false);
    setSavedLinkedModuleId(null);
    setDetectedModuleId(null);
    try {
      const buffer = await file.arrayBuffer();
      const res = analyzeUploadedExcel(file, buffer);
      if (!res.sheetNames || res.sheetNames.length === 0) {
        throw new Error('File Excel tidak memiliki lembar kerja (sheet) yang valid.');
      }
      setAnalysis(res);

      // Deteksi otomatis modul induk dari sheet tersembunyi AHA_TEMPLATE_META
      const tplMeta = extractTemplateMetaFromWorkbook(res.workbook);
      let matched: CatalogSheetEntry | undefined;
      if (tplMeta?.moduleId) {
        matched = moduleEntries.find((m) => m.id === tplMeta.moduleId);
      }
      if (!matched && tplMeta?.canonicalName) {
        matched = moduleEntries.find(
          (m) => m.canonicalName.toLowerCase() === tplMeta.canonicalName!.toLowerCase()
        );
      }
      if (!matched && tplMeta?.moduleCode) {
        matched = moduleEntries.find(
          (m) => m.moduleCode.toLowerCase() === tplMeta.moduleCode!.toLowerCase()
        );
      }

      if (matched) {
        setDetectedModuleId(matched.id);
        setTargetModuleId(matched.id);
        setLabTitle(matched.moduleName);
        setLabId(matched.primaryLabId || matched.moduleCode);
      } else {
        setTargetModuleId(moduleEntries[0]?.id || '');
        const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[_.-]+/g, ' ');
        setLabTitle(baseName || 'Modul Matematika Interaktif');
        setLabId(
          baseName
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '_')
            .slice(0, 16) || 'CUSTOM_LAB'
        );
      }

      const candidateSheets = res.sheetNames.filter(
        (s) => !RESERVED_SHEETS.has(s.toLowerCase().trim()) && !s.toLowerCase().startsWith('aha_')
      );
      setSelectedSheets(candidateSheets.length > 0 ? candidateSheets : res.sheetNames);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Gagal membaca file Excel. Pastikan format .xlsx/.xlsm/.xls valid.'
      );
      setAnalysis(null);
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      void handleFileChange(files[0]);
    }
  };

  const options: CustomLabGenerationOptions = useMemo(
    () => ({
      labTitle:
        (targetModuleEntry ? targetModuleEntry.moduleName : labTitle.trim()) ||
        'Modul Matematika Interaktif',
      labId: (
        targetModuleEntry
          ? targetModuleEntry.primaryLabId || targetModuleEntry.moduleCode
          : labId.trim() || 'CUSTOM_LAB'
      )
        .toUpperCase()
        .replace(/[^A-Z0-9_]/g, '_'),
      dashboardSheetName: dashboardName.trim() || 'Dashboard',
      controlSheetName: controlName.trim() || 'AHA_MATH_LAB',
      selectedSheets,
      gasWebAppUrl: effectiveGas,
      includeBackButtons,
      adminPassword: siteConfig.excelAdminPassword,
    }),
    [
      targetModuleEntry,
      labTitle,
      labId,
      dashboardName,
      controlName,
      selectedSheets,
      effectiveGas,
      includeBackButtons,
      siteConfig.excelAdminPassword,
    ]
  );

  const generatedVba = useMemo(() => {
    if (!analysis) return '';
    return buildCustomExcelVbaScript(options);
  }, [analysis, options]);

  const handleSaveAndApplyToCatalog = async () => {
    if (!analysis) return;
    if (selectedSheets.length === 0) {
      setErrorMsg('Pilih minimal 1 sheet isi yang akan dihubungkan ke Dashboard & VBA.');
      return;
    }
    setErrorMsg('');
    setStatusMsg('');

    if (!targetModuleEntry) {
      setGenerated(true);
      setSavedLinkedModuleId(null);
      return;
    }

    setSaving(true);
    try {
      await saveCustomModuleWorkbook({
        moduleId: targetModuleEntry.id,
        canonicalName: targetModuleEntry.canonicalName,
        moduleName: targetModuleEntry.moduleName,
        moduleCode: targetModuleEntry.moduleCode,
        groupId: targetModuleEntry.groupId,
        categoryId: targetModuleEntry.categoryId,
        fileName: analysis.fileName,
        sizeBytes: analysis.fileSize,
        sheetNames: analysis.sheetNames,
        selectedSheets,
        uploadedAt: new Date().toISOString(),
        buffer: analysis.rawBuffer.slice(0),
      });
      setSavedLinkedModuleId(targetModuleEntry.id);
      setGenerated(true);
      setStatusMsg(
        `Berhasil! File "${analysis.fileName}" (${selectedSheets.length} sheet) telah diterapkan ke modul "${targetModuleEntry.moduleName}". Kini Anda dapat mengunduh versi Excel VBA (.xlsm) langsung di sini maupun dari tab Katalog 4 LAB.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `Gagal menyimpan workbook ke browser: ${err.message}`
          : 'Gagal menyimpan workbook template.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadLinkedXlsm = async (modId: string, adminDirectMode = false) => {
    const modEntry = moduleEntries.find((m) => m.id === modId);
    if (!modEntry) return;
    setErrorMsg('');
    setDownloadingId(adminDirectMode ? `${modId}__admin` : modId);
    try {
      const subs = getSubEntriesForModule(modEntry);
      await downloadCatalogSheetXlsm(
        modEntry,
        gasUrl,
        adminDirectMode ? { ...workbookMeta, adminDirectMode: true } : workbookMeta,
        subs
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? `Gagal membuat .xlsm: ${err.message}` : 'Gagal membuat file .xlsm.'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadStandaloneVbs = () => {
    if (!analysis) return;
    const vbs = buildCustomExcelAutoBuilderVbs(options, generatedVba, analysis.fileName);
    const blob = new Blob([vbs], { type: 'text/plain;charset=windows-1252' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const base = analysis.fileName.replace(/\.[^/.]+$/, '');
    a.download = `Buat_XLSM_${base}.vbs`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDeleteSaved = async (moduleId: string, moduleName?: string) => {
    await deleteCustomModuleWorkbook(moduleId);
    if (savedLinkedModuleId === moduleId) {
      setSavedLinkedModuleId(null);
      setGenerated(false);
    }
    setStatusMsg(
      `Template kustom${moduleName ? ` "${moduleName}"` : ''} telah dihapus. Modul otomatis kembali ke Excel default.`
    );
  };

  const toggleSelectSheet = (name: string) => {
    setSelectedSheets((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]
    );
  };

  const contentCandidateSheets = analysis
    ? analysis.sheetNames.filter((s) => !RESERVED_SHEETS.has(s.toLowerCase().trim()))
    : [];

  return (
    <div className="space-y-6">
      {/* LANGKAH 1: DOWNLOAD TEMPLATE DARI PENGATURAN MODUL */}
      <div className="rounded-xl border border-emerald-200/90 bg-white/95 p-5 backdrop-blur-md transition-colors duration-200 sm:p-6 dark:border-emerald-800/80 dark:bg-[#062117]/95">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-emerald-100 pb-4 dark:border-emerald-900/70">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <FileSpreadsheet className="h-4 w-4" />
              <span>Langkah 1 dari 3 · Template Otomatis dari Pengaturan Modul</span>
            </div>
            <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white sm:text-lg">
              Download Template Excel Modul Anda (Dashboard + Sheet Sub Modul)
            </h3>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Setiap modul induk yang Anda atur di{' '}
              <strong>Pengaturan → Modul &amp; Prefix</strong> otomatis tersedia di bawah ini. Contoh: jika pada modul induk <em>Fungsi Kuadrat</em> Anda menambahkan 2 sub modul, template <code>.xlsx</code>-nya langsung berisi sheet <strong>Dashboard</strong> + <strong>2 sheet sub modul</strong> tersebut siap Anda isi.
            </p>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-mono text-xs font-bold text-emerald-900 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-200">
            {moduleEntries.length} Modul Induk
          </div>
        </div>

        {/* Filter Lab & Pencarian */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-[#031A12]">
            <button
              type="button"
              onClick={() => setTplGroupId('all')}
              className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                tplGroupId === 'all'
                  ? 'bg-[#064E3B] text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/80 dark:hover:text-white'
              }`}
            >
              Semua LAB
            </button>
            {liveGroups.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setTplGroupId(g.id)}
                className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  tplGroupId === g.id
                    ? 'bg-[#064E3B] text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/80 dark:hover:text-white'
                }`}
              >
                {g.shortTitle}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={tplSearch}
              onChange={(e) => setTplSearch(e.target.value)}
              placeholder="Cari modul atau sub modul..."
              className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
            />
          </div>
        </div>

        {/* Grid Modul Induk untuk Download Template */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTemplateModules.length === 0 ? (
            <div className="col-span-full rounded-lg border border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-emerald-800 dark:text-emerald-200/70">
              Tidak ada modul induk yang cocok. Tambahkan modul di <strong>Pengaturan → Modul &amp; Prefix</strong>.
            </div>
          ) : (
            filteredTemplateModules.map((mod) => {
              const subs = getSubEntriesForModule(mod);
              const saved = savedMetaMap.get(mod.id);
              return (
                <div
                  key={mod.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                    saved
                      ? 'border-emerald-400 bg-emerald-50/50 dark:border-emerald-600 dark:bg-emerald-950/40'
                      : 'border-slate-200 bg-[#F2F7F4]/70 dark:border-emerald-800/70 dark:bg-[#031A12]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                      <span className="inline-flex items-center gap-1 truncate">
                        <FolderOpen className="h-3 w-3 shrink-0" />
                        <span className="truncate">
                          {mod.groupName} / {mod.categoryName}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-slate-500 dark:text-emerald-200/70">
                        {mod.moduleCode}
                      </span>
                    </div>
                    <h4 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                      {mod.moduleName}
                    </h4>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-emerald-200/75">
                      <Layers className="mr-1 inline h-3 w-3 text-emerald-700 dark:text-emerald-400" />
                      <strong>Dashboard + {subs.length > 0 ? `${subs.length} sheet sub modul` : '1 sheet utama'}</strong>
                    </p>
                    {subs.length > 0 && (
                      <ul className="mt-1.5 space-y-0.5 pl-4 text-[10px] text-slate-500 list-disc dark:text-emerald-200/65">
                        {subs.slice(0, 4).map((s) => (
                          <li key={s.id} className="truncate">
                            {s.subTopicLabel || s.excelTabName}
                          </li>
                        ))}
                        {subs.length > 4 && (
                          <li className="italic">+{subs.length - 4} sub modul lainnya</li>
                        )}
                      </ul>
                    )}
                    {saved && (
                      <p className="mt-2 inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900 dark:bg-emerald-900/70 dark:text-emerald-200">
                        <CheckCircle2 className="h-3 w-3" />
                        <span className="truncate">Terisi: {saved.fileName}</span>
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-3 dark:border-emerald-800/60">
                    <button
                      type="button"
                      disabled={!canDownloadSheets}
                      onClick={() => downloadModuleTemplateXlsx(mod, subs)}
                      className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#064E3B] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download Template (.xlsx)</span>
                    </button>
                    {saved && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteSaved(mod.id, mod.moduleName)}
                        title="Hapus hasil upload dan kembalikan modul ini ke Excel default"
                        className="inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300 whitespace-nowrap"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* LANGKAH 2: UPLOAD EXCEL YANG SUDAH DIISI */}
      <div className="rounded-xl border border-emerald-200/90 bg-white/95 p-5 backdrop-blur-md transition-colors duration-200 sm:p-6 dark:border-emerald-800/80 dark:bg-[#062117]/95">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-emerald-100 pb-4 dark:border-emerald-900/70">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <Sparkles className="h-4 w-4" />
              <span>Langkah 2 &amp; 3 · Upload Excel Anda &amp; Terapkan VBA ke Katalog 4 LAB</span>
            </div>
            <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white sm:text-lg">
              Upload Template yang Sudah Diisi &amp; Implementasikan VBA
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Unggah kembali template yang sudah Anda isi (atau file Excel interaktif milik Anda sendiri). Sistem akan mempertahankan seluruh rumus &amp; tabel Anda, lalu menyematkan <strong>Dashboard hijau emerald</strong>, <strong>Gerbang Akses</strong>, <strong>UserForm 2-tab</strong>, dan <strong>skrip VBA lengkap</strong> sehingga langsung dapat diunduh dari tab <strong>Katalog 4 LAB</strong>.
            </p>
          </div>
        </div>

        {/* Zona Upload Drag and Drop */}
        <div className="mt-5">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className="group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 p-6 text-center transition-colors hover:border-emerald-600 hover:bg-emerald-50/80 dark:border-emerald-700/80 dark:bg-emerald-950/30 dark:hover:border-emerald-500 dark:hover:bg-emerald-950/50 sm:p-8"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xlsm,.xls"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFileChange(f);
              }}
              className="hidden"
            />
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800 transition-transform group-hover:scale-105 dark:bg-emerald-900/60 dark:text-emerald-300">
              <FileUp className="h-7 w-7" />
            </div>
            <p className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
              {loading ? 'Menganalisis File Excel...' : 'Klik atau Tarik File Excel ke Sini'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Mendukung <span className="font-mono font-semibold">.xlsx</span>,{' '}
              <span className="font-mono font-semibold">.xlsm</span>, atau{' '}
              <span className="font-mono font-semibold">.xls</span>. Seluruh rumus, nilai, format &amp; tabel asli Anda tetap utuh.
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {statusMsg && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-100">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Bagian Analisis Sheet & Pemetaan Modul Katalog */}
        {analysis && (
          <div className="mt-6 space-y-5 rounded-xl border border-emerald-200/80 bg-[#F2F7F4] p-4 transition-colors sm:p-5 dark:border-emerald-800/80 dark:bg-[#031A12]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200/70 pb-3 dark:border-emerald-900/70">
              <div>
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  File Berhasil Terbaca ({formatBytes(analysis.fileSize)})
                </p>
                <h4 className="font-bold text-slate-900 dark:text-white">
                  {analysis.fileName} ({analysis.sheetNames.length} sheet terdeteksi)
                </h4>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAnalysis(null);
                  setGenerated(false);
                  setStatusMsg('');
                  setSavedLinkedModuleId(null);
                  setDetectedModuleId(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
                <span>Ganti File</span>
              </button>
            </div>

            {/* Pemetaan ke Modul Induk Katalog 4 LAB */}
            <div className="rounded-xl border border-emerald-200 bg-white p-4 dark:border-emerald-800 dark:bg-[#062117]">
              <label className="block text-xs font-bold text-slate-800 dark:text-white">
                Hubungkan ke Modul Induk di Katalog 4 LAB:
              </label>
              {detectedModuleId && (
                <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>
                    Terdeteksi otomatis dari sheet metadata template ({TEMPLATE_META_SHEET_NAME}).
                  </span>
                </p>
              )}
              <select
                value={targetModuleId}
                onChange={(e) => {
                  const id = e.target.value;
                  setTargetModuleId(id);
                  const found = moduleEntries.find((m) => m.id === id);
                  if (found) {
                    setLabTitle(found.moduleName);
                    setLabId(found.primaryLabId || found.moduleCode);
                  }
                }}
                className="mt-2 min-h-[42px] w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#031A12] dark:text-white"
              >
                <option value="">— Mode Mandiri (Tidak dihubungkan ke Katalog 4 LAB) —</option>
                {moduleEntries.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.groupName} / {m.categoryName} → {m.moduleName} ({m.moduleCode})
                  </option>
                ))}
              </select>
            </div>

            {/* Pengaturan Tambahan hanya untuk Mode Mandiri */}
            {!targetModuleEntry && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Judul Modul / Workbook di Dashboard:
                  </label>
                  <input
                    type="text"
                    value={labTitle}
                    onChange={(e) => setLabTitle(e.target.value)}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Kode Lab ID (Untuk Allowed_Labs):
                  </label>
                  <input
                    type="text"
                    value={labId}
                    onChange={(e) => setLabId(e.target.value.toUpperCase())}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-mono text-xs font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Nama Sheet Dashboard:
                  </label>
                  <input
                    type="text"
                    value={dashboardName}
                    onChange={(e) => setDashboardName(e.target.value)}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Nama Sheet Kontrol (VeryHidden):
                  </label>
                  <input
                    type="text"
                    value={controlName}
                    onChange={(e) => setControlName(e.target.value)}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
                  />
                </div>
              </div>
            )}

            {/* Pemilihan Sheet Isi yang Akan Dihubungkan */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Pilih Sheet Isi yang Dihubungkan ke Dashboard &amp; VBA ({selectedSheets.length} terpilih):
                </label>
                <div className="flex gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedSheets(
                        contentCandidateSheets.length > 0
                          ? contentCandidateSheets
                          : analysis.sheetNames
                      )
                    }
                    className="font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                  >
                    Pilih Semua Sheet Isi
                  </button>
                  <span className="text-slate-400">|</span>
                  <button
                    type="button"
                    onClick={() => setSelectedSheets([])}
                    className="font-semibold text-slate-600 hover:underline dark:text-slate-300"
                  >
                    Batal Semua
                  </button>
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {analysis.sheetNames.map((s) => {
                  const isReserved = RESERVED_SHEETS.has(s.toLowerCase().trim());
                  const isChecked = selectedSheets.includes(s);
                  const stats = inspectSheetStats(analysis.workbook.Sheets[s]);
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={isReserved && Boolean(targetModuleEntry)}
                      onClick={() => toggleSelectSheet(s)}
                      className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                        isChecked
                          ? 'border-emerald-700 bg-emerald-50 font-semibold text-emerald-950 dark:border-emerald-500 dark:bg-emerald-900/60 dark:text-emerald-100'
                          : 'border-emerald-200 bg-white text-slate-700 hover:bg-emerald-50/40 dark:border-emerald-800 dark:bg-[#062117] dark:text-slate-300'
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          isChecked
                            ? 'border-emerald-700 bg-[#064E3B] text-white'
                            : 'border-slate-400 bg-white dark:border-emerald-700 dark:bg-[#031A12]'
                        }`}
                      >
                        {isChecked && <Check className="h-3 w-3 stroke-[3]" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="block truncate">
                          {s}
                          {isReserved ? ' (sistem)' : ''}
                        </span>
                        {!isReserved && (
                          <span className="mt-0.5 block font-mono text-[10px] font-normal text-emerald-700 dark:text-emerald-300">
                            {stats.cells} sel{stats.formulas > 0 ? ` · ${stats.formulas} rumus` : ''}
                            {stats.sample ? ` (${stats.sample})` : ''}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] text-emerald-800 dark:text-emerald-300">
                Seluruh isi sel, rumus interaktif, warna, font, border, tabel, grafik, dan gambar pada sheet yang dipilih akan disimpan utuh tanpa tertutup banner VBA.
              </p>
            </div>

            {!targetModuleEntry && (
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="cb-back-buttons"
                  checked={includeBackButtons}
                  onChange={(e) => setIncludeBackButtons(e.target.checked)}
                  className="h-4 w-4 rounded border-emerald-300 text-emerald-800 focus:ring-emerald-600"
                />
                <label
                  htmlFor="cb-back-buttons"
                  className="text-xs text-slate-700 dark:text-slate-300"
                >
                  Sematkan tombol tautan <strong>&quot;⬅ Kembali ke Dashboard&quot;</strong> di sel atas setiap sheet pilihan.
                </label>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveAndApplyToCatalog()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#064E3B] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wand2 className="h-4 w-4" />
                )}
                <span>
                  {targetModuleEntry
                    ? `Simpan & Terapkan VBA ke "${targetModuleEntry.moduleName}"`
                    : 'Buat Skrip VBA Mandiri (.vbs)'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Hasil Terapan & Tombol Unduh */}
        {analysis && generated && (
          <div className="mt-6 rounded-2xl border border-emerald-300 bg-emerald-50/50 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
              <Check className="h-4 w-4 stroke-[3]" />
              <span>
                {savedLinkedModuleId
                  ? 'Template Terisi & VBA Siap Diunduh (Tersinkron ke Katalog 4 LAB)!'
                  : 'Skrip VBA Mandiri Siap Diunduh!'}
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Modul <strong>{options.labTitle}</strong> ({selectedSheets.length} sheet terhubung) sudah lengkap dengan Dashboard hijau emerald, Gerbang Akses, UserForm interaktif 2-tab, dan panduan buka blokir makro.
            </p>

            <div className="mt-4 flex flex-wrap gap-2.5">
              {savedLinkedModuleId ? (
                <>
                  <button
                    type="button"
                    disabled={!canDownloadSheets || downloadingId !== null}
                    onClick={() => void handleDownloadLinkedXlsm(savedLinkedModuleId, false)}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                  >
                    {downloadingId === savedLinkedModuleId ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    <span>Download Excel (.xlsm)</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canDownloadSheets || downloadingId !== null}
                    onClick={() => void handleDownloadLinkedXlsm(savedLinkedModuleId, true)}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50 whitespace-nowrap"
                  >
                    {downloadingId === `${savedLinkedModuleId}__admin` ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Shield className="h-4 w-4" />
                    )}
                    <span>Excel Mode Admin (.xlsm)</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canDownloadSheets}
                    onClick={() => {
                      const modEntry = moduleEntries.find((m) => m.id === savedLinkedModuleId);
                      if (modEntry) {
                        downloadCatalogSheetVbsBuilder(
                          modEntry,
                          gasUrl,
                          workbookMeta,
                          getSubEntriesForModule(modEntry),
                          selectedSheets
                        );
                      }
                    }}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-emerald-700 bg-white px-4 py-2 text-xs font-semibold text-emerald-950 hover:bg-emerald-50 dark:bg-[#062117] dark:text-emerald-200 whitespace-nowrap"
                  >
                    <Wand2 className="h-4 w-4 text-amber-600 dark:text-amber-300" />
                    <span>Generator Excel VBA</span>
                  </button>
                  {onJumpToCatalog && (
                    <button
                      type="button"
                      onClick={() =>
                        onJumpToCatalog(
                          moduleEntries.find((m) => m.id === savedLinkedModuleId)?.groupId
                        )
                      }
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-emerald-700 dark:bg-[#031A12] dark:text-emerald-100 whitespace-nowrap"
                    >
                      <span>Buka Katalog 4 LAB</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleDownloadStandaloneVbs}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#064E3B] px-5 py-2 text-xs font-semibold text-white hover:bg-[#065F46] whitespace-nowrap"
                >
                  <Wand2 className="h-4 w-4" />
                  <span>Generator Excel VBA</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* DAFTAR MODUL YANG SUDAH MEMILIKI TEMPLATE TERISI */}
      {savedMetas.length > 0 && (
        <div className="rounded-xl border border-emerald-200/90 bg-white/95 p-5 backdrop-blur-md sm:p-6 dark:border-emerald-800/80 dark:bg-[#062117]/95">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Modul dengan Isi Excel Kustom Aktif ({savedMetas.length})
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Saat Anda menekan Download Excel (<code>.xlsm</code>), Excel Mode Admin (<code>.xlsm</code>), atau Generator Excel VBA di tab <strong>Katalog 4 LAB</strong>, file di bawah ini otomatis digunakan beserta seluruh VBA &amp; UserForm 2-tab.
          </p>

          <div className="mt-3 divide-y divide-slate-200 dark:divide-emerald-800/70">
            {savedMetas.map((meta) => {
              const modEntry = moduleEntries.find((m) => m.id === meta.moduleId);
              return (
                <div
                  key={meta.moduleId}
                  className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {meta.moduleName}{' '}
                      <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        ({meta.moduleCode})
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-emerald-200/75">
                      File: <span className="font-mono">{meta.fileName}</span> ({formatBytes(meta.sizeBytes)}) ·{' '}
                      {meta.selectedSheets.length} sheet ({meta.selectedSheets.join(', ')})
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {modEntry && (
                      <button
                        type="button"
                        disabled={!canDownloadSheets || downloadingId !== null}
                        onClick={() => void handleDownloadLinkedXlsm(meta.moduleId, false)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-45 whitespace-nowrap"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download .xlsm</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDeleteSaved(meta.moduleId, meta.moduleName)}
                      title="Hapus file kustom dan otomatis kembalikan ke Excel default"
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300 whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus (Kembali Default)</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
