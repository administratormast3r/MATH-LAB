import React, { useState } from 'react';
import {
  Camera,
  Check,
  Database,
  FileCode2,
  FileSpreadsheet,
  KeyRound,
  Lock,
  Maximize2,
  Palette,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { APP_VERSION } from '../data/versionHistory';
import { DEFAULT_SHOWCASE_IMAGE_URL } from '../services/siteConfig';

interface ScreenshotItem {
  id: string;
  number: string;
  title: string;
  caption: string;
  renderPreview: (large?: boolean) => React.ReactNode;
}

const SCREENSHOTS: ScreenshotItem[] = [
  {
    id: 'storefront',
    number: 'Gambar 1',
    title: 'Halaman Utama, Foto Baru, Slogan & Footer Info',
    caption:
      'Storefront publik AHA MATH LAB dengan foto dashboard terbaru, logo transparan, slogan "Where Math Comes Alive", tautan Profil/Kontak/Privasi/Ketentuan aktif, serta copyright bersih tanpa email.',
    renderPreview: (large) => (
      <div
        className={`overflow-hidden rounded-lg border border-emerald-200 bg-[#F2F7F4] text-slate-900 ${
          large ? 'text-xs' : 'text-[10px]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-emerald-200 bg-white px-3 py-2">
          <div className="flex items-center gap-1.5">
            <img
              src="/assets/aha-mathlab-logo.png"
              alt="AHA MATH LAB"
              className="h-4 w-auto object-contain"
            />
            <span className="text-[8px] font-semibold text-emerald-800">Where Math Comes Alive</span>
          </div>
          <span className="rounded bg-[#064E3B] px-2 py-0.5 text-[8px] font-semibold text-white">
            Pesan Lisensi
          </span>
        </div>
        <div className="grid grid-cols-12 gap-2 p-2.5">
          <div className="col-span-6 space-y-1">
            <p className="text-[8.5px] font-bold text-emerald-900">
              Media Pembelajaran Matematika Interaktif
            </p>
            <p className="text-[8px] leading-snug text-slate-600">
              Masukkan data, coba kemungkinan, amati perubahan, dan temukan konsepnya.
            </p>
            <div className="flex flex-wrap gap-1 pt-0.5 text-[7.5px] font-semibold">
              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-900">
                Rp 100.000/modul/thn
              </span>
            </div>
          </div>
          <div className="col-span-6 overflow-hidden rounded border border-emerald-200 bg-slate-900">
            <img
              src={DEFAULT_SHOWCASE_IMAGE_URL}
              alt="Hero AHA MATH LAB"
              className="h-16 w-full object-cover"
            />
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-emerald-100 bg-white px-2.5 py-1 text-[7px] text-slate-500">
          <span>© 2026 AHA MATH LAB · Where Math Comes Alive ·</span>
          <span className="font-semibold text-emerald-800">Profil · Kontak · Privasi · Ketentuan</span>
        </div>
      </div>
    ),
  },
  {
    id: 'catalog-modern',
    number: 'Gambar 2',
    title: 'Katalog Modern & Watermark Kontras (Tanpa Prefix)',
    caption:
      'Desain katalog modern 4 lab tanpa membocorkan kode/prefix lisensi ke publik. Modul belum rilis memakai warna oranye/amber kontras agar "Dalam Proses Pengembangan" jelas terlihat.',
    renderPreview: (large) => (
      <div
        className={`overflow-hidden rounded-lg border border-emerald-200 bg-white text-slate-900 ${
          large ? 'text-xs' : 'text-[10px]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-emerald-100 bg-[#064E3B] px-3 py-2 text-white">
          <span className="font-bold">Katalog Modul yang Tersedia</span>
          <span className="rounded bg-emerald-800 px-1.5 py-0.5 text-[8px] font-semibold text-emerald-100">
            4 Lab Utama
          </span>
        </div>
        <div className="space-y-2 p-2.5">
          <div className="grid grid-cols-4 gap-1 text-[7.5px] font-bold">
            <span className="rounded bg-[#064E3B] px-1 py-1 text-center text-white">GEO LAB</span>
            <span className="rounded border border-amber-400 bg-amber-100 px-1 py-1 text-center text-amber-900">
              MATRIX
            </span>
            <span className="rounded border border-amber-400 bg-amber-100 px-1 py-1 text-center text-amber-900">
              STAT
            </span>
            <span className="rounded border border-amber-400 bg-amber-100 px-1 py-1 text-center text-amber-900">
              QUIZ
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[8px]">
            <div className="rounded-lg border border-emerald-500 bg-emerald-50 p-1.5">
              <p className="font-bold text-emerald-950">Transformasi Fungsi</p>
              <p className="text-[7px] text-emerald-800">Sumbu X, Y, x=h, y=k · Siap</p>
            </div>
            <div className="rounded-lg border border-emerald-500 bg-emerald-50 p-1.5">
              <p className="font-bold text-emerald-950">Rotasi Fungsi</p>
              <p className="text-[7px] text-emerald-800">0°, 90°, 180°, 270°, -90°</p>
            </div>
            <div className="col-span-2 rounded-lg border border-amber-400 bg-amber-50 p-1.5 text-center font-bold text-amber-900">
              Fungsi Kuadrat · Plane · Solid — Dalam Proses Pengembangan
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'active-sellable-labs',
    number: 'Gambar 3',
    title: 'Modul LAB Aktif (Hanya Sub-Menu yang Dijual)',
    caption:
      'Pada Tambah/Edit Lisensi, Bulk Import, kartu/tabel, dan filter dashboard, pilihan "Modul LAB Aktif (2/2)" kini hanya menampilkan sub-menu siap jual (Transformasi Fungsi & Rotasi Fungsi) tanpa modul dalam proses pengembangan.',
    renderPreview: (large) => (
      <div
        className={`overflow-hidden rounded-lg border border-emerald-200 bg-white text-slate-900 ${
          large ? 'text-xs' : 'text-[10px]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-emerald-100 bg-slate-50 px-3 py-2">
          <span className="font-bold text-slate-800">Modul LAB Aktif (2/2)</span>
          <div className="flex gap-1 text-[7.5px] font-semibold">
            <span className="rounded border border-emerald-300 bg-white px-1.5 py-0.5 text-emerald-900">
              Semua (2)
            </span>
            <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-slate-500">
              Kosongkan
            </span>
          </div>
        </div>
        <div className="space-y-2 p-2.5">
          <div className="grid grid-cols-2 gap-1.5 text-[8px]">
            <div className="flex items-center justify-between rounded-lg border border-emerald-400 bg-emerald-50 p-1.5">
              <div>
                <p className="text-[6.5px] font-semibold uppercase text-emerald-800">
                  GEO LAB · Function Lab
                </p>
                <p className="font-bold text-emerald-950">Transformasi Fungsi</p>
              </div>
              <Check className="h-3 w-3 shrink-0 text-emerald-700" />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-emerald-400 bg-emerald-50 p-1.5">
              <div>
                <p className="text-[6.5px] font-semibold uppercase text-emerald-800">
                  GEO LAB · Function Lab
                </p>
                <p className="font-bold text-emerald-950">Rotasi Fungsi</p>
              </div>
              <Check className="h-3 w-3 shrink-0 text-emerald-700" />
            </div>
          </div>
          <p className="rounded border border-dashed border-slate-200 bg-slate-50 px-2 py-1 text-[7px] text-slate-500">
            Modul &quot;Dalam Proses Pengembangan&quot; disembunyikan otomatis &amp; tersimpan di kolom Kode_Modul (multi-kode).
          </p>
        </div>
      </div>
    ),
  },
  {
    id: 'custom-license',
    number: 'Gambar 4',
    title: 'Lisensi Kustom Rahasia Admin & Kirim File Modul',
    caption:
      'Hanya Admin yang melihat & mengatur prefix lisensi. Tersedia mode Auto Prefix maupun Kode Kustom Bebas saat menerbitkan lisensi dan kolom link file modul saat konfirmasi pesanan.',
    renderPreview: (large) => (
      <div
        className={`overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-900 ${
          large ? 'text-xs' : 'text-[10px]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2">
          <span className="flex items-center gap-1.5 font-bold">
            <KeyRound className="h-3.5 w-3.5 text-emerald-800" />
            Konfirmasi Pesanan &amp; Lisensi Kustom
          </span>
          <span className="rounded border border-amber-400 bg-amber-100 px-1.5 py-0.5 text-[7.5px] font-bold text-amber-900">
            Admin Only
          </span>
        </div>
        <div className="space-y-1.5 p-2.5 text-[8.5px]">
          <div className="grid grid-cols-2 gap-1.5 rounded bg-emerald-50 p-1 font-semibold">
            <span className="rounded bg-white py-0.5 text-center text-emerald-900 shadow-xs">
              Auto Prefix Admin
            </span>
            <span className="py-0.5 text-center text-slate-500">Kode Kustom Bebas</span>
          </div>
          <div className="rounded border border-emerald-200 bg-[#F2F7F4] px-2 py-1 font-mono font-bold text-emerald-950">
            [PREFIX-ADMIN]-9F2K-88Q1
          </div>
          <div className="rounded border border-slate-200 px-2 py-1 text-[8px] text-slate-600">
            Link File Modul: https://drive.google.com/...
          </div>
          <p className="text-[7.5px] text-slate-500">
            Email pembeli menerima kode (maks. 2 perangkat) + file modul.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: 'settings-full',
    number: 'Gambar 5',
    title: 'Pengaturan Tampilan Lengkap & Hak Akses Baru',
    caption:
      'Menu Tampilan & Toko mengatur Modul & Sub-Sub, pilihan tampil multi-metode pembayaran (BCA/Mandiri/BRI/BNI/QRIS/E-Wallet), 5 halaman info (Tentang, Profil, Kontak, Privasi, Ketentuan), prefix rahasia, & 3 izin role baru.',
    renderPreview: (large) => (
      <div
        className={`overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-900 ${
          large ? 'text-xs' : 'text-[10px]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2">
          <span className="flex items-center gap-1.5 font-bold">
            <Palette className="h-3.5 w-3.5 text-emerald-800" />
            Tampilan, Modul &amp; Sub-Sub + Hak Akses
          </span>
        </div>
        <div className="space-y-2 p-2.5 text-[8px]">
          <div className="flex flex-wrap gap-1 font-semibold">
            {['Umum', 'Media', 'Modul & Sub-Sub', 'Cara Bayar', '5 Info', 'Prefix'].map((t) => (
              <span
                key={t}
                className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-emerald-900"
              >
                {t}
              </span>
            ))}
          </div>
          <div className="rounded border border-emerald-200 bg-emerald-50/60 p-1.5 text-[7.5px]">
            <p className="font-bold text-emerald-950">Metode Pembayaran (Tampil di Toko)</p>
            <p className="font-mono text-emerald-900">
              [✓] Bank BCA &nbsp; [ ] Mandiri &nbsp; [ ] QRIS &nbsp; [ ] DANA
            </p>
          </div>
          <div className="rounded border border-slate-200 bg-slate-50 p-2 font-mono text-[7px]">
            <div className="flex justify-between">
              <span className="flex items-center gap-1 font-sans font-semibold">
                <SlidersHorizontal className="h-3 w-3" /> can_manage_catalog
              </span>
              <span>SA [✓] | Admin [ ]</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="font-sans font-semibold">can_manage_payments</span>
              <span>SA [✓] | Admin [ ]</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="font-sans font-semibold">can_manage_info_pages</span>
              <span>SA [✓] | Admin [ ]</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="font-sans font-semibold">can_manage_prefixes</span>
              <span>SA [✓] | Admin [ ]</span>
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'sheets-vba',
    number: 'Gambar 6',
    title: 'Menu Modul Lab — Download Sheet Satuan + VBA',
    caption:
      'Unduh hanya sheet satuan (.xlsx) dari tiap sub-sub-menu dengan nama kanonik AHA_GEO-LAB_FUNC_TRANSFORMASI-FUNGSI, siap diisi konten matematika, berpasangan VBA (.bas) & builder (.vbs).',
    renderPreview: (large) => (
      <div
        className={`overflow-hidden rounded-lg border border-emerald-200 bg-white text-slate-900 ${
          large ? 'text-xs' : 'text-[10px]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-emerald-100 bg-[#064E3B] px-3 py-2 text-white">
          <span className="flex items-center gap-1.5 font-bold">
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Katalog 4 Lab (Sheet + VBA)
          </span>
          <Lock className="h-3 w-3 text-emerald-200" />
        </div>
        <div className="space-y-1.5 p-2.5 text-[7.5px]">
          <div className="rounded border border-emerald-300 bg-emerald-50 p-1.5">
            <p className="font-mono font-bold text-emerald-950">
              AHA_GEO-LAB_FUNC_TRANSFORMASI-FUNGSI
            </p>
            <div className="mt-1 flex gap-1 font-semibold">
              <span className="rounded bg-[#064E3B] px-1.5 py-0.5 text-white">.xlsx</span>
              <span className="rounded border border-emerald-400 bg-white px-1.5 py-0.5 text-emerald-900">
                .bas
              </span>
              <span className="rounded border border-teal-400 bg-teal-50 px-1.5 py-0.5 text-teal-900">
                .vbs
              </span>
            </div>
          </div>
          <div className="rounded border border-emerald-200 bg-white p-1.5">
            <p className="font-mono font-bold text-slate-800">
              AHA_GEO-LAB_FUNC_ROTASI-FUNGSI_90DEG
            </p>
            <p className="text-[7px] text-slate-500">Tab Excel aman &le; 31 kar. + AHA_LIC_CTRL</p>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'database-v23',
    number: 'Gambar 7',
    title: `Database 8 Tab & Google Script (Code.gs ${APP_VERSION})`,
    caption:
      'Skema 8 tab v2.3.0: Lisensi (11 kol + multi Kode_Modul), Pembelian (25 kol), Log_Aktivitas, Admin, Pengaturan, Referensi_Kode_Modul (9 kol), Prefix_Lisensi, dan Metode_Pembayaran.',
    renderPreview: (large) => (
      <div
        className={`overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-900 ${
          large ? 'text-xs' : 'text-[10px]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2">
          <span className="flex items-center gap-1.5 font-bold">
            <Database className="h-3.5 w-3.5 text-emerald-800" />
            Database 8 Tab &amp; Code.gs ({APP_VERSION})
          </span>
        </div>
        <div className="space-y-2 p-2.5">
          <div className="flex flex-wrap gap-1 font-mono text-[7px]">
            {[
              'Lisensi(11)',
              'Pembelian(25)',
              'Log',
              'Admin',
              'Pengaturan',
              'Referensi(9)',
              'Prefix_Lisensi',
              'Metode_Pembayaran',
            ].map((t) => (
              <span
                key={t}
                className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-900"
              >
                {t}
              </span>
            ))}
          </div>
          <div className="rounded bg-[#031A12] p-2 font-mono text-[7.5px] text-emerald-300">
            <div className="flex items-center gap-1 font-bold text-white">
              <FileCode2 className="h-3 w-3 text-emerald-400" />
              <span>SCRIPT_VERSION = &apos;2.3.0&apos;</span>
            </div>
            <p className="mt-1">Tab 8: Metode_Pembayaran (BCA aktif default)</p>
            <p>Info Pages: tentang,profil,kontak,privasi,ketentuan</p>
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
              Panduan visual terbaru {APP_VERSION}: Editor Modul &amp; Sub-Sub, multi metode pembayaran (toggle tampil), 5 halaman info (Tentang/Profil/Kontak/Privasi/Ketentuan), 3 hak akses baru, Modul LAB Aktif, serta Database 8 tab &amp; Code.gs {APP_VERSION}.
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
