import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  FileUp,
  Sparkles,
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
import { DEFAULT_GAS_URL } from '../services/licenseApi';
import { useSiteConfig } from '../services/siteConfig';

interface CustomExcelLabUploaderProps {
  gasUrl: string;
}

export const CustomExcelLabUploader: React.FC<CustomExcelLabUploaderProps> = ({ gasUrl }) => {
  const siteConfig = useSiteConfig();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [analysis, setAnalysis] = useState<UserUploadedExcelAnalysis | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Form options
  const [labTitle, setLabTitle] = useState('');
  const [labId, setLabId] = useState('');
  const [dashboardName, setDashboardName] = useState('Dashboard');
  const [controlName, setControlName] = useState('AHA_MATH_LAB');
  const [selectedSheets, setSelectedSheets] = useState<string[]>([]);
  const [includeBackButtons, setIncludeBackButtons] = useState(true);

  // Output state
  const [generated, setGenerated] = useState(false);

  const effectiveGas = (gasUrl || DEFAULT_GAS_URL).trim();

  const handleFileChange = async (file: File) => {
    setErrorMsg('');
    setLoading(true);
    setGenerated(false);
    try {
      const buffer = await file.arrayBuffer();
      const res = analyzeUploadedExcel(file, buffer);
      if (!res.sheetNames || res.sheetNames.length === 0) {
        throw new Error('File Excel tidak memiliki lembar kerja (sheet) yang valid.');
      }
      setAnalysis(res);
      const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[_.-]+/g, ' ');
      setLabTitle(baseName || 'Modul Matematika Interaktif');
      setLabId(
        baseName
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '_')
          .slice(0, 16) || 'CUSTOM_LAB'
      );
      // Pilihlah semua sheet non-dashboard / non-control secara default
      const candidateSheets = res.sheetNames.filter(
        (s) =>
          s.toLowerCase() !== 'dashboard' &&
          s.toLowerCase() !== 'aha_math_lab' &&
          !s.toLowerCase().startsWith('aha_')
      );
      setSelectedSheets(candidateSheets.length > 0 ? candidateSheets : res.sheetNames);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membaca file Excel. Pastikan format .xlsx/.xlsm/.xls valid.'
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
      labTitle: labTitle.trim() || 'Modul Matematika Interaktif',
      labId: (labId.trim() || 'CUSTOM_LAB').toUpperCase().replace(/[^A-Z0-9_]/g, '_'),
      dashboardSheetName: dashboardName.trim() || 'Dashboard',
      controlSheetName: controlName.trim() || 'AHA_MATH_LAB',
      selectedSheets,
      gasWebAppUrl: effectiveGas,
      includeBackButtons,
      adminPassword: siteConfig.excelAdminPassword,
    }),
    [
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

  const handleProcessGeneration = () => {
    if (!analysis) return;
    if (selectedSheets.length === 0) {
      setErrorMsg('Pilih minimal 1 sheet yang ingin dihubungkan ke Dashboard.');
      return;
    }
    setErrorMsg('');
    setGenerated(true);
  };

  const handleDownloadVbsBuilder = () => {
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

  const toggleSelectSheet = (name: string) => {
    setSelectedSheets((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]
    );
  };

  const selectAllSheets = () => {
    if (!analysis) return;
    setSelectedSheets(analysis.sheetNames);
  };

  const clearSelectedSheets = () => {
    setSelectedSheets([]);
  };

  return (
    <div className="rounded-xl border border-emerald-200/90 bg-white/95 p-5 backdrop-blur-md transition-colors duration-200 sm:p-6 dark:border-emerald-800/80 dark:bg-[#062117]/95">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-emerald-100 pb-4 dark:border-emerald-900/70">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <Sparkles className="h-4 w-4" />
            <span>Fitur Otomatisasi Modul LAB Interaktif Pengguna</span>
          </div>
          <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white sm:text-lg">
            Upload File Excel Anda &amp; Terapkan Dashboard + Script VBA
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Punya file Excel matematika/perhitungan interaktif sendiri? Unggah di sini untuk otomatis menambahkan sheet{' '}
            <strong className="text-slate-700 dark:text-slate-200">Dashboard</strong> bergaya aplikasi modern, menyematkan sheet kontrol lisensi tersembunyi, dan menghasilkan skrip VBA yang sesuai persis dengan nama sheet Anda!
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
            Mendukung format <span className="font-mono font-semibold">.xlsx</span>,{' '}
            <span className="font-mono font-semibold">.xlsm</span>, atau{' '}
            <span className="font-mono font-semibold">.xls</span>. Rumus, tabel, dan data sel asli Anda tetap utuh.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Bagian Analisis Sheet & Kustomisasi */}
      {analysis && (
        <div className="mt-6 space-y-5 rounded-xl border border-emerald-200/80 bg-[#F2F7F4] p-4 transition-colors sm:p-5 dark:border-emerald-800/80 dark:bg-[#031A12]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200/70 pb-3 dark:border-emerald-900/70">
            <div>
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                File Berhasil Terbaca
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
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
              <span>Ganti File</span>
            </button>
          </div>

          {/* Form Pengaturan Kustom */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Judul Modul / Workbook di Dashboard:
              </label>
              <input
                type="text"
                value={labTitle}
                onChange={(e) => setLabTitle(e.target.value)}
                placeholder="Contoh: Media Belajar Aljabar & Fungsi"
                className="mt-1 min-h-[42px] w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Kode Lab ID (Untuk Kolom Allowed_Labs):
              </label>
              <input
                type="text"
                value={labId}
                onChange={(e) => setLabId(e.target.value.toUpperCase())}
                placeholder="Contoh: MY_MATH_LAB"
                className="mt-1 min-h-[42px] w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 font-mono text-xs font-semibold text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nama Sheet Dashboard Baru:
              </label>
              <input
                type="text"
                value={dashboardName}
                onChange={(e) => setDashboardName(e.target.value)}
                placeholder="Dashboard"
                className="mt-1 min-h-[40px] w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nama Sheet Kontrol Tersembunyi (VeryHidden):
              </label>
              <input
                type="text"
                value={controlName}
                onChange={(e) => setControlName(e.target.value)}
                placeholder="AHA_MATH_LAB"
                className="mt-1 min-h-[40px] w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
              />
            </div>
          </div>

          {/* Pemilihan Sheet yang Akan Dijadikan Modul di Dashboard */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Pilih Sheet yang Akan Menjadi Tombol Modul di Dashboard ({selectedSheets.length} terpilih):
              </label>
              <div className="flex gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={selectAllSheets}
                  className="font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                >
                  Pilih Semua
                </button>
                <span className="text-slate-400">|</span>
                <button
                  type="button"
                  onClick={clearSelectedSheets}
                  className="font-semibold text-slate-600 hover:underline dark:text-slate-300"
                >
                  Batal Semua
                </button>
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {analysis.sheetNames.map((s) => {
                const isChecked = selectedSheets.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleSelectSheet(s)}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      isChecked
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-950 font-semibold dark:border-emerald-500 dark:bg-emerald-900/60 dark:text-emerald-100'
                        : 'border-emerald-200 bg-white text-slate-700 hover:bg-emerald-50/40 dark:border-emerald-800 dark:bg-[#062117] dark:text-slate-300'
                    }`}
                  >
                    <div
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        isChecked
                          ? 'border-emerald-700 bg-[#064E3B] text-white'
                          : 'border-slate-400 bg-white dark:border-emerald-700 dark:bg-[#031A12]'
                      }`}
                    >
                      {isChecked && <Check className="h-3 w-3 stroke-[3]" />}
                    </div>
                    <span className="truncate">{s}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="cb-back-buttons"
              checked={includeBackButtons}
              onChange={(e) => setIncludeBackButtons(e.target.checked)}
              className="h-4 w-4 rounded border-emerald-300 text-emerald-800 focus:ring-emerald-600"
            />
            <label htmlFor="cb-back-buttons" className="text-xs text-slate-700 dark:text-slate-300">
              Sematkan tombol tautan <strong>&quot;⬅ Kembali ke Dashboard&quot;</strong> di sel atas setiap sheet pilihan.
            </label>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleProcessGeneration}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#064E3B] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#065F46] whitespace-nowrap"
            >
              <Wand2 className="h-4 w-4" />
              <span>Terapkan Dashboard &amp; Buat Skrip VBA Khusus</span>
            </button>
          </div>
        </div>
      )}

      {/* Hasil Modifikasi & Tombol Unduh */}
      {analysis && generated && (
        <div className="mt-6 rounded-2xl border border-emerald-300 bg-emerald-50/50 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200 pb-3 dark:border-emerald-900/60">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <Check className="h-4 w-4 stroke-[3]" />
                <span>Dashboard &amp; Skrip VBA Khusus Siap Diterapkan!</span>
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                Modul <strong>{options.labTitle}</strong> ({selectedSheets.length} sheet terhubung) telah dikonfigurasi lengkap dengan tombol navigasi, kontrol Admin, dan proteksi lisensi.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleDownloadVbsBuilder}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#064E3B] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#065F46] whitespace-nowrap"
            >
              <Wand2 className="h-4 w-4" />
              <span>Generator Excel VBA</span>
            </button>
          </div>

          {/* Panduan Pemakaian */}
          <div className="mt-4 rounded-xl border border-emerald-200 bg-white/90 p-4 text-xs leading-relaxed text-slate-700 dark:border-emerald-900/60 dark:bg-slate-900/80 dark:text-slate-300">
            <p className="font-bold text-slate-900 dark:text-white">
              Cara Menerapkan Generator Excel VBA:
            </p>
            <ol className="mt-2 space-y-1.5 list-decimal pl-5">
              <li>
                Unduh file{' '}
                <span className="font-mono font-semibold">Buat_XLSM_{analysis.fileName.replace(/\.[^/.]+$/, '')}.vbs</span>{' '}
                dan letakkan di folder yang sama dengan file Excel asli Anda.
              </li>
              <li>
                Klik ganda file <span className="font-mono font-semibold">.vbs</span> di Windows — Excel akan otomatis membuat Dashboard interaktif, menyematkan skrip VBA, tombol Shape, dan proteksi gerbang lisensi menjadi file <span className="font-mono font-semibold">.xlsm</span>.
              </li>
              <li>
                <strong>Mode Edit Admin:</strong> Jalankan macro <strong>ModeEditAdmin</strong> (Alt + F8) atau tombol Admin di Dashboard dengan password Admin untuk mengedit seluruh sheet dan sel.
              </li>
            </ol>
          </div>
        </div>
      )}
    </div>
  );
};
