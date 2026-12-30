import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  CreditCard,
  FileSpreadsheet,
  FolderTree,
  Home,
  KeyRound,
  Mail,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Wifi,
  X,
  ZoomIn,
} from 'lucide-react';

interface OrderStepItem {
  title: string;
  description: string;
}

interface PaymentMethodSummary {
  id: string;
  tipe?: string;
  nomorTujuan: string;
  atasNama: string;
  instruksi?: string;
  enabled?: boolean;
}

interface VisitorGuideTabProps {
  brandName: string;
  adminEmail: string;
  accentColor: string;
  orderingTitle?: string;
  orderingSubtitle?: string;
  orderSteps?: OrderStepItem[];
  enabledPaymentMethods?: PaymentMethodSummary[];
  showPricingSection?: boolean;
  onBackHome: () => void;
  onOpenPurchase: () => void;
  onOpenStatus?: () => void;
  onOpenPricing?: () => void;
  onOpenModules?: () => void;
  onOpenChat: () => void;
}

interface VisitorGuideShot {
  id: string;
  title: string;
  caption: string;
  src: string;
}

const DEFAULT_ORDER_STEPS: OrderStepItem[] = [
  {
    title: '1. Pilih Modul yang Dibutuhkan',
    description:
      'Buka halaman Katalog atau Informasi Semua Modul, lalu pilih modul satuan atau paket bundel yang paling sesuai untuk kebutuhan belajar Anda.',
  },
  {
    title: '2. Isi Formulir Pesan & Catat Nomor Order',
    description:
      'Klik tombol Pesan Modul Sekarang, isi data pembeli, masukkan kode promo jika ada, lalu simpan nomor pesanan ORD.AHA Anda.',
  },
  {
    title: '3. Transfer & Unggah Bukti Bayar',
    description:
      'Transfer sesuai nominal tagihan ke rekening atau e-wallet resmi di bawah ini, lalu unggah bukti bayar lewat menu Cek Pesanan.',
  },
  {
    title: '4. Terima Lisensi & Aktifkan Secara Manual di Excel',
    description:
      'Setelah dikonfirmasi admin, Anda menerima email berisi kode lisensi dan file Excel (.xlsm). Buka file Excel, klik Enable Content, lalu masukkan kode lisensi Anda sendiri pada Gerbang Akses.',
  },
];

