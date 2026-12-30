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
      { key: 'license_usage', label: 'Tab Log Lisensi' },
      { key: 'chat', label: 'Chat Pengunjung' },
      { key: 'users', label: 'Pengguna' },
      { key: 'appearance', label: 'Pengaturan (Toko & Harga/Promo)' },
      { key: 'scripts', label: 'Modul Lab' },
      { key: 'logs', label: 'Tab Log Aktivitas' },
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
              <strong>AHA MATH LAB</strong> menghadirkan pengalaman belajar matematika yang interaktif — pengguna memasukkan data, mencoba berbagai kemungkinan, mengamati perubahan, dan menemukan sendiri konsep matematikanya. Katalog terbaru terbagi dalam 4 grup utama (<strong>GEO LAB</strong>, <strong>MATRIX LAB</strong>, <strong>STAT LAB</strong>, dan <strong>QUIZ LAB</strong>) dengan modul aktif <strong>Pencerminan / Refleksi Fungsi</strong> dan <strong>Rotasi Fungsi</strong> pada <em>Function Lab</em>, serta watermark oranye/amber kontras <strong>Dalam Proses Pengembangan</strong> untuk modul lainnya. Prefix kode lisensi bersifat <strong>rahasia khusus Admin</strong> dan dapat dikustomisasi bebas. Harga setiap modul adalah <strong>Rp 100.000/modul/tahun</strong>, pembayaran resmi hanya melalui <strong>BANK BCA : 7640 7979 11 a/n Dominiscus Ponco Wibowo</strong>, dan email resmi melalui <strong>admin@aha-mathlab.com</strong>.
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
              <strong>1. Judul Menu Utuh &amp; Halaman Publik Cara Pesan &amp; Panduan:</strong> Seluruh judul menu sidebar (<span className="font-mono text-xs">w-72</span>), sub-menu, drawer seluler, dan judul header tampil utuh tanpa terpotong. Di beranda publik, halaman <em>Cara Pesan</em> dan <em>Panduan</em> digabung menjadi satu halaman <span className="font-semibold">Cara Pesan &amp; Panduan</span> yang ringkas dan mudah dipahami pengunjung.
            </li>
            <li>
              <strong>2. Chat Pengunjung &ldquo;Mas AHA (admin)&rdquo;, Kontras Aman, Hapus &amp; Sudahi Chat:</strong> Kotak ketik chat pengunjung/admin tetap terlihat jelas saat diklik (fokus), daftar pesan Admin tidak otomatis menggulir ke bawah saat auto-sync, tersedia tombol <span className="font-semibold">Hapus Chat</span> berlabel, serta <span className="font-semibold">Sudahi Chat</span> yang langsung mengirim ucapan terima kasih (dapat diatur di tab <span className="font-semibold">Pengaturan Chat</span>).
            </li>
            <li>
              <strong>3. Validasi Prefix Modul Excel &amp; Aturan Akses 1 Hari Kalender:</strong> Setiap file Excel (<span className="font-mono">.xlsm</span>) memverifikasi kecocokan prefix kode lisensi dengan modul yang diunduh (<span className="font-mono">ValidateLicensePrefixMatch</span> + validasi server). Koneksi internet wajib saat aktivasi harian pertama (berlaku <strong>1 hari kalender</strong> yang sama); membuka file di hari berikutnya membutuhkan koneksi internet untuk validasi ulang kode lisensi.
            </li>
            <li>
              <strong>4. Tombol &ldquo;Aksi&rdquo; Anti-Terpotong &amp; Halaman Gabungan Log Lisensi &amp; Aktivitas:</strong> Seluruh tombol pada kartu (Grid) dan baris (Tabel) di halaman <span className="font-semibold">Produk &amp; Lisensi</span> kini dirangkum ke dalam <strong>1 tombol &ldquo;Aksi&rdquo;</strong> berbasis portal agar tampil rapi dan tidak terpotong di layar mana pun. Menu <em>Log Lisensi</em> dan <em>Log Aktivitas</em> juga digabung menjadi 1 halaman <span className="font-semibold">Log Lisensi &amp; Aktivitas</span> lengkap dengan tombol <span className="font-semibold">Hapus</span> tiap baris.
            </li>
            <li>
              <strong>5. Pembaruan {APP_VERSION} &amp; Code.gs v1.8.0 (Popup Gagal Kirim Email, Link Server Resmi Portal Unduh &amp; Excel VBA v1.8.0):</strong> Jika pengiriman email konfirmasi pembayaran beserta lampiran file/link unduhan gagal, sistem langsung menampilkan <strong>popup peringatan otomatis</strong> lengkap dengan detail galat, link file modul, serta tombol <em>Salin Pesan Manual</em>, <em>Kirim via WA</em>, dan <em>Kirim Ulang Email</em> (mencegah penerbitan lisensi ganda). Pada <strong>Portal Unduh Ulang Modul</strong> (<span className="font-mono text-xs">/unduh</span>), tab cari berdasarkan nomor pesanan dihapus sehingga fokus ke <strong>Kode Lisensi &amp; Email</strong>, dan kini seluruh tautan <strong>Server Resmi</strong> maupun <strong>Cadangan Google Drive</strong> disimpan serta ditampilkan utuh (termasuk merge otomatis dari <span className="font-mono text-xs">Prefix_Lisensi</span> kolom E). Salin <span className="font-mono text-xs">Code.gs v1.8.0</span> di <span className="font-semibold">Pengaturan Lanjutan &rarr; Database &amp; Code.gs</span>, jalankan <span className="font-mono text-xs">setupDatabase</span> (menambahkan 4 flag baru pada skema 10 tab), lalu pilih <em>Deploy &gt; New Version</em>.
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
              <strong>1. Konfirmasi &amp; Terbitkan Lisensi dalam 1 Tombol:</strong> Buka menu <span className="font-semibold">Pesanan</span>, periksa bukti transfer (<span className="italic">No. Rekening penerima / Nomor Referensi / Jam Transfer</span>), lencana <span className="font-mono">[Perpanjang]</span>, dan kode promo bila ada. Klik <span className="font-semibold">Konfirmasi &amp; Terbitkan Lisensi</span> untuk memvalidasi bayar sekaligus menerbitkan lisensi (anti-duplikat) dan mengirim email HTML bertabel beserta lampiran <span className="font-mono">.xlsm</span> ke pembeli.
            </li>
            <li>
              <strong>2. Kelola Lisensi via Tombol &ldquo;Aksi&rdquo; &amp; 2 Tabel Log Terpisah:</strong> Gunakan 1 tombol <span className="font-semibold">Aksi</span> pada tiap kartu/baris lisensi untuk mengakses <em>Riwayat Perangkat</em>, <em>Lihat Log Lisensi</em>, <em>Unduh Excel VBA</em>, <em>Print PDF</em>, pengingat <em>WA/Email</em>, <em>Edit</em>, <em>Reset Slot</em>, <em>Blokir/Aktifkan</em>, dan <em>Hapus</em>. Halaman <span className="font-semibold">Log Lisensi &amp; Aktivitas</span> kini menampilkan 2 tabel berbeda secara default: <strong>Log Lisensi</strong> (hijau, per kode lisensi) dan <strong>Log Aktivitas</strong> (biru, verifikasi perangkat).
            </li>
            <li>
              <strong>3. Detail Perangkat Multi-Slot &amp; Pengingat WA/Email H-14:</strong> Klik <span className="font-semibold">Perangkat</span> pada kartu atau tabel lisensi untuk memantau Slot 1, Slot 2, Slot 3..N dan riwayat verifikasinya. Bila diberi izin Pengingat oleh Super Admin, gunakan tombol <span className="font-semibold">WA</span>, <span className="font-semibold">Email</span>, atau strip <span className="font-semibold">Filter H-14</span> untuk menindaklanjuti klien sebelum masa aktif berakhir.
            </li>
            <li>
              <strong>4. Balas, Hapus &amp; Sudahi Chat sebagai &ldquo;Mas AHA (admin)&rdquo;:</strong> Pengunjung baru diarahkan mengisi identitas sebelum sambutan otomatis muncul. Gunakan menu <span className="font-semibold">Chat Pengunjung</span> untuk membalas pertanyaan tamu dengan kontras aman, menutup sesi via <span className="font-semibold">Sudahi Chat</span> (ucapan terima kasih otomatis), atau menghapus riwayat sesuai hak akses.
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
                Dokumentasi versi aplikasi ({APP_VERSION}), Google Apps Script (Code.gs v1.8.0), skema 10 tab Spreadsheet, dan generator Excel VBA AHA MATH LAB.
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
