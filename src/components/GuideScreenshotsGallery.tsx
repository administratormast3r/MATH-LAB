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
    id: 'database-codegs-v26',
    number: 'Gambar 6',
    title: `Database 8 Tab & Google Apps Script (Code.gs ${APP_VERSION})`,
    caption:
      'Skema 8 tab v2.6 beserta Code.gs v2.6.0 dengan kunci pengaturan vba_module_version, direct_xlsm_enabled, userform_resizable, pengembalian attachments_names, uji email MailApp/GmailApp, dan lampiran .xlsm otomatis pada confirm_order.',
    src: '/screenshots/06-database-codegs-v26.svg',
    alt: 'Tangkapan layar struktur 8 tab spreadsheet dan Code.gs v2.6.0',
  },
  {
    id: 'excel-dashboard-gerbang-v26',
    number: 'Gambar 7',
    title: 'Dashboard Excel Hijau Emerald, 8 Warna Sheet & UserForm Anti-Terpotong',
    caption:
      'Berlaku untuk seluruh modul induk: Dashboard hijau selaras website, logo AHA MathLab offline, 8 variasi warna tab/tema Sub Judul, gambar sesuai topik, mode PENGGUNA LISENSI, serta UserForm frmGerbangAkses 472×378 pt dengan tombol Perbesar (+) 125%.',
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
              Panduan visual terbaru {APP_VERSION}: Format ORD.AHA-, Tambah Lisensi &amp; unduh langsung .xlsm, Konfirmasi Pesanan 1-klik kirim .xlsm ke pembeli, Dashboard Excel hijau emerald + 8 warna sheet, UserForm frmGerbangAkses anti-terpotong + Perbesar (+), serta Database 8 tab &amp; Code.gs {APP_VERSION}.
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