const VISITOR_SCREENSHOTS: VisitorGuideShot[] = [
  {
    id: 'katalog',
    title: '1. Pilih Modul, Promo Bundel & Buat Pesanan (ORD.AHA)',
    caption:
      'Pilih modul yang diinginkan, gunakan kode promo atau diskon bundel otomatis, lalu kirim pesanan untuk mendapatkan nomor ORD.AHA.',
    src: '/screenshots/01-katalog-checkout-ord-aha.svg',
  },
  {
    id: 'unblock',
    title: '2. Buka Blokir Makro Excel (.xlsm) & Masukkan Lisensi Sendiri',
    caption:
      'Tutup Excel, klik kanan file .xlsm -> Properties -> centang Unblock -> OK. Setelah dibuka, klik Enable Content, lalu ketik/tempel kode lisensi dari email pada Gerbang Akses.',
    src: '/screenshots/11-xlsm-userform-unblock-guide-v28.svg',
  },
  {
    id: 'validasi-harian',
    title: '3. Aturan 1 Hari Online & Kecocokan Kode Lisensi',
    caption:
      'Satu kode lisensi hanya cocok dengan file Excel modul pasangannya. Cukup online 1 kali per hari; tombol Ganti Lisensi tersedia di Dashboard untuk berpindah kode.',
    src: '/screenshots/17-panduan-prefix-1hari-histori-v213.svg',
  },
  {
    id: 'perpanjangan',
    title: '4. Perpanjang Masa Aktif Mandiri',
    caption:
      'Buka menu Cek Pesanan lalu masukkan kode lisensi Anda untuk memperpanjang masa aktif (1-3 tahun) dengan mudah.',
    src: '/screenshots/15-keamanan-perpanjangan-v211.svg',
  },
  {
    id: 'chat',
    title: '5. Tanya Langsung ke Mas AHA (admin)',
    caption:
      'Masih bingung memilih modul atau terkendala aktivasi Excel? Hubungi Mas AHA lewat tombol chat di pojok bawah halaman.',
    src: '/screenshots/16-chat-promo-rbac-v212.svg',
  },
  {
    id: 'v150',
    title: '6. Ringkasan Pembaruan v1.5.0 (Code.gs v1.5.0)',
    caption:
      'Aktivasi lisensi manual di Excel pembeli, perbaikan tombol Ganti Lisensi, pencegahan duplikasi lisensi, penamaan netral Server Resmi, dan penghapusan opsi tambah slot.',
    src: '/screenshots/22-rilis-v150.svg',
  },
  {
    id: 'v160',
    title: '7. Portal Unduh Ulang & Pembaruan v1.6.0',
    caption:
      'Portal Unduh Ulang Modul (/unduh) dengan verifikasi Kode Lisensi + Email pembeli, sheet Panduan_Unblock di Excel, password admin bertopeng (****), serta pembaruan Code.gs v1.6.0.',
    src: '/screenshots/23-rilis-v160.svg',
  },
  {
    id: 'v170',
    title: '8. Keamanan Portal Unduh Ulang & Pembaruan v1.7.0',
    caption:
      'File modul disembunyikan sampai Kode Lisensi & Email lolos verifikasi, unduh otomatis Excel VBA (.xlsm) v1.7.0, pembatasan percobaan gagal otomatis (default 5x / 15 menit), serta pencatatan log unduh ulang bertopeng email (Code.gs v1.7.0).',
    src: '/screenshots/24-rilis-v170.svg',
  },
  {
    id: 'v180',
    title: '9. Pembaruan v1.8.0: Link Server Resmi & Popup Gagal Kirim',
    caption:
      'Portal Unduh Ulang (/unduh) fokus pada Kode Lisensi & Email tanpa tab cari pesanan, menampilkan Link Unduh dari Server Resmi + Cadangan Google Drive, dilengkapi popup peringatan gagal kirim email konfirmasi pembayaran beserta aksi Salin Pesan, WhatsApp, dan Kirim Ulang (Code.gs v1.8.0 & Excel VBA v1.8.0).',
    src: '/screenshots/25-rilis-v180.svg',
  },
];

