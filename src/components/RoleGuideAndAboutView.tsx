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
          <div className="relative min-h-[240px] bg-[#031A12] lg:col-span-5">
            <img
              src={DEFAULT_SHOWCASE_IMAGE_URL}
              alt="Tampilan utama AHA MATH LAB"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#031A12]/95 via-[#031A12]/40 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 text-white">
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
              <strong>1. Lisensi Kustom Khusus Admin &amp; Modul LAB Aktif (Khusus Sub-Menu Dijual):</strong> Format dan prefix kode lisensi tidak pernah ditampilkan ke konsumen/publik. Di menu <span className="font-semibold">Tampilan &amp; Toko &rarr; Prefix Lisensi (Admin)</span>, Super Admin dapat menentukan prefix kustom per modul. Saat menambah, mengedit, atau mengimpor massal lisensi, pilihan <strong>Modul LAB Aktif</strong> hanya menampilkan sub-menu yang sudah tersedia dan dijual (<em>Transformasi Fungsi</em> &amp; <em>Rotasi Fungsi</em>) serta tersimpan akurat di kolom <span className="font-mono">Kode_Modul</span>.
            </li>
            <li>
              <strong>2. Konfirmasi Pesanan, Bukti Bayar &amp; Pengiriman File Modul:</strong> Di menu <span className="font-semibold">Pembelian</span>, periksa transfer <strong>BANK BCA : 7640 7979 11 a/n Dominiscus Ponco Wibowo</strong> lewat tombol <span className="font-semibold">Lihat Bukti Bayar</span>. Saat konfirmasi, admin dapat menyesuaikan kode lisensi dan mengisi link download file modul agar keduanya terkirim ke email pembeli melalui <span className="font-mono">admin@aha-mathlab.com</span>.
            </li>
            <li>
              <strong>3. Pengaturan Tampilan Lengkap, Modul &amp; Sub-Sub, Pembayaran &amp; Halaman Info:</strong> Atur seluruh elemen konsumen di menu <span className="font-semibold">Tampilan &amp; Toko</span>: tab <span className="font-semibold">Modul &amp; Sub-Sub</span> (tambah/edit/hapus lab, sub-menu, modul, dan sub-sub topik), tab <span className="font-semibold">Cara Pesan &amp; Bayar</span> (aktifkan/sembunyikan Bank BCA, Mandiri, BRI, BNI, QRIS, DANA, GoPay, OVO, atau metode kustom), serta tab <span className="font-semibold">Halaman Info</span> (<strong>Tentang</strong>, <strong>Profil</strong>, <strong>Kontak</strong>, <strong>Privasi</strong>, dan <strong>Ketentuan</strong>).
            </li>
            <li>
              <strong>4. Menu Modul Lab — Download Sheet Satuan + VBA:</strong> Buka <span className="font-semibold">Modul Lab</span> untuk mengunduh file <span className="font-mono">.xlsx</span> satuan per sub-sub-menu dengan nama kanonik seperti <span className="font-mono">AHA_GEO-LAB_FUNC_TRANSFORMASI-FUNGSI</span>, siap diisi konten matematika dan sudah terpasang VBA (<span className="font-mono">.bas</span>) serta builder <span className="font-mono">.vbs</span>. Daftar otomatis mengikuti perubahan dari editor Modul &amp; Sub-Sub.
            </li>
            <li>
              <strong>5. Database 8 Tab, Hak Akses Baru &amp; Google Apps Script (Code.gs {APP_VERSION}):</strong> Di menu <span className="font-semibold">Pengguna</span>, atur izin baru (<span className="font-mono">can_manage_catalog</span>, <span className="font-mono">can_manage_payments</span>, <span className="font-mono">can_manage_info_pages</span>). Di menu <span className="font-semibold">Database</span>, salin <span className="font-mono text-xs">Code.gs {APP_VERSION}</span> lalu jalankan <span className="font-mono text-xs">setupDatabase</span> (menyiapkan 8 tab: <strong>Lisensi</strong> 11 kol, <strong>Pembelian</strong> 25 kol, <strong>Log_Aktivitas</strong>, <strong>Admin</strong>, <strong>Pengaturan</strong>, <strong>Referensi_Kode_Modul</strong> 9 kol, <strong>Prefix_Lisensi</strong>, dan <strong>Metode_Pembayaran</strong>).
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
              <strong>1. Verifikasi Pembayaran &amp; Kirim File Modul:</strong> Buka menu <span className="font-semibold">Pembelian</span>, klik <span className="font-semibold">Lihat Bukti Bayar</span> untuk memvalidasi transfer ke <strong>BANK BCA 7640 7979 11</strong>, sesuaikan kode lisensi &amp; link file modul bila perlu, lalu konfirmasi agar kode (untuk maks. 2 perangkat) beserta file modul terkirim ke email pembeli.
            </li>
            <li>
              <strong>2. Kelola Lisensi, Sub-Modul Dijual &amp; Reset Slot:</strong> Gunakan <span className="font-semibold">+ Tambah Lisensi</span> atau <span className="font-semibold">Bulk / Import</span> di menu <span className="font-semibold">Lisensi</span> (hanya sub-menu siap jual yang aktif di <em>Modul LAB Aktif</em>), serta tombol <span className="font-semibold">Reset 1</span>, <span className="font-semibold">Reset 2</span>, atau <span className="font-semibold">Reset Semua</span> saat klien berpindah perangkat.
            </li>
            <li>
              <strong>3. Informasi Pengguna &amp; Reset Password Mandiri:</strong> Klik <span className="font-semibold">Informasi Pengguna</span> di pojok kanan atas untuk memeriksa profil akun, mengganti password sendiri, mengubah tema, atau keluar.
            </li>
            <li>
              <strong>4. Cetak Laporan PDF &amp; Dukungan:</strong> Ekspor laporan lisensi, log, dan panduan PDF kapan saja. Seluruh korespondensi pembeli dilayani melalui <strong>admin@aha-mathlab.com</strong>.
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
                Dokumentasi rilis resmi dashboard, Google Apps Script (Code.gs {APP_VERSION}), skema 8 tab Spreadsheet, dan generator sheet satuan VBA AHA MATH LAB.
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
