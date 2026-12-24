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
              <strong>1. Produk, Lisensi &amp; Gerbang Akses HTML5 Modern (.XLSM Bebas ActiveX Error):</strong> Di modal <span className="font-semibold">Tambah/Edit Lisensi</span>, isi <span className="font-semibold">Nama Klien</span> dan <span className="font-semibold">Asal Sekolah/Instansi</span> secara terpisah lalu atur masa berlaku tahunan. File <span className="font-semibold">Download Excel (.xlsm)</span> kini bebas dari peringatan Windows <em>ActiveX TypeInfo</em> karena MSForms UserForm biner dihapus dari <span className="font-mono">.xlsm</span> dan digantikan dialog HTML5 2-tab modern (<span className="font-mono">Mod_AHA_Gate</span>) lengkap dengan <strong>logo resmi AHA MathLab</strong>, tombol Tempel/Bersihkan, serta tampilan bersih tanpa petunjuk password default. Seluruh modul VBA juga dipecah di bawah 64 KB (<span className="font-mono">Mod_AHA_Sheet</span> + <span className="font-mono">Mod_AHA_Gate</span>) agar kompilasi <span className="font-mono">Workbook_Open</span> selalu mulus.
            </li>
            <li>
              <strong>2. Template Modul Otomatis &amp; Upload Excel Kustom Lossless OOXML:</strong> Buka <span className="font-semibold">Modul Lab &rarr; Upload Excel Anda &amp; Terapkan VBA</span> untuk mengunduh starter <span className="font-semibold">Template (.xlsx)</span> yang otomatis berisi <span className="font-mono">Dashboard</span> + sheet setiap sub-modul dari pengaturan katalog. Isi rumus interaktif, tabel, warna, atau grafik Anda lalu unggah kembali: injeksi OOXML <em>lossless</em> mempertahankan seluruh sel asli (baris <span className="font-mono">1–21</span> untuk banner hero &amp; pita biru; baris <span className="font-mono">22+</span> hanya diberi bingkai <span className="font-mono">BorderAround</span> tanpa kotak penutup putih). Gunakan tombol <span className="font-semibold">Hapus (Kembali Default)</span> kapan saja untuk kembali ke Excel bawaan.
            </li>
            <li>
              <strong>3. Menu Pengaturan Ringkas (3 Item), Hapus Test API &amp; Chat Footer:</strong> Menu <span className="font-semibold">Test API</span> telah dihapus sehingga dashboard admin lebih ringkas dan fokus. Grup <span className="font-semibold">Pengaturan</span> berisi 3 item (<span className="font-semibold">Tampilan &amp; Toko</span> dengan tombol <strong>Simpan Password</strong> Admin Excel khusus, <span className="font-semibold">Modul &amp; Prefix</span> berformat <strong>AHA + 3 segmen alfanumerik A–Z/0–9</strong>, dan <span className="font-semibold">Database</span>). Status <strong>Google Sheets Aktif</strong> berada di bar atas header sebagai tombol ikon, Kontak tidak memuat alamat kantor, dan widget <strong>Chat Admin</strong> dapat ditutup (<span className="font-mono">×</span>) + tombol di footer.
            </li>
            <li>
              <strong>4. Alur Pemesanan ORD.AHA- &amp; Katalog 4 LAB:</strong> Pesanan berformat <span className="font-mono">ORD.AHA-&lt;YYYYMMDD&gt;&lt;8_HURUF&gt;</span> otomatis mengirim bukti pemesanan PDF/email ke pembeli serta notifikasi + lampiran bukti bayar ke <span className="font-mono">admin@aha-mathlab.com</span> dan <span className="font-mono">poncow@aha-mathlab.com</span>. Setiap modul induk di <span className="font-semibold">Modul Lab</span> menyediakan <span className="font-semibold">Download Excel (.xlsm)</span>, <span className="font-semibold">Excel Mode Admin (.xlsm)</span> (tanpa password, VBA tetap aktif), dan <span className="font-semibold">Generator Excel VBA</span> (<span className="font-mono">.vbs</span> dengan UserForm Windows native &amp; auto-unblock).
            </li>
            <li>
              <strong>5. Database 9 Tab, Template v2.10 &amp; Google Apps Script (Code.gs {APP_VERSION}):</strong> Salin <span className="font-mono text-xs">Code.gs {APP_VERSION}</span> di <span className="font-semibold">Pengaturan &rarr; Database</span> lalu jalankan <span className="font-mono text-xs">setupDatabase</span> dan <em>Deploy &gt; New Version</em> agar seluruh 9 tab (termasuk <span className="font-mono">Chat_Pesan</span> 12 kolom, <span className="font-mono">Referensi_Kode_Modul</span> &amp; <span className="font-mono">Prefix_Lisensi</span> dinamis sesuai katalog), kunci <span className="font-mono">{APP_VERSION}</span> (<span className="font-mono">custom_template_upload_enabled</span>, <span className="font-mono">lossless_ooxml_vba_injection</span>, <span className="font-mono">modern_hta_gate_enabled</span>, <span className="font-mono">xlsm_activex_userform_removed</span>, <span className="font-mono">vba_split_modules_64kb</span>, <span className="font-mono">test_api_tab_removed</span>), serta ekspor <span className="font-mono">Template_Kosong_Database_AHA_MATH_LAB_v2.10.xlsx</span> aktif penuh.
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
              <strong>1. Verifikasi Pembayaran &amp; Kirim Instan .XLSM:</strong> Buka menu <span className="font-semibold">Pembelian</span>, periksa bukti transfer melalui tombol <span className="font-semibold">Lihat Bukti Bayar</span>. Klik <span className="font-semibold">Konfirmasi Pesanan</span> dengan opsi aktif <em>&ldquo;Langsung kirim lisensi &amp; file Excel VBA (.xlsm)&rdquo;</em> agar kode (maks. 2 perangkat) dan file <span className="font-mono">.xlsm</span> (jika modul memiliki template Excel kustom aktif, otomatis ikut terkirim) langsung masuk ke email pembeli.
            </li>
            <li>
              <strong>2. Kelola Lisensi, Instansi, Siklus Tahun &amp; Unduh .XLSM Modern:</strong> Gunakan <span className="font-semibold">+ Tambah Lisensi</span> dengan isian Nama Klien, Asal Sekolah/Instansi, serta siklus tahunan, lalu langsung unduh file <span className="font-mono">.xlsm</span> dengan Gerbang Akses HTML5 modern berlogo resmi AHA MathLab (bebas error ActiveX) atau <span className="font-semibold">Generator Excel VBA</span>.
            </li>
            <li>
              <strong>3. Reset Slot Perangkat &amp; Informasi Pengguna:</strong> Gunakan tombol <span className="font-semibold">Reset 1</span>, <span className="font-semibold">Reset 2</span>, atau <span className="font-semibold">Reset Semua</span> saat klien berpindah perangkat, serta klik <span className="font-semibold">Informasi Pengguna</span> di pojok kanan atas untuk profil &amp; ganti password mandiri.
            </li>
            <li>
              <strong>4. Balas Chat Pengunjung &amp; Cetak Laporan PDF:</strong> Buka menu <span className="font-semibold">Chat Pengunjung</span> untuk membalas pertanyaan langsung dari pengunjung website (yang dikirim lewat widget mengambang maupun tombol <em>Chat Admin</em> di footer), tandai percakapan selesai, atau hapus riwayat. Pantau koneksi Google Sheets cukup dari ikon status di bar atas header. Korespondensi resmi terhubung ke <strong>admin@aha-mathlab.com</strong> dan <strong>poncow@aha-mathlab.com</strong>.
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
