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
              <strong>1. Produk &amp; Lisensi (UserForm Interaktif Tertanam di .XLSM &amp; Panduan Buka Blokir Makro):</strong> Di modal <span className="font-semibold">Tambah/Edit Lisensi</span>, isi <span className="font-semibold">Nama Klien</span> dan <span className="font-semibold">Asal Sekolah/Instansi</span> secara terpisah lalu atur masa berlaku per tahun (1–5 Tahun, Selamanya, stepper 1–20 tahun). File <span className="font-semibold">Download .xlsm</span> kini langsung menyematkan MSForms UserForm interaktif 2-tab (judul <em>&ldquo;AHA MATH LAB - Gerbang Akses Interaktif&rdquo;</em>, bukan <em>UserForm1</em>) sehingga tampil identik dengan <span className="font-semibold">Generator Excel VBA</span>. Seluruh file Excel hasil unduhan juga menyertakan tampilan menarik <strong>4 Langkah Membuka Blokir Makro</strong> &amp; tips <em>Trusted Locations</em>.
            </li>
            <li>
              <strong>2. Alur Pemesanan ORD.AHA- &amp; Pengiriman Instan .XLSM:</strong> Setiap pesanan berformat <span className="font-mono">ORD.AHA-&lt;YYYYMMDD&gt;&lt;8_HURUF&gt;</span> otomatis mengirim bukti hasil pemesanan PDF/email ke pembeli serta pemberitahuan + lampiran bukti bayar ke <span className="font-mono">admin@aha-mathlab.com</span> dan <span className="font-mono">poncow@aha-mathlab.com</span>. Saat admin klik <span className="font-semibold">Konfirmasi Pesanan</span>, centang aktif default <em>&ldquo;Langsung kirim lisensi &amp; file Excel VBA (.xlsm) ke pembeli&rdquo;</em> langsung menerbitkan kode dan melampirkan file <span className="font-mono">.xlsm</span> ke email pembeli dalam 1 langkah.
            </li>
            <li>
              <strong>3. Side Menu Pengaturan (Password Admin Excel, Harga Per Modul, Kontak &amp; Prefix Hierarkis):</strong> Menu <span className="font-semibold">Pengaturan</span> memuat tab <span className="font-semibold">Umum &amp; Brand</span> (dengan <strong>tombol Simpan khusus</strong> untuk Password Admin Excel VBA ber-default <span className="font-mono font-bold">admin123456</span>), <span className="font-semibold">Tampilan &amp; Harga</span> (atur <strong>harga setiap modul induk yang dijual</strong>), <span className="font-semibold">Modul &amp; Sub-Sub</span> (sinkron otomatis dengan Prefix), <span className="font-semibold">Halaman Info</span> (editor <strong>Kontak terstruktur</strong>: telepon, WhatsApp, email, jam operasional, alamat &amp; item tambahan dinamis), <span className="font-semibold">Prefix Lisensi</span> (tanpa duplikasi pengaturan password, 1 kesatuan hierarkis <em>Modul Utama &rarr; Modul Induk &rarr; Sub Modul</em> dengan tombol <strong>Minimize per Modul Utama</strong>), dan <span className="font-semibold">Database</span>.
            </li>
            <li>
              <strong>4. Menu Modul LAB &amp; Chat Pengunjung:</strong> Setiap modul induk menampilkan <span className="font-semibold">Download Excel (.xlsm)</span> (UserForm interaktif 2-tab tertanam), <span className="font-semibold">Excel Mode Admin (.xlsm)</span> (langsung mode edit admin tanpa password, VBA aktif), dan <span className="font-semibold">Generator Excel VBA</span>. Menu baru <span className="font-semibold">Chat Pengunjung</span> di sidebar menghubungkan admin langsung dengan pesan pengunjung website AHA-MathLab lengkap dengan lencana jumlah pesan belum dibaca.
            </li>
            <li>
              <strong>5. Database 9 Tab &amp; Google Apps Script (Code.gs {APP_VERSION}):</strong> Salin <span className="font-mono text-xs">Code.gs {APP_VERSION}</span> di menu <span className="font-semibold">Pengaturan &rarr; Database</span> lalu jalankan <span className="font-mono text-xs">setupDatabase</span> dan <em>Deploy &gt; New Version</em> agar tab ke-9 (<span className="font-mono">Chat_Pesan</span>, 12 kolom) serta kunci pengaturan <span className="font-mono">v2.8.0</span> (<span className="font-mono">xlsm_userform_embedded</span>, <span className="font-mono">macro_unblock_guide</span>, <span className="font-mono">per_module_pricing</span>, <span className="font-mono">hierarchical_prefixes</span>, <span className="font-mono">visitor_chat_enabled</span>) aktif penuh.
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
              <strong>1. Verifikasi Pembayaran &amp; Kirim Instan .XLSM:</strong> Buka menu <span className="font-semibold">Pembelian</span>, periksa bukti transfer melalui tombol <span className="font-semibold">Lihat Bukti Bayar</span>. Klik <span className="font-semibold">Konfirmasi Pesanan</span> dengan opsi <em>"Langsung kirim lisensi &amp; file Excel VBA (.xlsm)"</em> agar kode (maks. 2 perangkat) dan file <span className="font-mono">.xlsm</span> langsung sampai ke email pembeli — admin juga dapat menekan <span className="font-semibold">Download Excel (.xlsm)</span> langsung di kartu pesanan.
            </li>
            <li>
              <strong>2. Kelola Lisensi, Instansi, Siklus Tahun &amp; Unduh .XLSM:</strong> Gunakan <span className="font-semibold">+ Tambah Lisensi</span> dengan isian Nama Klien, Asal Sekolah/Instansi, serta siklus tahunan, lalu langsung unduh file <span className="font-mono">.xlsm</span> (atau <span className="font-semibold">Generator Excel VBA</span> bila butuh UserForm Windows) tanpa harus merakit ulang dari awal.
            </li>
            <li>
              <strong>3. Reset Slot Perangkat &amp; Informasi Pengguna:</strong> Gunakan tombol <span className="font-semibold">Reset 1</span>, <span className="font-semibold">Reset 2</span>, atau <span className="font-semibold">Reset Semua</span> saat klien berpindah perangkat, serta klik <span className="font-semibold">Informasi Pengguna</span> di pojok kanan atas untuk profil &amp; ganti password mandiri.
            </li>
            <li>
              <strong>4. Balas Chat Pengunjung &amp; Cetak Laporan PDF:</strong> Buka menu <span className="font-semibold">Chat Pengunjung</span> untuk membalas pertanyaan langsung dari pengunjung website, tandai percakapan selesai, atau hapus riwayat. Ekspor laporan lisensi, log, dan panduan PDF kapan saja. Korespondensi resmi terhubung ke <strong>admin@aha-mathlab.com</strong> dan <strong>poncow@aha-mathlab.com</strong>.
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
