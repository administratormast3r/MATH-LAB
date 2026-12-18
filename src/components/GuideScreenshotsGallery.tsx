import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Database,
  DownloadCloud,
  FileCode2,
  FileSpreadsheet,
  KeyRound,
  Layers,
  Lock,
  Maximize2,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react';
import { APP_VERSION } from '../data/versionHistory';

interface ScreenshotItem {
  id: string;
  number: string;
  title: string;
  caption: string;
  renderPreview: (large?: boolean) => React.ReactNode;
}

const SCREENSHOTS: ScreenshotItem[] = [
  {
    id: 'login',
    number: 'Gambar 1',
    title: 'Halaman Login, Status Database & Masuk Lokal',
    caption:
      'Menampilkan status koneksi Google Sheets secara langsung, ikon Kirim/Tarik Data cepat, tombol Pengaturan DB/GS tersembunyi, serta tombol Masuk Lokal.',
    renderPreview: (large) => (
      <div
        className={`overflow-hidden rounded-lg border border-slate-700 bg-slate-900 text-white ${
          large ? 'text-xs' : 'text-[10px]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-3 py-2">
          <div className="flex items-center gap-1.5 font-bold">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>AHA MATH LAB</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded bg-emerald-950/90 px-2 py-0.5 font-semibold text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              Terhubung · Sheets
            </span>
            <span className="rounded border border-slate-700 px-1.5 py-0.5 text-slate-300">
              <UploadCloud className="inline h-3 w-3" />
            </span>
            <span className="rounded border border-slate-700 px-1.5 py-0.5 text-slate-300">
              <DownloadCloud className="inline h-3 w-3" />
            </span>
          </div>
        </div>
        <div className="grid grid-cols-12 gap-2.5 p-3">
          <div className="col-span-5 rounded-md border border-emerald-800 bg-[#062117] p-2.5">
            <div className="h-10 rounded bg-gradient-to-br from-[#064E3B] via-[#065F46] to-teal-700" />
            <p className="mt-2 font-bold text-white">AHA MATH LAB License Control</p>
            <p className="mt-1 text-[9px] text-emerald-100/80">
              2 Slot / Lisensi · Role Super Admin &amp; Admin · Sync 1 Menit
            </p>
          </div>
          <div className="col-span-7 rounded-md bg-white p-2.5 text-slate-900">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">Masuk Dashboard AHA MATH LAB</span>
              <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] text-emerald-800">
                DB / GS
              </span>
            </div>
            <div className="mt-2 space-y-1.5">
              <div className="rounded border border-slate-300 bg-slate-50 px-2 py-1 text-[9px] text-slate-500">
                Username: superadmin
              </div>
              <div className="rounded border border-slate-300 bg-slate-50 px-2 py-1 text-[9px] text-slate-500">
                Password: ••••••••
              </div>
              <div className="flex gap-1.5 pt-1">
                <span className="flex-1 rounded bg-[#064E3B] py-1 text-center font-semibold text-white">
                  Masuk Dashboard
                </span>
                <span className="rounded border border-slate-300 px-2 py-1 font-semibold text-slate-700">
                  Masuk Lokal
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'dashboard',
    number: 'Gambar 2',
    title: 'Dashboard Utama, Menu Informasi Pengguna & Lisensi Per-Lab',
    caption:
      'Menampilkan urutan navigasi (Lisensi, Pengguna, LAB, Log, Database, Panduan), menu Informasi Pengguna di pojok kanan atas (Profil, Reset Password, Keluar), tombol Bulk / Import & + Tambah Lisensi di halaman Lisensi, serta kontrol aktif/nonaktif 9 modul LAB.',
    renderPreview: (large) => (
      <div
        className={`overflow-hidden rounded-lg border border-slate-200 bg-slate-100 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 ${
          large ? 'text-xs' : 'text-[10px]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-emerald-200 bg-white px-3 py-2 dark:border-emerald-800 dark:bg-[#062117]">
          <div className="flex items-center gap-1.5 font-bold">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-800 dark:text-emerald-400" />
            <span>AHA MATH LAB</span>
          </div>
          <div className="hidden items-center gap-2 text-[9px] font-semibold text-slate-600 sm:flex dark:text-slate-300">
            <span className="text-emerald-800 underline dark:text-emerald-300">Lisensi</span>
            <span>Pengguna</span>
            <span>LAB</span>
            <span>Log</span>
            <span>Database</span>
            <span>Panduan</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="rounded border border-emerald-200 bg-white px-2 py-0.5 text-[9px] font-semibold text-slate-800 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-slate-100">
              Informasi Pengguna ▾
            </span>
          </div>
        </div>
        <div className="space-y-2 p-2.5">
          <div className="grid grid-cols-4 gap-1.5">
            {[
              ['Total Lisensi', '48'],
              ['Aktif', '42'],
              ['Slot 2/2', '19'],
              ['Auto-Sync', '60 dtk'],
            ].map(([lbl, val]) => (
              <div
                key={lbl}
                className="rounded border border-emerald-200 bg-white px-2 py-1.5 dark:border-emerald-800 dark:bg-[#062117]"
              >
                <p className="text-[8.5px] text-slate-500">{lbl}</p>
                <p className="font-mono font-bold text-slate-900 dark:text-white">{val}</p>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between rounded border border-emerald-200 bg-white px-2 py-1 text-[8.5px] dark:border-emerald-800 dark:bg-[#062117]">
            <span className="text-slate-500">Filter Status &amp; Modul LAB</span>
            <div className="flex gap-1">
              <span className="rounded border border-emerald-300 bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-900">
                Bulk / Import
              </span>
              <span className="rounded bg-[#064E3B] px-1.5 py-0.5 font-semibold text-white">
                + Tambah Lisensi
              </span>
            </div>
          </div>
          <div className="grid grid-cols-12 gap-2">
            <div className="col-span-5 rounded border border-emerald-200 bg-white p-2 dark:border-emerald-800 dark:bg-[#062117]">
              <p className="text-[8.5px] font-bold">Tren Aktivasi Bulanan</p>
              <div className="mt-2 flex h-10 items-end gap-1">
                {[35, 55, 45, 75, 65, 95].map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t bg-emerald-700/85"
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>
            <div className="col-span-7 overflow-hidden rounded border border-emerald-200 bg-white p-2 dark:border-emerald-800 dark:bg-[#062117]">
              <p className="text-[8.5px] font-bold">Daftar Lisensi &amp; Akses 9 LAB</p>
              <div className="mt-1.5 space-y-1 font-mono text-[8px]">
                <div className="flex items-center justify-between rounded bg-[#F2F7F4] px-1.5 py-1 dark:bg-[#031A12]">
                  <span className="font-bold">AHA-9F2K-88Q1</span>
                  <span className="text-emerald-700 dark:text-emerald-400">GEO MTX CLC · 2/2</span>
                </div>
                <div className="flex items-center justify-between rounded bg-[#F2F7F4] px-1.5 py-1 dark:bg-[#031A12]">
                  <span className="font-bold">AHA-4M7P-21X9</span>
                  <span className="text-emerald-800 dark:text-emerald-300">Semua 9 LAB · 1/2</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'bulk',
    number: 'Gambar 3',
    title: 'Wizard Bulk Generator & Import CSV/Excel (Maks. 50)',
    caption:
      'Membuat hingga 50 kode lisensi otomatis atau mengunggah file .csv / .xlsx / .xls lengkap dengan pemetaan kolom, pemilihan modul LAB aktif per baris, pratinjau edit inline, dan cek duplikat.',
    renderPreview: (large) => (
      <div
        className={`overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 ${
          large ? 'text-xs' : 'text-[10px]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
          <span className="flex items-center gap-1.5 font-bold">
            <Layers className="h-3.5 w-3.5 text-emerald-800 dark:text-emerald-400" />
            Bulk Generator &amp; Import CSV/Excel (Maks. 50)
          </span>
          <span className="font-mono text-[9px] text-slate-500">Langkah 2/3 · Pratinjau</span>
        </div>
        <div className="space-y-2 p-2.5">
          <div className="grid grid-cols-2 gap-1.5 rounded bg-emerald-50 p-1 text-[9px] font-semibold dark:bg-[#031A12]">
            <span className="rounded bg-white py-1 text-center text-emerald-950 shadow-xs dark:bg-[#0B3526] dark:text-emerald-100">
              Bulk Generator (1–50 Kode)
            </span>
            <span className="py-1 text-center text-slate-500">
              Import CSV / Excel (.xlsx/.csv)
            </span>
          </div>
          <div className="overflow-hidden rounded border border-emerald-200 dark:border-emerald-800">
            <div className="grid grid-cols-4 bg-emerald-50 px-2 py-1 text-[8.5px] font-bold dark:bg-[#092C1F]">
              <span>Kode Lisensi</span>
              <span>Nama Klien</span>
              <span>Modul LAB</span>
              <span>Validasi</span>
            </div>
            {[
              ['AHA-7K2M-90P1', 'SMA Negeri 1', '9/9 LAB', 'Siap Simpan'],
              ['AHA-8B4Q-12Z7', 'SMK Bina Math', 'GEO, MTX', 'Siap Simpan'],
              ['AHA-3N9W-55T2', 'Bimbel Cerdas', 'CLC, TRG', 'Siap Simpan'],
            ].map(([k, n, labs, ok]) => (
              <div
                key={k}
                className="grid grid-cols-4 border-t border-emerald-100 px-2 py-1 text-[8.5px] dark:border-emerald-900/70"
              >
                <span className="font-mono font-semibold">{k}</span>
                <span className="truncate">{n}</span>
                <span className="font-mono text-emerald-800 dark:text-emerald-300">{labs}</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">{ok}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <span className="rounded bg-[#064E3B] px-2.5 py-1 text-[9px] font-semibold text-white">
              Simpan 50 Lisensi ke Database
            </span>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'users',
    number: 'Gambar 4',
    title: 'Menu Pengguna, Reset Password & Matriks Hak Akses Role',
    caption:
      'Kelola akun Super Admin & Admin (CRUD), login instan sebagai akun tertentu, reset password acak, serta atur izin centang menu dan aksi per role.',
    renderPreview: (large) => (
      <div
        className={`overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 ${
          large ? 'text-xs' : 'text-[10px]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
          <span className="flex items-center gap-1.5 font-bold">
            <KeyRound className="h-3.5 w-3.5 text-emerald-800 dark:text-emerald-400" />
            Manajemen Pengguna &amp; Pengaturan Hak Akses Role
          </span>
        </div>
        <div className="grid grid-cols-12 gap-2 p-2.5">
          <div className="col-span-6 space-y-1.5">
            <p className="text-[9px] font-bold">Daftar Akun Pengguna</p>
            {[
              ['superadmin', 'Super Admin'],
              ['admin', 'Admin'],
            ].map(([u, r]) => (
              <div
                key={u}
                className="flex items-center justify-between rounded border border-emerald-200 px-2 py-1 text-[8.5px] dark:border-emerald-800"
              >
                <div>
                  <span className="font-mono font-bold">{u}</span>
                  <span className="ml-1.5 text-slate-500">· {r}</span>
                </div>
                <div className="flex gap-1">
                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-800">
                    Login
                  </span>
                  <span className="rounded bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-800">
                    Reset PW
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className="col-span-6 space-y-1 rounded border border-slate-200 bg-slate-50 p-2 text-[8.5px] dark:border-slate-800 dark:bg-slate-950">
            <p className="font-bold">Matriks Akses (Super Admin | Admin)</p>
            {[
              ['Menu LAB (9 Suite VBA)', true, true],
              ['Menu Database & Code.gs', true, false],
              ['Bulk Generator & Import', true, true],
            ].map(([label, sa, ad]) => (
              <div key={String(label)} className="flex items-center justify-between">
                <span className="truncate">{label}</span>
                <span className="font-mono">
                  {sa ? '[✓]' : '[ ]'} | {ad ? '[✓]' : '[ ]'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'database',
    number: 'Gambar 5',
    title: 'Menu Database & Panel Google Apps Script (Code.gs)',
    caption:
      'Menggabungkan konfigurasi URL Spreadsheet, URL Web App (/exec), status terhubung otomatis, serta panel salin/unduh skrip backend Code.gs.',
    renderPreview: (large) => (
      <div
        className={`overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 ${
          large ? 'text-xs' : 'text-[10px]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
          <span className="flex items-center gap-1.5 font-bold">
            <Database className="h-3.5 w-3.5 text-emerald-800 dark:text-emerald-400" />
            Database Google Sheets &amp; Script Code.gs ({APP_VERSION})
          </span>
        </div>
        <div className="space-y-2 p-2.5">
          <div className="rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[8.5px] font-semibold text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-200">
            Database Server Terkoneksi Otomatis · Auto-Sync Setiap 1 Menit
          </div>
          <div className="rounded border border-emerald-200 p-2 dark:border-emerald-800">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 text-[9px] font-bold">
                <FileCode2 className="h-3.5 w-3.5 text-emerald-800 dark:text-emerald-400" />
                Code.gs ({APP_VERSION}) · AHA MATH LAB Backend
              </span>
              <div className="flex gap-1 text-[8.5px]">
                <span className="rounded border border-emerald-200 px-1.5 py-0.5">Unduh Code.gs</span>
                <span className="rounded bg-[#064E3B] px-1.5 py-0.5 font-semibold text-white">
                  Salin Code.gs
                </span>
              </div>
            </div>
            <div className="mt-1.5 rounded bg-[#031A12] p-2 font-mono text-[8px] text-emerald-300">
              function doGet(e) &#123; ... bulk_add_licenses / sync_push / verify ... &#125;
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'lab',
    number: 'Gambar 6',
    title: 'Menu LAB (9 Modul VBA) & Workbook Excel .xlsm',
    caption:
      'Menyediakan 9 suite Excel VBA (GEO, MATRIX, FUNCTION, ALGEBRA, POLYNOM, CALCULUS, TRIGONO, VECTOR, STATPROB LAB) dengan sheet kontrol tersembunyi & Mode Edit Admin.',
    renderPreview: (large) => (
      <div
        className={`overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 ${
          large ? 'text-xs' : 'text-[10px]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-3 py-2 text-white">
          <span className="font-bold">AHA MATH LAB · Menu LAB (9 Suite Excel &amp; VBA)</span>
          <span className="inline-flex items-center gap-1 font-mono text-[8.5px] text-amber-300">
            <Lock className="h-3 w-3" />
            Sheet Kontrol VeryHidden
          </span>
        </div>
        <div className="space-y-2 p-2.5">
          <div className="grid grid-cols-3 gap-1 font-mono text-[8px] font-bold">
            {[
              'GEO_LAB',
              'MATRIX_LAB',
              'FUNCTION_LAB',
              'ALGEBRA_LAB',
              'POLYNOM_LAB',
              'CALCULUS_LAB',
              'TRIGONO_LAB',
              'VECTOR_LAB',
              'STATPROB_LAB',
            ].map((name, i) => (
              <span
                key={name}
                className={`rounded border px-1.5 py-1 text-center ${
                  i === 0
                    ? 'border-emerald-700 bg-emerald-50 text-emerald-950 dark:bg-emerald-900/60 dark:text-emerald-100'
                    : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-slate-200'
                }`}
              >
                {name}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1 rounded border border-emerald-200 bg-[#F2F7F4] px-2 py-1.5 text-[8.5px] dark:border-emerald-800 dark:bg-[#031A12]">
            <span className="font-semibold">Unduh Workbook &amp; Macro:</span>
            <div className="flex gap-1">
              <span className="rounded bg-emerald-700 px-1.5 py-0.5 font-semibold text-white">
                Excel (.xls)
              </span>
              <span className="rounded bg-[#064E3B] px-1.5 py-0.5 font-semibold text-white">
                .XLSM (.vbs)
              </span>
              <span className="rounded bg-teal-700 px-1.5 py-0.5 font-semibold text-white">
                Mode Edit Admin
              </span>
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'custom-excel',
    number: 'Gambar 7',
    title: 'Upload Excel Interaktif & Terapkan VBA (Menu LAB)',
    caption:
      'Menganalisis lembar kerja file Excel (.xlsx/.xlsm) Anda, menyuntikkan Dashboard interaktif ber-hyperlink & tombol kembali, menyematkan sheet lisensi VeryHidden, serta membuat file .xlsm dan script VBA secara otomatis.',
    renderPreview: (large) => (
      <div
        className={`overflow-hidden rounded-lg border border-emerald-800 bg-[#062117] text-white ${
          large ? 'text-xs' : 'text-[10px]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-emerald-900 bg-[#031A12] px-3 py-2">
          <div className="flex items-center gap-1.5 font-bold">
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
            <span>Upload Excel Anda &amp; Terapkan Script VBA</span>
          </div>
          <span className="rounded bg-emerald-900/90 px-2 py-0.5 text-[9px] font-semibold text-emerald-200">
            BARU
          </span>
        </div>
        <div className="space-y-2 p-3 text-slate-900">
          <div className="rounded-md border-2 border-dashed border-emerald-300 bg-emerald-50/70 p-3 text-center dark:border-emerald-800 dark:bg-emerald-950/40">
            <UploadCloud className="mx-auto h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <p className="mt-1 font-bold text-emerald-900 dark:text-emerald-200">
              Drag &amp; drop atau pilih file Excel interaktif Anda (.xlsx, .xlsm, .xls)
            </p>
            <p className="text-[9px] text-slate-500 dark:text-slate-400">
              Sistem otomatis mendeteksi sheet dan membuatkan Dashboard navigasi
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[9px]">
            <div className="rounded border border-emerald-200 bg-white p-2 dark:border-emerald-800 dark:bg-[#062117]">
              <span className="font-bold text-slate-900 dark:text-white">Lembar Kerja Terdeteksi:</span>
              <div className="mt-1 space-y-0.5 text-slate-600 dark:text-slate-300">
                <div>&bull; Sheet1: Bank Soal Interaktif</div>
                <div>&bull; Sheet2: Simulasi Grafik</div>
                <div>&bull; Sheet3: Kalkulator Rumus</div>
              </div>
            </div>
            <div className="rounded border border-emerald-200 bg-white p-2 dark:border-emerald-800 dark:bg-[#062117]">
              <span className="font-bold text-slate-900 dark:text-white">Otomatis Diinjeksikan:</span>
              <div className="mt-1 space-y-0.5 text-emerald-700 dark:text-emerald-400">
                <div>&check; Sheet Dashboard modern</div>
                <div>&check; Tombol Kembali ke Dashboard</div>
                <div>&check; Sheet lisensi xlSheetVeryHidden</div>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1 rounded border border-emerald-200 bg-[#F2F7F4] px-2 py-1.5 text-[8.5px] dark:border-emerald-800 dark:bg-[#031A12]">
            <span className="font-semibold text-slate-700 dark:text-slate-200">Unduh Hasil:</span>
            <div className="flex gap-1">
              <span className="rounded bg-emerald-700 px-1.5 py-0.5 font-semibold text-white">
                Excel Starter (.xlsx)
              </span>
              <span className="rounded bg-[#064E3B] px-1.5 py-0.5 font-semibold text-white">
                Generator .XLSM (.vbs)
              </span>
              <span className="rounded bg-teal-700 px-1.5 py-0.5 font-semibold text-white">
                Script VBA (.bas)
              </span>
            </div>
          </div>
        </div>
      </div>
    ),
  },
];

export const GuideScreenshotsGallery: React.FC = () => {
  const [zoomed, setZoomed] = useState<ScreenshotItem | null>(null);

  return (
    <section className="rounded-xl border border-emerald-200/90 bg-white/95 p-6 backdrop-blur-md transition-colors duration-200 dark:border-emerald-800/80 dark:bg-[#062117]/95">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 pb-4 dark:border-emerald-900/70">
        <div className="flex items-center gap-2.5">
          <Camera className="h-5 w-5 text-emerald-800 dark:text-emerald-400" />
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Tangkapan Layar Antarmuka Aplikasi (AHA MATH LAB {APP_VERSION})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Panduan visual langkah demi langkah dari halaman Login, Dashboard, Bulk Import, Manajemen Pengguna, Database/Code.gs, hingga 9 Suite LAB Excel VBA. Klik gambar untuk memperbesar.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {SCREENSHOTS.map((shot) => (
          <article
            key={shot.id}
            className="flex flex-col justify-between overflow-hidden rounded-xl border border-emerald-200/80 bg-[#F2F7F4] transition-colors hover:border-emerald-400 dark:border-emerald-800/70 dark:bg-[#031A12] dark:hover:border-emerald-600"
          >
            <div className="p-3">
              <div className="flex items-center justify-between gap-2 pb-2">
                <span className="font-mono text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                  {shot.number}
                </span>
                <button
                  type="button"
                  onClick={() => setZoomed(shot)}
                  className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-100"
                >
                  <Maximize2 className="h-3 w-3" />
                  <span>Perbesar</span>
                </button>
              </div>
              <div
                onClick={() => setZoomed(shot)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setZoomed(shot);
                  }
                }}
                aria-label={`Perbesar ${shot.title}`}
                className="cursor-pointer transition-transform duration-150 hover:scale-[1.01]"
              >
                {shot.renderPreview(false)}
              </div>
            </div>

            <div className="border-t border-emerald-100 bg-white px-4 py-3 dark:border-emerald-900/70 dark:bg-[#062117]">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">{shot.title}</h4>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                {shot.caption}
              </p>
            </div>
          </article>
        ))}
      </div>

      {zoomed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#031A12]/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-2xl dark:border-emerald-800 dark:bg-[#062117]">
            <div className="flex items-center justify-between gap-4 border-b border-emerald-100 px-5 py-3.5 dark:border-emerald-900/70">
              <div>
                <span className="font-mono text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  {zoomed.number}
                </span>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {zoomed.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setZoomed(null)}
                aria-label="Tutup pratinjau tangkapan layar"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="bg-[#F2F7F4] p-5 dark:bg-[#031A12]">{zoomed.renderPreview(true)}</div>
            <div className="border-t border-emerald-100 px-5 py-3 text-xs text-slate-600 dark:border-emerald-900/70 dark:text-slate-300">
              {zoomed.caption}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
