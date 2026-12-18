import React from 'react';
import { BookOpen, FileDown, History, Info, Shield, UserCheck } from 'lucide-react';
import showcaseImg from '../assets/images/aha_math_showcase_1797102625590.jpg';
import { APP_VERSION, VERSION_HISTORY } from '../data/versionHistory';
import {
  DEFAULT_GAS_URL,
  DEFAULT_ROLE_PERMISSIONS,
  DEFAULT_SPREADSHEET_URL,
} from '../services/licenseApi';
import { exportRoleGuideAndDocsPdf } from '../services/pdfExport';
import type { RolePermissionsMap } from '../types/license';
import { GuideScreenshotsGallery } from './GuideScreenshotsGallery';

interface RoleGuideAndAboutViewProps {
  rolePermissions?: RolePermissionsMap;
  spreadsheetUrl?: string;
  gasUrl?: string;
}

export const RoleGuideAndAboutView: React.FC<RoleGuideAndAboutViewProps> = ({
  rolePermissions = DEFAULT_ROLE_PERMISSIONS,
  spreadsheetUrl = DEFAULT_SPREADSHEET_URL,
  gasUrl = DEFAULT_GAS_URL,
}) => {
  const superPerms = rolePermissions['Super Admin'];
  const adminPerms = rolePermissions.Admin;

  const formatAllowedTabs = (perms: RolePermissionsMap['Admin']) => {
    const labels: { key: keyof RolePermissionsMap['Admin']['tabs']; label: string }[] = [
      { key: 'licenses', label: 'Lisensi' },
      { key: 'orders', label: 'Pembelian' },
      { key: 'users', label: 'Pengguna' },
      { key: 'scripts', label: 'LAB' },
      { key: 'logs', label: 'Log' },
      { key: 'database', label: 'Database' },
      { key: 'guide', label: 'Panduan' },
    ];
    return (
      labels
        .filter((item) => perms.tabs[item.key])
        .map((item) => item.label)
        .join(', ') || 'Tidak ada menu'
    );
  };

  return (
    <div className="space-y-6">
      {/* Tentang Aplikasi AHA MATH LAB */}
      <section className="overflow-hidden rounded-2xl border border-emerald-200/90 bg-white/95 backdrop-blur-md transition-colors duration-200 dark:border-emerald-800/80 dark:bg-[#062117]/95">
        <div className="grid items-stretch lg:grid-cols-12">
          <div className="relative min-h-[240px] bg-[#031A12] lg:col-span-5">
            <img
              src={showcaseImg}
              alt="Ilustrasi geometris AHA MATH LAB"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#031A12]/95 via-[#031A12]/40 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 text-white">
              <p className="text-xs font-semibold text-emerald-300">
                Sistem Manajemen &amp; Proteksi Lisensi · {APP_VERSION}
              </p>
              <h2 className="mt-0.5 text-xl font-bold tracking-tight">AHA MATH LAB</h2>
              <p className="mt-1.5 text-[11px] leading-snug text-slate-200">
                Pembuat &amp; Pengembang: <strong>Dominicus Ponco Wibowo, S.Pd</strong> &amp;{' '}
                <strong>Antonius Seno Pratomo, S.Kom</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <Info className="h-4 w-4" />
                <span>Tentang Aplikasi AHA MATH LAB</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-600 dark:text-slate-300">{APP_VERSION}</span>
              </div>

              <button
                type="button"
                onClick={() =>
                  exportRoleGuideAndDocsPdf(rolePermissions, spreadsheetUrl, gasUrl)
                }
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#064E3B] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] whitespace-nowrap"
              >
                <FileDown className="h-4 w-4" />
                <span>Download Panduan &amp; Tangkapan Layar (PDF)</span>
              </button>
            </div>

            <h3 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">
              Platform Pembelajaran Matematika Berbasis Excel VBA &amp; Kontrol Lisensi Per-Lab Terpusat
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              <strong>AHA MATH LAB</strong> adalah aplikasi manajemen lisensi berbasis PWA dan Google Sheets yang melindungi serta mengatur aktivasi 9 suite media ajar &amp; praktikum matematika berbasis Excel VBA (<strong>GEO_LAB</strong>, <strong>MATRIX_LAB</strong>, <strong>FUNCTION_LAB</strong>, <strong>ALGEBRA_LAB</strong>, <strong>POLYNOM_LAB</strong>, <strong>CALCULUS_LAB</strong>, <strong>TRIGONO_LAB</strong>, <strong>VECTOR_LAB</strong>, dan <strong>STATPROB_LAB</strong>). Setiap kode lisensi mendukung hingga <strong>2 perangkat aktif</strong> (Slot 1 &amp; Slot 2), pengaturan akses <strong>aktif/nonaktif per modul LAB</strong>, <strong>Bulk Generator &amp; Import CSV/Excel hingga 50 lisensi</strong>, serta sinkronisasi otomatis setiap <strong>1 menit</strong>.
            </p>

            {/* Kartu Pembuat & Pengembang */}
            <div className="mt-4 rounded-xl border border-emerald-200/80 bg-[#F2F7F4] p-4 dark:border-emerald-800/70 dark:bg-[#031A12]">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">
                Pembuat &amp; Pengembang Aplikasi
              </p>
              <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-emerald-200/80 bg-white px-3.5 py-2.5 dark:border-emerald-800/70 dark:bg-[#062117]">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Dominicus Ponco Wibowo, S.Pd
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                    Pembuat Konsep, Kurikulum &amp; Modul Matematika AHA MATH LAB
                  </p>
                </div>
                <div className="rounded-lg border border-emerald-200/80 bg-white px-3.5 py-2.5 dark:border-emerald-800/70 dark:bg-[#062117]">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Antonius Seno Pratomo, S.Kom
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                    Pengembang Aplikasi Web PWA, Backend &amp; Sistem Proteksi Excel VBA
                  </p>
                </div>
              </div>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-emerald-100 pt-4 text-xs sm:grid-cols-4 dark:border-emerald-900/70">
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Versi Rilis</dt>
                <dd className="mt-0.5 font-mono font-bold text-emerald-800 dark:text-emerald-300">
                  {APP_VERSION}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Suite LAB VBA</dt>
                <dd className="mt-0.5 font-mono font-bold text-slate-900 dark:text-white">
                  9 Modul · 45 Sheet
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Kontrol Akses</dt>
                <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                  Per-Lab &amp; 2 Slot PC
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Server Lokal</dt>
                <dd className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white">
                  Port 9510
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Tangkapan Layar Antarmuka Aplikasi */}
      <GuideScreenshotsGallery />

      {/* Buku Panduan Setiap Role */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Panduan Role Super Admin */}
        <article className="rounded-xl border border-emerald-200/90 bg-white/95 p-6 backdrop-blur-md transition-colors duration-200 dark:border-emerald-800/80 dark:bg-[#062117]/95">
          <div className="flex items-center gap-2.5 border-b border-emerald-100 pb-4 dark:border-emerald-900/70">
            <Shield className="h-5 w-5 text-emerald-800 dark:text-emerald-400" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Buku Panduan Role: Super Admin
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Menu aktif saat ini: <span className="font-semibold">{formatAllowedTabs(superPerms)}</span>
              </p>
            </div>
          </div>

          <ol className="mt-4 space-y-3 text-sm text-slate-700 dark:text-slate-300">
            <li>
              <strong>1. Lisensi Per-Lab, Bulk Generator &amp; Import CSV (Halaman Lisensi):</strong> Gunakan tombol <span className="font-semibold">Bulk / Import</span> (maks. 50 lisensi) dan <span className="font-semibold">+ Tambah Lisensi</span> langsung di halaman <span className="font-semibold">Lisensi</span>. Centang atau matikan akses masing-masing dari <strong>9 modul LAB</strong> pada kartu, tabel, modal tambah/edit, maupun pratinjau bulk import.
            </li>
            <li>
              <strong>2. Manajemen Pengguna, Hak Akses &amp; Profil Pojok Kanan Atas:</strong> Di menu <span className="font-semibold">Pengguna</span>, kelola akun serta centang matriks izin untuk <span className="font-semibold">Super Admin</span> &amp; <span className="font-semibold">Admin</span>. Klik tombol <span className="font-semibold">Informasi Pengguna</span> di pojok kanan atas untuk melihat profil akun, menjalankan <span className="font-semibold">Reset Password</span> mandiri, mengganti tema, atau keluar.
            </li>
            <li>
              <strong>3. Menu LAB (9 Suite + Upload Excel Kustom):</strong> Di menu <span className="font-semibold">LAB</span>, Anda dapat mengunduh 9 suite matematika siap pakai maupun menggunakan tab <strong>Upload Excel Anda &amp; Terapkan VBA</strong> untuk mengunggah file Excel interaktif Anda sendiri. Sistem otomatis menambahkan sheet <span className="font-mono">Dashboard</span>, tombol kembali, sheet lisensi tersembunyi, serta generator <span className="font-mono">.xlsm</span> dan script <span className="font-mono">.bas</span> yang disesuaikan dengan sheet file Anda.
            </li>
            <li>
              <strong>4. Database (Pemendek Link s.id &amp; Port 9510 Lokal):</strong> Di menu <span className="font-semibold">Database</span>, Anda dapat memasukkan pemendek link (<span className="font-mono text-xs">s.id</span>, <span className="font-mono text-xs">bit.ly</span>) yang otomatis diurai, memantau pengujian server mandiri port 9510 (<span className="font-mono text-xs">http://127.0.0.1:9510</span>), mengunduh launcher batch 1-klik <span className="font-mono text-xs">Jalankan_Server_Lokal_Port_9510.bat</span>, menyalin <span className="font-mono text-xs">Code.gs</span> ({APP_VERSION}), serta mengunduh backup database <span className="font-mono text-xs">.xlsx</span>.
            </li>
            <li>
              <strong>5. Edit Workbook Excel (.xlsm) sebagai Admin:</strong> Pada seluruh file <span className="font-mono text-xs">.xlsm</span> hasil generator, klik tombol <span className="font-semibold">Mode Edit Admin</span> (atau ketik <span className="font-mono text-xs">ADMIN</span> saat verifikasi) dan masukkan Username &amp; Password akun <span className="font-semibold">Super Admin</span> atau <span className="font-semibold">Admin</span> untuk membuka sheet kontrol tersembunyi serta melepas proteksi seluruh sel agar bisa diedit bebas.
            </li>
          </ol>
        </article>

        {/* Panduan Role Admin */}
        <article className="rounded-xl border border-emerald-200/90 bg-white/95 p-6 backdrop-blur-md transition-colors duration-200 dark:border-emerald-800/80 dark:bg-[#062117]/95">
          <div className="flex items-center gap-2.5 border-b border-emerald-100 pb-4 dark:border-emerald-900/70">
            <UserCheck className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Buku Panduan Role: Admin
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Menu aktif saat ini: <span className="font-semibold">{formatAllowedTabs(adminPerms)}</span>
              </p>
            </div>
          </div>

          <ol className="mt-4 space-y-3 text-sm text-slate-700 dark:text-slate-300">
            <li>
              <strong>1. Kelola Lisensi &amp; Modul LAB Aktif:</strong> Buka halaman <span className="font-semibold">Lisensi</span> untuk memakai tombol <span className="font-semibold">+ Tambah Lisensi</span> atau <span className="font-semibold">Bulk / Import</span> (maks. 50 lisensi), memfilter lisensi per LAB, serta mengaktifkan atau menonaktifkan akses tiap lisensi di 9 modul LAB secara instan.
            </li>
            <li>
              <strong>2. Informasi Pengguna &amp; Reset Password Mandiri:</strong> Klik tombol <span className="font-semibold">Informasi Pengguna</span> di pojok kanan atas untuk memeriksa detail profil (username, role, mode koneksi, waktu login), mengganti password akun Anda sendiri lewat <span className="font-semibold">Reset Password</span>, mengubah tema, atau keluar.
            </li>
            <li>
              <strong>3. Reset Slot Perangkat, Grafik &amp; Cetak PDF:</strong> Gunakan <span className="font-semibold">Reset 1</span>, <span className="font-semibold">Reset 2</span>, atau <span className="font-semibold">Reset Semua</span> saat klien berpindah perangkat, serta ekspor laporan PDF lengkap beserta daftar LAB aktif.
            </li>
            <li>
              <strong>4. Menu LAB, Upload Excel Kustom &amp; Edit .xlsm:</strong> Unduh 9 workbook dari menu <span className="font-semibold">LAB</span> atau unggah file Excel Anda sendiri di tab upload untuk dipasangi Dashboard &amp; VBA lisensi. Gunakan kredensial akun Admin Anda pada tombol <span className="font-semibold">Mode Edit Admin</span> di file <span className="font-mono text-xs">.xlsm</span> untuk membuka edit seluruh sheet secara bebas.
            </li>
          </ol>

          <div className="mt-5 flex items-center gap-2 border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <BookOpen className="h-4 w-4 shrink-0" />
            <span>
              Catatan keamanan: Menu dan tombol aksi role Admin menyesuaikan konfigurasi hak akses terbaru yang disimpan Super Admin di Google Sheets.
            </span>
          </div>
        </article>
      </section>

      {/* Riwayat Versi & Pembaruan (Changelog) */}
      <section className="rounded-xl border border-emerald-200/90 bg-white/95 p-6 backdrop-blur-md transition-colors duration-200 dark:border-emerald-800/80 dark:bg-[#062117]/95">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 pb-4 dark:border-emerald-900/70">
          <div className="flex items-center gap-2.5">
            <History className="h-5 w-5 text-emerald-800 dark:text-emerald-400" />
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Riwayat Versi &amp; Catatan Perubahan Aplikasi
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Dokumentasi rilis resmi dashboard, Google Apps Script (Code.gs), dan 9 suite VBA Excel AHA MATH LAB.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => exportRoleGuideAndDocsPdf(rolePermissions, spreadsheetUrl, gasUrl)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-[#092C1F] dark:text-emerald-200"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Ekspor Panduan PDF</span>
          </button>
        </div>

        <div className="mt-4 divide-y divide-emerald-100 dark:divide-emerald-900/70">
          {VERSION_HISTORY.map((entry, idx) => (
            <div key={entry.version} className="py-4 first:pt-1 last:pb-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`font-mono text-xs font-bold ${
                    idx === 0
                      ? 'text-emerald-800 dark:text-emerald-300'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {entry.version}
                </span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {entry.date}
                </span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {entry.title}
                </span>
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {entry.changes.map((chg) => (
                  <li key={chg}>{chg}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
