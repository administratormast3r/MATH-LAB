import React from 'react';
import { BookOpen, FileDown, History, Info, Shield, UserCheck } from 'lucide-react';
import { DEFAULT_SHOWCASE_IMAGE_URL } from '../services/siteConfig';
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
      { key: 'appearance', label: 'Tampilan & Toko' },
      { key: 'scripts', label: 'Modul Lab' },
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
          <div className="relative flex flex-col justify-between bg-[#031A12] lg:col-span-5">
            <div className="flex flex-1 items-center justify-center p-4 pb-2">
              <img
                src={DEFAULT_SHOWCASE_IMAGE_URL}
                alt="Tampilan utama AHA MATH LAB"
                referrerPolicy="no-referrer"
                className="aspect-[16/9] w-full rounded-xl object-contain object-center"
              />
            </div>
            <div className="border-t border-emerald-900/60 bg-gradient-to-t from-[#031A12] to-[#062117]/70 px-5 py-4 text-white">
              <p className="text-xs font-semibold text-emerald-300">
                Where Math Comes Alive · {APP_VERSION}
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
              Media Pembelajaran Matematika Interaktif — Where Math Comes Alive
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              <strong>AHA MATH LAB</strong> menghadirkan pengalaman belajar matematika yang interaktif — pengguna memasukkan data, mencoba berbagai kemungkinan, mengamati perubahan, dan menemukan sendiri konsep matematikanya. Katalog terbaru terbagi dalam 4 grup utama (<strong>GEO LAB</strong>, <strong>MATRIX LAB</strong>, <strong>STAT LAB</strong>, dan <strong>QUIZ LAB</strong>) dengan modul aktif <strong>Transformasi Fungsi</strong> dan <strong>Rotasi Fungsi</strong> pada <em>Function Lab</em>, serta watermark oranye/amber kontras <strong>Dalam Proses Pengembangan</strong> untuk modul lainnya. Prefix kode lisensi bersifat <strong>rahasia khusus Admin</strong> dan dapat dikustomisasi bebas. Harga setiap modul adalah <strong>Rp 100.000/modul/tahun</strong>, pembayaran resmi hanya melalui <strong>BANK BCA : 7640 7979 11 a/n Dominiscus Ponco Wibowo</strong>, dan email resmi melalui <strong>admin@aha-mathlab.com</strong>.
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
                <dt className="text-slate-500 dark:text-slate-400">Harga Lisensi</dt>
                <dd className="mt-0.5 font-mono font-bold text-slate-900 dark:text-white">
                  Rp 100.000/thn
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Prefix Lisensi</dt>
                <dd className="mt-0.5 font-semibold text-amber-800 dark:text-amber-300">
                  Khusus Admin (Kustom)
                </dd>
              </div>
              <div>
                <dt className="text-slate-500 dark:text-slate-400">Email Resmi</dt>
                <dd className="mt-0.5 font-mono text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                  admin@aha-mathlab.com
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
              <strong>1. Keamanan Excel VBA v2.11.0 (Offline 7 Hari &amp; Anti-Salin Sheet):</strong> File <span className="font-semibold">Download Excel (.xlsm)</span> dan <span className="font-semibold">Generator Excel VBA</span> kini menerapkan toleransi sesi offline maksimal <strong>7 hari</strong> (<span className="font-mono">AHA_OFFLINE_GRACE_DAYS = 7</span>) sebelum wajib verifikasi online Google Sheets, tanda tangan integritas (<span className="font-mono">B14</span>) &amp; deteksi jam mundur, <span className="font-mono">FormulaHidden = True</span> + auto-relock saat <span className="font-mono">Save</span> (<span className="font-mono">Workbook_BeforeSave</span>), serta proteksi <span className="font-mono">Structure:=True</span> &amp; blokir salin/pindah sheet. Popup HTML5 modern berlogo resmi AHA MathLab juga tetap bebas error <em>ActiveX TypeInfo</em> dengan modul VBA terpecah &lt; 64 KB.
            </li>
            <li>
              <strong>2. Perpanjang Mandiri, +Slot Perangkat, Kode Promo &amp; Bundel:</strong> Di halaman beranda publik tersedia tab <span className="font-semibold">Perpanjang / +Perangkat</span> bagi klien untuk menambah masa berlaku maupun kuota perangkat (<span className="font-mono">+1 s.d. +5</span>). Super Admin dapat mengatur daftar <strong>Kode Promo Diskon</strong>, <strong>Paket Bundel Otomatis</strong>, dan <strong>Harga Tambah Slot</strong> di <span className="font-semibold">Pengaturan &rarr; Tampilan &amp; Toko &rarr; Cara Pesan &amp; Bayar</span>.
            </li>
            <li>
              <strong>3. Dasbor Ringkas &amp; Menu Pengaturan Lanjutan:</strong> Sidebar utama kini menonjolkan menu harian (<span className="font-semibold">Ringkasan</span>, <span className="font-semibold">Pesanan</span>, <span className="font-semibold">Produk &amp; Lisensi</span>, <span className="font-semibold">Log Aktivitas</span>, <span className="font-semibold">Chat Pengunjung</span>, dan <span className="font-semibold">Pengaturan</span>), sedangkan tab jarang pakai (<span className="font-semibold">Pengguna &amp; Peran</span>, <span className="font-semibold">Brankas Modul LAB</span>, <span className="font-semibold">Database &amp; Code.gs</span>, dan <span className="font-semibold">Panduan</span>) dikelompokkan rapi di dalam menu lipat <span className="font-semibold">Pengaturan Lanjutan</span>. Template Excel kustom juga tetap tersimpan lokal privat di browser Anda (IndexedDB).
            </li>
            <li>
              <strong>4. Riwayat Perangkat Multi-Slot &amp; Pengingat WA/Email H-14:</strong> Klik tombol <span className="font-semibold">Perangkat</span> di kartu/tabel lisensi untuk memeriksa <span className="font-mono">Slot 1</span>, <span className="font-mono">Slot 2</span>, dan <span className="font-mono">Extra Slot 3..N</span> beserta linimasa log aktivasi. Di bagian atas <span className="font-semibold">Produk &amp; Lisensi</span> tersedia strip peringatan <span className="font-mono">H-14</span> dengan tombol <span className="font-semibold">Kirim Pengingat Email Otomatis</span> serta tombol <span className="font-semibold">WA</span> &amp; <span className="font-semibold">Email</span> di tiap lisensi.
            </li>
            <li>
              <strong>5. Database 9 Tab ({APP_VERSION}) &amp; Google Apps Script (Code.gs {APP_VERSION}):</strong> Salin <span className="font-mono text-xs">Code.gs {APP_VERSION}</span> di <span className="font-semibold">Pengaturan Lanjutan &rarr; Database &amp; Code.gs</span> lalu jalankan <span className="font-mono text-xs">setupDatabase</span> (membentuk <span className="font-mono">Lisensi</span> <strong>16 kolom</strong> + multi-slot &amp; kontak klien, <span className="font-mono">Pembelian</span> <strong>30 kolom</strong> + <span className="font-mono">Order_Type</span>/<span className="font-mono">Promo_Code</span>/<span className="font-mono">Extra_Slots</span>, serta <span className="font-mono">installExpiryReminderTrigger()</span> untuk email otomatis harian H-14), lalu <em>Deploy &gt; New Version</em>.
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
              <strong>1. Verifikasi Pembayaran, Perpanjangan, +Slot &amp; Kirim Instan .XLSM:</strong> Buka menu <span className="font-semibold">Pesanan</span>, periksa bukti transfer serta lencana <span className="font-mono">[Perpanjang]</span> / <span className="font-mono">[+Slot]</span> dan kode promo bila ada. Klik <span className="font-semibold">Konfirmasi Pesanan</span> agar masa berlaku otomatis bertambah, kuota perangkat (<span className="font-mono">Max_Slots</span>) diperluas, atau file <span className="font-mono">.xlsm</span> baru terkirim ke email pembeli.
            </li>
            <li>
              <strong>2. Kelola Lisensi, Kontak Klien, Kuota Perangkat &amp; Unduh .XLSM:</strong> Gunakan <span className="font-semibold">+ Tambah Lisensi</span> atau <span className="font-semibold">Edit</span> untuk mengisi Nama Klien, Instansi, Email Klien, No. WhatsApp, serta Kuota Perangkat (<span className="font-mono">2..25</span>), lalu unduh <span className="font-mono">.xlsm</span> dengan proteksi offline 7 hari &amp; anti-salin sheet terbaru.
            </li>
            <li>
              <strong>3. Detail Perangkat Multi-Slot &amp; Pengingat WA/Email H-14:</strong> Klik <span className="font-semibold">Perangkat</span> pada kartu atau tabel lisensi untuk memantau Slot 1, Slot 2, Slot 3..N dan riwayat verifikasinya atau melakukan reset 1-klik. Gunakan tombol <span className="font-semibold">WA</span>, <span className="font-semibold">Email</span>, atau strip <span className="font-semibold">Filter H-14</span> di atas daftar lisensi untuk menindaklanjuti klien sebelum masa aktif berakhir.
            </li>
            <li>
              <strong>4. Balas Chat Pengunjung &amp; Navigasi Ringkas:</strong> Gunakan menu utama untuk operasional harian dan buka <span className="font-semibold">Pengaturan Lanjutan &rarr; Panduan &amp; Dokumentasi</span> kapan saja untuk mengunduh panduan PDF. Korespondensi resmi terhubung ke <strong>admin@aha-mathlab.com</strong> dan <strong>poncow@aha-mathlab.com</strong>.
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
                Dokumentasi rilis resmi dashboard, Google Apps Script (Code.gs {APP_VERSION}), skema 9 tab Spreadsheet (+ Chat_Pesan), dan generator Excel VBA AHA MATH LAB.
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
