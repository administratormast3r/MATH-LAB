import React, { useState } from 'react';
import { Camera, Maximize2, X } from 'lucide-react';
import { APP_VERSION } from '../data/versionHistory';

interface ScreenshotItem {
  id: string;
  number: string;
  title: string;
  caption: string;
  src: string;
  alt: string;
}

const SCREENSHOTS: ScreenshotItem[] = [
  {
    id: 'katalog-checkout-ord-aha',
    number: 'Gambar 1',
    title: 'Checkout ORD.AHA-, Bukti Pemesanan Resmi & Bukti Bayar',
    caption:
      'Setiap pemesanan menghasilkan nomor resmi ORD.AHA-<YYYYMMDD><8_HURUF_ACAK>, kartu "Bukti Hasil Pemesanan Resmi" + tombol Unduh PDF, serta mengirim email bukti ke pembeli dan notifikasi + lampiran bukti bayar ke admin@aha-mathlab.com dan poncow@aha-mathlab.com.',
    src: '/screenshots/01-katalog-checkout-ord-aha.svg',
    alt: 'Tangkapan layar checkout ORD.AHA- dan bukti pemesanan resmi PDF',
  },
  {
    id: 'produk-lisensi-excel-vba',
    number: 'Gambar 2',
    title: 'Tambah Lisensi Klien/Instansi, Siklus Tahun & Unduh Excel VBA',
    caption:
      'Form Tambah & Edit Lisensi memisahkan Nama Klien dan Asal Sekolah/Instansi serta menyediakan siklus kedaluwarsa per tahun (1–5 Tahun, Selamanya, stepper 1–20 tahun). Setelah lisensi dibuat maupun di menu Produk & Lisensi tersedia tombol langsung unduh Excel VBA (.xlsx/.bas/.vbs) per lab aktif.',
    src: '/screenshots/02-produk-lisensi-excel-vba.svg',
    alt: 'Tangkapan layar modal tambah lisensi dan unduh Excel VBA per lab aktif',
  },
  {
    id: 'manajemen-pesanan-dua-tahap',
    number: 'Gambar 3',
    title: 'Manajemen Pesanan — Konfirmasi Pesanan & Terbitkan Lisensi',
    caption:
      'Menu admin menyediakan 2 tombol terpisah: "Konfirmasi Pesanan" (status Pembayaran Valid + kirim pesan validasi ke pembeli) dan "Terbitkan Lisensi" (kode kustom/otomatis, siklus tahun, serta pembuat file Excel VBA yang otomatis terlampir ke email pembeli).',
    src: '/screenshots/03-manajemen-pesanan-dua-tahap.svg',
    alt: 'Tangkapan layar dua tombol konfirmasi pesanan dan penerbitan lisensi Excel VBA',
  },
  {
    id: 'pengaturan-modul-sub-sub',
    number: 'Gambar 4',
    title: 'Side Menu Pengaturan & Editor Modul & Sub-Sub Topik',
    caption:
      'Sidebar & drawer mobile kini memiliki grup menu "Pengaturan" yang merangkum sub-menu "Tampilan & Toko", "Modul & Sub-Sub" (dipindahkan agar mudah dijangkau), dan "Database".',
    src: '/screenshots/04-pengaturan-modul-sub-sub.svg',
    alt: 'Tangkapan layar side menu Pengaturan dan editor Modul & Sub-Sub',
  },
  {
    id: 'modul-lab-satu-tombol-aksi',
    number: 'Gambar 5',
    title: 'Menu Modul LAB — 1 Tombol Aksi Dropdown (Tanpa Suite 9 Lab Lama)',
    caption:
      'Tab arsip Suite 9 Lab Lama dihapus dan 5 tombol per baris di halaman Modul LAB dikonsolidasikan menjadi 1 tombol dropdown "Aksi ▾" (Download Excel .xlsx, Download VBA .bas, Generator .vbs, Lihat Kode VBA, dan Salin Kode VBA).',
    src: '/screenshots/05-modul-lab-satu-tombol-aksi.svg',
    alt: 'Tangkapan layar halaman Modul LAB dengan satu tombol dropdown Aksi',
  },
  {
    id: 'database-codegs-v210',
    number: 'Gambar 6',
    title: `Database 10 Tab & Google Apps Script (Code.gs v1.4.0 · App ${APP_VERSION})`,
    caption:
      `Skema 10 tab ${APP_VERSION} (+ tab ke-10 Histori_Penggunaan 9 kol, Lisensi 16 kol, Pembelian 30 kol, Log_Aktivitas biru langit terpisah dari Log Lisensi emerald, VBA auto-terap, & SpreadsheetApp.flush()) beserta Code.gs v1.4.0.`,
    src: '/screenshots/06-database-codegs-v210.svg',
    alt: `Tangkapan layar struktur 10 tab spreadsheet dan Code.gs v1.4.0`,
  },
  {
    id: 'excel-dashboard-gerbang-v26',
    number: 'Gambar 7',
    title: 'Dashboard Excel Hijau Emerald, 8 Warna Sheet & UserForm Anti-Terpotong',
    caption:
      'Berlaku untuk seluruh modul induk: Dashboard hijau selaras website, logo AHA MathLab offline, 8 variasi warna tab/tema Sub Judul, gambar sesuai topik, mode PENGGUNA LISENSI, serta UserForm frmGerbangAkses dengan tombol Perbesar (+) 125%.',
    src: '/screenshots/07-excel-dashboard-gerbang-v26.svg',
    alt: 'Tangkapan layar Dashboard Excel hijau emerald dan UserForm frmGerbangAkses',
  },
  {
    id: 'download-xlsm-kirim-instan-v26',
    number: 'Gambar 8',
    title: 'Download Langsung .XLSM & Pengiriman Instan Saat Konfirmasi Pembayaran',
    caption:
      'Tersedia tombol Download Excel (.xlsm) langsung di Modul LAB, Tambah Lisensi, Unduh Excel Lisensi, dan Manajemen Pesanan. Saat Konfirmasi Pesanan, opsi aktif default langsung menerbitkan lisensi & mengirim file .xlsm ke email pembeli.',
    src: '/screenshots/08-download-xlsm-kirim-instan-v26.svg',
    alt: 'Tangkapan layar tombol download langsung .xlsm dan pengiriman instan saat konfirmasi pembayaran',
  },
  {
    id: 'interactive-userform-admin-mode-v27',
    number: 'Gambar 9',
    title: 'UserForm Interaktif 2-Tab & Tombol Excel Mode Admin (.xlsm)',
    caption:
      'frmGerbangAkses kini sama & interaktif baik di tampilan awal maupun saat klik tombol sheet (tab Aktivasi Lisensi & Login Admin, tampilkan password, status inline, dan Zoom 100% <-> 125%). Tiap modul induk juga memiliki tombol "Excel Mode Admin (.xlsm)" tanpa password dengan VBA tetap aktif.',
    src: '/screenshots/09-interactive-userform-admin-mode-v27.svg',
    alt: 'Tangkapan layar UserForm interaktif 2-tab dan tombol Excel Mode Admin (.xlsm)',
  },
  {
    id: 'annual-cycle-codegs-v27',
    number: 'Gambar 10',
    title: 'Siklus Lisensi Tahunan, Password Admin Excel & Code.gs v1.4.0',
    caption:
      'Opsi masa berlaku di bawah 1 tahun (30/90/180 hari) dihapus — hanya tahunan (1–3 Tahun & Selamanya). Default Password Admin Excel adalah admin123456 dan dapat diubah di menu Pengaturan Umum, disertai auto-unblock makro di Generator Excel VBA serta penghitung pengunjung web real.',
    src: '/screenshots/10-annual-cycle-codegs-v27.svg',
    alt: 'Tangkapan layar siklus lisensi tahunan, password admin Excel, dan Code.gs v1.4.0',
  },
  {
    id: 'xlsm-userform-unblock-guide-v28',
    number: 'Gambar 11',
    title: 'UserForm Tertanam di .XLSM & Panduan Membuka Blokir Makro',
    caption:
      'Download Excel (.xlsm) langsung menyertakan MSForms UserForm interaktif 2-tab (judul "AHA MATH LAB - Gerbang Akses Interaktif", bukan UserForm1) serta tampilan 4 langkah membuka blokir makro dan tips Trusted Locations di seluruh file Excel hasil unduhan.',
    src: '/screenshots/11-xlsm-userform-unblock-guide-v28.svg',
    alt: 'Tangkapan layar UserForm interaktif tertanam di .xlsm dan panduan membuka blokir makro',
  },
  {
    id: 'prefix-hierarchy-pricing-chat-v28',
    number: 'Gambar 12',
    title: 'Prefix Hierarkis, Harga Per Modul, Kontak & Chat Pengunjung',
    caption:
      'Prefix kode lisensi kini 1 kesatuan (Modul Utama -> Modul Induk -> Sub Modul) dengan tombol Minimize per Modul Utama & sinkron ke Modul & Sub-Sub. Tersedia harga per modul induk, halaman Kontak terstruktur, fitur Chat Pengunjung <-> Admin AHA-MathLab, dan Database 9 Tab (Chat_Pesan).',
    src: '/screenshots/12-prefix-hierarchy-pricing-chat-v28.svg',
    alt: 'Tangkapan layar prefix hierarkis, harga per modul, kontak terstruktur, chat pengunjung, dan database 9 tab',
  },
  {
    id: 'compact-settings-topbar-v29',
    number: 'Gambar 13',
    title: 'Pengaturan Ringkas (3 Item), Ikon Status Header & Prefix Alfanumerik AHA',
    caption:
      'Grup menu Pengaturan disederhanakan menjadi 3 item (Tampilan & Toko, Modul & Prefix, Database) dengan tab horizontal di dalamnya. Status Google Sheets kini berupa tombol ikon ringkas di bar atas, Alamat Kantor dihapus dari Kontak, widget Chat Admin bisa ditutup (×) + tombol di footer, seluruh pengaturan & statistik pengunjung tersimpan di Google Sheets, dan prefix berformat AHA + 3 segmen alfanumerik (A–Z / 0–9).',
    src: '/screenshots/13-compact-settings-topbar-v29.svg',
    alt: 'Tangkapan layar menu Pengaturan 3 item, ikon status Google Sheets di header, prefix alfanumerik AHA, dan kontak tanpa alamat',
  },
  {
    id: 'custom-template-modern-gate-v210',
    number: 'Gambar 14',
    title: 'Template Otomatis, Upload Excel Kustom Lossless, Gerbang HTML5 Modern & VBA <64KB',
    caption:
      'Di Modul LAB → Upload Excel Anda & Terapkan VBA tersedia template .xlsx otomatis berisi Dashboard + sheet tiap sub-modul. Unggahan Excel interaktif diproses secara lossless OOXML (baris 1–21 hero header, baris 22+ hanya diberi bingkai BorderAround tanpa tertutup kotak putih), lengkap dengan tombol Hapus (Kembali Default). File .xlsm bebas error ActiveX TypeInfo berkat Popup Gerbang Akses HTML5 2-tab berlogo resmi AHA MathLab (tanpa petunjuk password default), modul VBA terpecah Mod_AHA_Sheet + Mod_AHA_Gate (<64 KB), serta penghapusan menu Test API.',
    src: '/screenshots/14-custom-template-modern-gate-v210.svg',
    alt: 'Tangkapan layar Upload Excel Kustom Lossless, Popup Gerbang Akses HTML5 Modern, Modul VBA <64KB, dan penghapusan Test API',
  },
  {
    id: 'security-renewal-promo-dashboard-v211',
    number: 'Gambar 15',
    title: 'Keamanan VBA Offline, Perpanjangan, Promo/Bundel, Riwayat Perangkat & Pengingat H-14',
    caption:
      'Fitur keamanan & perpanjangan: toleransi offline harian + signature anti-tamper & relock rumus saat Save, portal mandiri Perpanjang Masa Aktif, kode promo & paket bundel otomatis, modal Riwayat Perangkat, pengingat WA/Email H-14, dan menu Pengaturan Lanjutan.',
    src: '/screenshots/15-keamanan-perpanjangan-v211.svg',
    alt: 'Tangkapan layar Keamanan VBA, Perpanjangan Mandiri, Promo Bundel, Riwayat Perangkat, dan Pengingat H-14',
  },
  {
    id: 'chat-promo-rbac-v212',
    number: 'Gambar 16',
    title: 'Chat Mas AHA (admin), Pembuka Otomatis, Validator Promo/Bundel & Hak Akses Menyeluruh',
    caption:
      'Fitur Chat & Promo: Perbaikan sorotan sub-menu Tampilan & Toko vs Pengingat WA & Email, penghapusan tombol Install Aplikasi, perbaikan kontras teks & scroll widget Chat ("Mas AHA (admin)", kalimat pembuka otomatis, tombol "Sudahi Chat"), panel Uji Validasi Kode Promo & CRUD Paket Bundel, perluasan matriks hak akses, dan sinkronisasi Code.gs.',
    src: '/screenshots/16-chat-promo-rbac-v212.svg',
    alt: 'Tangkapan layar Chat Mas AHA (admin), Validator Promo & Bundel, Fix Sidebar, dan Hak Akses Menyeluruh',
  },
  {
    id: 'panduan-prefix-1hari-histori-v213',
    number: 'Gambar 17',
    title: 'Panduan Publik, Menu Terpisah, Validasi Prefix + 1 Hari & Log Lisensi (10 Tab)',
    caption:
      'Fitur Panduan & Log Lisensi: Menu terpisah Promo/Bundel & Metode Pembayaran, fix kontras input Chat + Hapus & Sudahi Chat dengan ucapan terima kasih, halaman Panduan pengunjung, validasi prefix kode lisensi modul Excel + aturan 1 hari kalender, halaman Log Lisensi (histori per kode lisensi + hapus tiap baris), dan sinkronisasi spreadsheet langsung.',
    src: '/screenshots/17-panduan-prefix-1hari-histori-v213.svg',
    alt: 'Tangkapan layar Panduan Pengunjung, Validasi Prefix Excel + 1 Hari, dan Log Lisensi per kode',
  },
  {
    id: 'menu-utuh-lihat-log-panduan-v214',
    number: 'Gambar 18',
    title: 'Menu Utuh, Lihat Log Selaras Log Lisensi, Hapus Tiap Baris & Sheet Modul/Prefix (v1.1.0)',
    caption:
      'Rilis v1.1.0: Judul menu sidebar/drawer/header tampil utuh (w-72), popup "Lihat Log" sama persis dengan halaman Log Lisensi, tombol "Hapus" tersedia di setiap baris log, sheet Excel hasil unduhan otomatis mengikuti Modul Induk, Sub-Sub Modul & Prefix, serta halaman Cara Pesan & Panduan terpadu.',
    src: '/screenshots/18-menu-utuh-lihat-log-panduan-v214.svg',
    alt: 'Tangkapan layar Menu Utuh, Lihat Log selaras Log Lisensi, Hapus per baris, Sheet Modul & Prefix, dan Code.gs v1.1.0',
  },
  {
    id: 'aksi-log-gabung-harga-promo-v120',
    number: 'Gambar 19',
    title: 'Tombol Aksi Portal Anti-Terpotong, Log Gabungan & Harga, Promo & Bundling (v1.2.0)',
    caption:
      'Rilis v1.2.0 (Code.gs v1.2.0): Seluruh tombol lisensi (Grid & Tabel) masuk ke 1 tombol dropdown "Aksi ▾" berbasis portal anti-terpotong, menu Log Lisensi dan Log Aktivitas digabung menjadi 1 halaman "Log Lisensi & Aktivitas", serta pengaturan Harga dipindahkan ke menu "Harga, Promo & Bundling".',
    src: '/screenshots/19-aksi-log-gabung-harga-promo-v120.svg',
    alt: 'Tangkapan layar tombol Aksi portal anti-terpotong, halaman gabungan Log Lisensi & Aktivitas, dan menu Harga, Promo & Bundling (v1.2.0)',
  },
  {
    id: 'email-tabel-clean-url-refleksi-v130',
    number: 'Gambar 20',
    title: `Email HTML Bertabel, Clean URL, Konfirmasi 1 Tombol & Refleksi Fungsi (${APP_VERSION})`,
    caption:
      'Rilis v1.3.0 (Code.gs v1.3.0): Email HTML bermerek dengan tabel rapi, tombol "Konfirmasi & Terbitkan Lisensi" (tanpa Draft Email Manual), Clean URL (/beranda–/pesan), modul "Pencerminan / Refleksi Fungsi", Cek Kode Promo & Paket Bundling di Harga, identitas chat sebelum sambutan, Versi + ikon Pull/Push di header Admin, tombol "Aksi ▾" Pengguna, judul Pengaturan seragam, dan RBAC diperluas.',
    src: '/screenshots/20-rilis-v130.svg',
    alt: 'Tangkapan layar pembaruan AHA MATH LAB v1.3.0 dan Code.gs v1.3.0',
  },
  {
    id: 'rilis-v140',
    number: 'Gambar 21',
    title: 'Rilis v1.4.0 & Code.gs v1.4.0 — Dark Mode Pesanan, Sidebar Utuh, VBA Auto-Terap & 2 Tabel Log',
    caption:
      'Rilis v1.4.0 (Code.gs v1.4.0): warna status pesanan tegas di mode gelap, seluruh side menu langsung terbuka sejak awal, tombol Generate Code VBA otomatis menerapkan kode ke Excel (.xlsm/.vbs) yang diunduh & dikirim, tombol Mode Admin lebih ringkas (hanya Mode User & Kunci) dengan dialog InfoModeAktif pada lencana Mode Admin (Akses Penuh), serta 2 tabel Log Lisensi (hijau) & Log Aktivitas (biru) tampil terpisah.',
    src: '/screenshots/21-rilis-v140.svg',
    alt: 'Tangkapan layar pembaruan AHA MATH LAB v1.4.0 dan Code.gs v1.4.0',
  },
  {
    id: 'rilis-v150',
    number: 'Gambar 22',
    title: 'Rilis v1.5.0 & Code.gs v1.5.0 — Aktivasi Manual Excel, Ganti Lisensi Aktif & Anti-Duplikat',
    caption:
      'Rilis v1.5.0 (Code.gs v1.5.0): pembeli wajib memasukkan kode lisensi sendiri di Excel (.xlsm/.vbs), perbaikan tombol Ganti Lisensi & Mode Admin (buka proteksi struktur workbook sebelum membuka Gerbang_Akses), pencegahan duplikasi kode lisensi (guard klik-ganda & LockService idempoten), penamaan netral Server Resmi, serta penghapusan fitur Tambah Slot Perangkat.',
    src: '/screenshots/22-rilis-v150.svg',
    alt: 'Tangkapan layar pembaruan AHA MATH LAB v1.5.0 dan Code.gs v1.5.0',
  },
  {
    id: 'rilis-v160',
    number: 'Gambar 23',
    title: 'Rilis v1.6.0 & Code.gs v1.6.0 — Portal Unduh Ulang, Backup Manual & Panel Kesehatan',
    caption:
      'Rilis v1.6.0 (Code.gs v1.6.0): Portal Pembeli Unduh Ulang Modul (/unduh) dengan verifikasi ganda Kode Lisensi + Email pembeli, tombol Backup Sekarang manual Google Sheets ke Google Drive, Panel Kesehatan Sistem & sinkronisasi versi Code.gs, penyimpanan file modul permanen di luar public_html, sheet Panduan_Unblock, serta kolom password admin bertopeng (****).',
    src: '/screenshots/23-rilis-v160.svg',
    alt: 'Tangkapan layar pembaruan AHA MATH LAB v1.6.0 dan Code.gs v1.6.0',
  },
  {
    id: 'rilis-v170',
    number: 'Gambar 24',
    title: 'Rilis v1.7.0 & Code.gs v1.7.0 — Log Unduh Ulang, Rate Limit & Excel VBA v1.7.0',
    caption:
      'Rilis v1.7.0 (Code.gs v1.7.0): pencatatan log unduh ulang bertopeng email ke Log_Aktivitas (Device_ID = PORTAL-UNDUH), pembatasan percobaan gagal otomatis (default 5x / 15 menit) dengan hitung mundur di Portal Unduh Ulang, unduh otomatis .xlsm pasca-verifikasi ganda, menu mandiri Pengaturan → Portal Unduh Ulang dengan tabel Riwayat Unduh Ulang Terbaru, 6 flag Pengaturan baru di Google Sheets 10 tab, serta generator Excel VBA (.xlsm/.vbs) v1.7.0.',
    src: '/screenshots/24-rilis-v170.svg',
    alt: 'Tangkapan layar pembaruan AHA MATH LAB v1.7.0 dan Code.gs v1.7.0',
  },
  {
    id: 'rilis-v180',
    number: 'Gambar 25',
    title: `Rilis ${APP_VERSION} & Code.gs v1.8.0 — Popup Gagal Kirim Email, Link Server Resmi & Excel VBA v1.8.0`,
    caption:
      `Rilis ${APP_VERSION} (Code.gs v1.8.0): popup peringatan otomatis bila pengiriman email konfirmasi pembayaran beserta file dan link download gagal (lengkap tombol Salin Pesan Manual, Kirim via WA, dan Kirim Ulang Email), penghapusan tab cari berdasarkan pesanan di Portal Unduh Ulang (/unduh), penyimpanan & tampilan multi-sumber Link Unduh dari Server Resmi + Cadangan Google Drive, 4 flag Pengaturan baru di Google Sheets 10 tab, serta generator Excel VBA (.xlsm/.vbs) v1.8.0.`,
    src: '/screenshots/25-rilis-v180.svg',
    alt: `Tangkapan layar pembaruan AHA MATH LAB ${APP_VERSION} dan Code.gs v1.8.0`,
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
              Panduan visual {APP_VERSION}: Popup Gagal Kirim Email Konfirmasi, Portal Unduh Ulang dengan Link Server Resmi (tanpa cari order), Excel VBA v1.8.0, serta Database 10 tab &amp; Code.gs v1.8.0.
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
                className="cursor-pointer overflow-hidden rounded-lg border border-emerald-200 bg-white transition-transform duration-150 hover:scale-[1.01] dark:border-emerald-800"
              >
                <img
                  src={shot.src}
                  alt={shot.alt}
                  loading="lazy"
                  className="aspect-video w-full object-cover"
                />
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
          <div className="w-full max-w-4xl overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-2xl dark:border-emerald-800 dark:bg-[#062117]">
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
            <div className="bg-[#F2F7F4] p-4 dark:bg-[#031A12]">
              <img
                src={zoomed.src}
                alt={zoomed.alt}
                className="aspect-video w-full rounded-xl border border-emerald-200 bg-white object-contain dark:border-emerald-800"
              />
            </div>
            <div className="border-t border-emerald-100 px-5 py-3 text-xs text-slate-600 dark:border-emerald-900/70 dark:text-slate-300">
              {zoomed.caption}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