export const VisitorGuideTab: React.FC<VisitorGuideTabProps> = ({
  brandName,
  adminEmail,
  accentColor,
  orderingTitle,
  orderingSubtitle,
  orderSteps,
  enabledPaymentMethods = [],
  showPricingSection = false,
  onBackHome,
  onOpenPurchase,
  onOpenStatus,
  onOpenPricing,
  onOpenModules,
  onOpenChat,
}) => {
  const [zoomShot, setZoomShot] = useState<VisitorGuideShot | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const stepsToRender =
    orderSteps && orderSteps.length > 0 ? orderSteps : DEFAULT_ORDER_STEPS;

  const handleCopyAccount = (id: string, value: string) => {
    const clean = String(value || '').trim();
    if (!clean) return;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      void navigator.clipboard.writeText(clean).catch(() => {});
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1800);
  };

  const stepIcons = [ShoppingBag, ClipboardList, CreditCard, KeyRound];

  return (
    <main className="flex-1">
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Kepala Halaman */}
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#064E3B] hover:underline dark:text-emerald-300"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Kembali ke Beranda</span>
            </button>
            <div className="mt-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              <BookOpen className="h-4 w-4" />
              <span>Cara Pesan &amp; Panduan Penggunaan</span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              {orderingTitle || `Cara Pesan & Panduan Pakai ${brandName}`}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-emerald-100/80">
              {orderingSubtitle ||
                'Ikuti panduan singkat ini dari memilih modul, cara bayar resmi, sampai cara membuka file Excel (.xlsm) di komputer Anda.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenPurchase}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white shadow-sm hover:opacity-90"
              style={{ backgroundColor: accentColor }}
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Pesan Modul Sekarang</span>
            </button>
            {onOpenStatus && (
              <button
                type="button"
                onClick={onOpenStatus}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-100 dark:hover:bg-emerald-900/50"
              >
                <KeyRound className="h-4 w-4" />
                <span>Cek Pesanan / Perpanjang</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenChat}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50/70 px-4 text-xs font-semibold text-[#064E3B] hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Tanya Mas AHA</span>
            </button>
          </div>
        </div>

        {/* Bagian 1: 4 Langkah Mudah Pesan sampai Pakai + Pembayaran Resmi */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-emerald-950/10 bg-white/95 p-5 shadow-xs sm:p-6 lg:col-span-7 dark:border-emerald-800/70 dark:bg-[#062117]/95">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900 sm:text-lg dark:text-white">
                  Alur Pemesanan Mudah ({stepsToRender.length} Langkah)
                </h2>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-emerald-200/75">
                  Dari memilih modul sampai lisensi siap digunakan di komputer Anda.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {onOpenModules && (
                  <button
                    type="button"
                    onClick={onOpenModules}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-200"
                  >
                    <FolderTree className="h-3.5 w-3.5" />
                    <span>Lihat Modul</span>
                  </button>
                )}
                {showPricingSection && onOpenPricing && (
                  <button
                    type="button"
                    onClick={onOpenPricing}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-[#064E3B] hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200"
                  >
                    <Tag className="h-3.5 w-3.5" />
                    <span>Simulasi Harga</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              {stepsToRender.map((item, idx) => {
                const Icon = stepIcons[idx % stepIcons.length];
                return (
                  <div
                    key={`${item.title}-${idx}`}
                    className="rounded-xl border border-emerald-950/10 bg-slate-50/70 p-4 dark:border-emerald-800/60 dark:bg-[#031A12]/80"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                        style={{ backgroundColor: accentColor }}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <h3 className="text-xs font-bold leading-snug text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-emerald-100/80">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border-2 border-[#064E3B]/25 bg-white p-5 shadow-xs sm:p-6 lg:col-span-5 dark:border-emerald-700/70 dark:bg-[#062117]">
            <div className="flex items-center gap-2 text-[#064E3B] dark:text-emerald-300">
              <CreditCard className="h-5 w-5" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Metode Pembayaran Resmi
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-emerald-200/75">
              Hanya lakukan pembayaran ke rekening atau e-wallet resmi berikut ini.
            </p>

            <div className="mt-3.5 space-y-2.5">
              {enabledPaymentMethods.length > 0 ? (
                enabledPaymentMethods.map((pm) => {
                  const isCopied = copiedId === pm.id;
                  return (
                    <div
                      key={pm.id}
                      className="rounded-xl border border-emerald-200 bg-emerald-50/75 p-4 dark:border-emerald-800 dark:bg-emerald-950/60"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#064E3B] dark:text-emerald-300">
                          {pm.id}
                        </p>
                        {pm.tipe && (
                          <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold text-[#064E3B] dark:bg-emerald-900 dark:text-emerald-200">
                            {pm.tipe}
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <p className="font-mono text-lg font-extrabold tracking-wide text-slate-900 sm:text-xl dark:text-white">
                          {pm.nomorTujuan || '-'}
                        </p>
                        {pm.nomorTujuan && (
                          <button
                            type="button"
                            onClick={() => handleCopyAccount(pm.id, pm.nomorTujuan)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#064E3B] hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-900/70 dark:text-emerald-100"
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3 w-3" />
                                <span>Disalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Salin</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-emerald-100">
                        a/n {pm.atasNama}
                      </p>
                      {pm.instruksi && (
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-emerald-200/75">
                          {pm.instruksi}
                        </p>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-100/80">
                  Metode pembayaran resmi akan tampil otomatis saat Anda membuat pesanan.
                </div>
              )}
            </div>

            <p className="mt-3.5 flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-xs text-slate-700 dark:border-emerald-800/70 dark:bg-[#031A12] dark:text-emerald-100/85">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#064E3B] dark:text-emerald-400" />
              <span>
                Email konfirmasi resmi: <strong className="font-mono break-all">{adminEmail}</strong>
              </span>
            </p>
          </div>
        </div>

        {/* Bagian 2: Panduan Singkat Membuka & Menggunakan File Excel (.xlsm) */}
        <div className="mt-10">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Cara Membuka &amp; Menggunakan File Excel (.xlsm)
            </h2>
            <p className="text-xs text-slate-600 dark:text-emerald-200/75">
              3 hal penting yang cukup Anda ingat agar modul berjalan lancar tanpa kendala.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 dark:border-emerald-800 dark:bg-[#062117]/95">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-950 dark:text-emerald-300">
                <FileSpreadsheet className="h-4 w-4 shrink-0" />
                <span>1. Buka Blokir Makro (Sekali Saja)</span>
              </div>
              <ol className="mt-2.5 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-slate-700 dark:text-emerald-100/85">
                <li>Tutup Microsoft Excel terlebih dahulu.</li>
                <li>Klik kanan file <strong>.xlsm</strong> yang diunduh, lalu pilih <strong>Properties</strong>.</li>
                <li>Centang <strong>Unblock</strong> di bagian bawah, klik <strong>OK</strong>.</li>
                <li>Buka file, lalu tekan tombol <strong>Enable Content</strong> di pita kuning.</li>
              </ol>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5 dark:border-amber-800/70 dark:bg-amber-950/30">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-950 dark:text-amber-300">
                <Wifi className="h-4 w-4 shrink-0" />
                <span>2. Internet 1x Sehari (Berlaku 1 Hari)</span>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-amber-950/85 dark:text-amber-100/85">
                Saat pertama kali dibuka hari ini, sambungkan internet agar kode lisensi divalidasi.
                Setelah berhasil, file tetap bisa dipakai di <strong>hari yang sama</strong> walau koneksi putus sementara.
              </p>
              <p className="mt-2 flex items-start gap-1.5 text-[11px] font-semibold text-amber-950 dark:text-amber-200">
                <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>Saat dibuka esok hari, hubungkan internet lagi untuk validasi ulang.</span>
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white/95 p-5 dark:border-emerald-800 dark:bg-[#062117]/95">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                <span>3. Satu Kode Sesuai Satu File Modul</span>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-700 dark:text-emerald-100/85">
                Kode lisensi otomatis dicocokkan dengan file Excel modul yang Anda pesan. Jika kode dimasukkan ke file modul yang berbeda, sistem akan menolak demi keamanan lisensi Anda.
              </p>
              <p className="mt-2 text-[11px] text-slate-500 dark:text-emerald-200/75">
                Pastikan tidak ada spasi di awal/akhir saat menyalin kode lisensi dari email.
              </p>
            </div>
          </div>
        </div>

        {/* Bagian 3: Tangkapan Layar Panduan Visual */}
        <div className="mt-10">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Tangkapan Layar Panduan
              </h2>
              <p className="text-xs text-slate-500 dark:text-emerald-200/70">
                Klik gambar untuk melihat detail langkah dengan ukuran lebih besar.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-200">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{VISITOR_SCREENSHOTS.length} Ilustrasi Langkah</span>
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {VISITOR_SCREENSHOTS.map((shot) => (
              <figure
                key={shot.id}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white/95 shadow-xs transition-shadow hover:shadow-md dark:border-emerald-800/80 dark:bg-[#062117]/95"
              >
                <button
                  type="button"
                  onClick={() => setZoomShot(shot)}
                  className="relative block aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-[#031A12]"
                >
                  <img
                    src={shot.src}
                    alt={shot.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-xs">
                    <ZoomIn className="h-3 w-3" />
                    <span>Perbesar</span>
                  </span>
                </button>
                <figcaption className="p-4">
                  <h3 className="text-xs font-bold leading-snug text-slate-900 dark:text-white">
                    {shot.title}
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-emerald-100/75">
                    {shot.caption}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>

        {/* Bagian 4: Tanya Jawab Singkat (FAQ) */}
        <div className="mt-10 rounded-2xl border border-emerald-950/10 bg-white/95 p-6 dark:border-emerald-800/80 dark:bg-[#062117]/95">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Pertanyaan yang Sering Ditanyakan (FAQ)
          </h2>
          <div className="mt-4 grid gap-4 text-xs md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-4 dark:border-emerald-800/60 dark:bg-[#031A12]">
              <p className="flex items-start gap-1.5 font-bold text-slate-900 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                <span>Mengapa kode lisensi saya ditolak saat dimasukkan?</span>
              </p>
              <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-emerald-100/75">
                Cek apakah kode tersebut memang untuk file Excel modul yang sedang dibuka dan tidak ada spasi tambahan. Pastikan juga komputer terhubung ke internet saat aktivasi.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-4 dark:border-emerald-800/60 dark:bg-[#031A12]">
              <p className="flex items-start gap-1.5 font-bold text-slate-900 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                <span>Apakah file Excel bisa dipakai saat tidak ada internet?</span>
              </p>
              <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-emerald-100/75">
                Ya, selama sudah berhasil divalidasi online pada hari yang sama. Di hari berikutnya, sambungkan internet sebentar agar kode tervalidasi ulang.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-4 dark:border-emerald-800/60 dark:bg-[#031A12]">
              <p className="flex items-start gap-1.5 font-bold text-slate-900 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                <span>Bisa dipakai di berapa komputer?</span>
              </p>
              <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-emerald-100/75">
                Lisensi standar berlaku hingga 2 perangkat. Jika butuh dipakai di lebih banyak perangkat atau ganti laptop, buka menu Cek Pesanan atau hubungi Mas AHA (admin).
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-4 dark:border-emerald-800/60 dark:bg-[#031A12]">
              <p className="flex items-start gap-1.5 font-bold text-slate-900 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                <span>Berapa lama lisensi dikirim setelah saya bayar?</span>
              </p>
              <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-emerald-100/75">
                Setelah Anda mengunggah bukti bayar di menu Cek Pesanan, admin akan mengecek dan mengirimkan kode lisensi beserta file Excel ke email pesanan Anda.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-emerald-800/70">
            <p className="text-xs text-slate-600 dark:text-emerald-200/75">
              Sudah siap memesan atau masih ada yang ingin ditanyakan?
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenChat}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:underline dark:text-emerald-200"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>Chat Mas AHA</span>
              </button>
              <button
                type="button"
                onClick={onOpenPurchase}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#064E3B] hover:underline dark:text-emerald-300"
              >
                <span>Mulai Pesan Sekarang</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {zoomShot && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomShot(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl overflow-hidden rounded-2xl border border-emerald-700 bg-white shadow-2xl dark:bg-[#062117]"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3 dark:border-emerald-800">
              <p className="text-sm font-bold text-slate-900 dark:text-white">{zoomShot.title}</p>
              <button
                type="button"
                onClick={() => setZoomShot(null)}
                aria-label="Tutup pratinjau"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="bg-slate-100 p-3 dark:bg-[#031A12]">
              <img src={zoomShot.src} alt={zoomShot.title} className="w-full rounded-xl" />
            </div>
            <p className="px-5 py-3 text-xs text-slate-600 dark:text-emerald-100/80">
              {zoomShot.caption}
            </p>
          </div>
        </div>
      )}
    </main>
  );
};
