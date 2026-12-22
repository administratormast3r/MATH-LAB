import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  Search,
  ShoppingBag,
  Wallet,
} from 'lucide-react';
import {
  createPurchaseOrder,
  getSavedGasUrl,
  lookupBuyerOrders,
  submitOrderPayment,
} from '../services/licenseApi';
import {
  ALL_LAB_IDS,
  calculateMonthlyRate,
  calculatePurchasePrice,
  formatOrderDurationLabel,
  LAB_CATALOG,
  type LabId,
  type PaymentMethod,
  type PurchaseOrder,
  type PurchasePackageId,
} from '../types/license';
import { useSiteConfig } from '../services/siteConfig';

interface PurchaseFlowViewProps {
  dbMode: 'gas' | 'demo';
  onBackToLogin: () => void;
  initialPackageId?: PurchasePackageId;
  initialLabs?: LabId[];
  initialSubView?: 'buy' | 'status';
  backLabel?: string;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const PurchaseFlowView: React.FC<PurchaseFlowViewProps> = ({
  dbMode,
  onBackToLogin,
  initialPackageId = 'satuan_1',
  initialLabs,
  initialSubView = 'buy',
  backLabel = 'Kembali ke Beranda',
}) => {
  const siteConfig = useSiteConfig();
  const activePackages = siteConfig.packages;
  const activePaymentMethods = siteConfig.paymentMethods;
  const [subView, setSubView] = useState<'buy' | 'status'>(initialSubView);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Paket & Data Pembeli
  const [selectedPackageId, setSelectedPackageId] = useState<PurchasePackageId>(initialPackageId);
  const [selectedYears, setSelectedYears] = useState<1 | 2 | 3>(1);
  const [selectedLabs, setSelectedLabs] = useState<LabId[]>(
    initialLabs && initialLabs.length > 0
      ? initialLabs
      : initialPackageId === 'full_9'
        ? [...ALL_LAB_IDS]
        : ['GEO_LAB']
  );
  const [namaPembeli, setNamaPembeli] = useState('');
  const [emailPembeli, setEmailPembeli] = useState('');
  const [noWhatsapp, setNoWhatsapp] = useState('');
  const [instansi, setInstansi] = useState('');
  const [metodePembayaran, setMetodePembayaran] = useState<PaymentMethod>('Transfer Bank BCA');
  const [catatanPembeli, setCatatanPembeli] = useState('');

  // Step 2 & 3: Order aktif & pembayaran
  const [activeOrder, setActiveOrder] = useState<PurchaseOrder | null>(null);
  const [namaPengirim, setNamaPengirim] = useState('');
  const [referensiBayar, setReferensiBayar] = useState('');
  const [catatanBayar, setCatatanBayar] = useState('');

  // Cek Status Pesanan
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResults, setLookupResults] = useState<PurchaseOrder[]>([]);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedPackage = useMemo(
    () => activePackages.find((p) => p.id === selectedPackageId) || activePackages[0],
    [activePackages, selectedPackageId]
  );

  const monthlyRate = useMemo(
    () => calculateMonthlyRate(selectedPackage, selectedLabs.length),
    [selectedPackage, selectedLabs.length]
  );

  const totalPrice = useMemo(
    () => calculatePurchasePrice(selectedPackage, selectedYears, selectedLabs.length),
    [selectedPackage, selectedYears, selectedLabs.length]
  );

  const selectedLabLabels = useMemo(
    () =>
      selectedLabs.map(
        (id) => LAB_CATALOG.find((lab) => lab.id === id)?.shortLabel || id
      ),
    [selectedLabs]
  );

  const activePaymentInfo = useMemo(
    () =>
      activePaymentMethods.find(
        (m) => m.id === (activeOrder?.metode_pembayaran || metodePembayaran)
      ) || activePaymentMethods[0],
    [activePaymentMethods, activeOrder, metodePembayaran]
  );

  const handleSelectPackage = (pkgId: PurchasePackageId) => {
    setErrorMsg('');
    setSelectedPackageId(pkgId);
    const pkg = activePackages.find((p) => p.id === pkgId);
    if (!pkg) return;

    if (pkg.id === 'satuan_1') {
      if (selectedLabs.length === 0 || selectedLabs.length >= ALL_LAB_IDS.length) {
        setSelectedLabs(['GEO_LAB']);
      } else if (selectedLabs.length > pkg.maxLabs) {
        setSelectedLabs(selectedLabs.slice(0, pkg.maxLabs));
      }
      return;
    }

    if (pkg.maxLabs >= ALL_LAB_IDS.length) {
      setSelectedLabs([...ALL_LAB_IDS]);
    } else if (selectedLabs.length > pkg.maxLabs || selectedLabs.length < pkg.maxLabs) {
      setSelectedLabs(ALL_LAB_IDS.slice(0, pkg.maxLabs));
    }
  };

  const handleToggleLab = (labId: LabId) => {
    if (selectedPackage.maxLabs >= ALL_LAB_IDS.length) {
      return;
    }
    const exists = selectedLabs.includes(labId);
    if (exists) {
      if (selectedLabs.length <= 1) return;
      setErrorMsg('');
      setSelectedLabs(selectedLabs.filter((id) => id !== labId));
    } else {
      if (selectedLabs.length >= selectedPackage.maxLabs) {
        setErrorMsg(
          selectedPackage.id === 'satuan_1'
            ? `Untuk seluruh ${ALL_LAB_IDS.length} modul sekaligus, silakan pilih Paket Full Suite agar lebih hemat.`
            : `Paket ${selectedPackage.nama} maksimal ${selectedPackage.maxLabs} modul LAB. Nonaktifkan salah satu modul terlebih dahulu atau pilih paket lebih tinggi.`
        );
        return;
      }
      setErrorMsg('');
      setSelectedLabs([...selectedLabs, labId]);
    }
  };

  const handleCopyText = async (text: string, tag: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(tag);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!namaPembeli.trim() || !emailPembeli.trim() || !noWhatsapp.trim()) {
      setErrorMsg('Nama lengkap, email, dan nomor WhatsApp wajib diisi.');
      return;
    }
    if (selectedLabs.length === 0) {
      setErrorMsg('Pilih minimal 1 modul LAB.');
      return;
    }

    const orderPackageName =
      selectedPackage.id === 'satuan_1'
        ? `Beli Satuan (${selectedLabs.length} Modul LAB)`
        : selectedPackage.nama;

    setBusy(true);
    try {
      const res = await createPurchaseOrder(dbMode, getSavedGasUrl(), {
        nama_pembeli: namaPembeli.trim(),
        email_pembeli: emailPembeli.trim(),
        no_whatsapp: noWhatsapp.trim(),
        instansi: instansi.trim(),
        paket_id: selectedPackage.id,
        paket_nama: orderPackageName,
        durasi_hari: String(selectedYears * 365),
        allowed_labs: selectedLabs,
        total_harga: totalPrice,
        metode_pembayaran: metodePembayaran,
        catatan_pembeli: catatanPembeli.trim(),
      });
      setActiveOrder(res.order);
      setNamaPengirim(res.order.nama_pembeli);
      setCatatanBayar(res.order.catatan_pembeli);
      setStep(2);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat pesanan.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    setErrorMsg('');

    if (!namaPengirim.trim() || !referensiBayar.trim()) {
      setErrorMsg('Nama pengirim dan nomor referensi / bukti transaksi wajib diisi.');
      return;
    }

    setBusy(true);
    try {
      const res = await submitOrderPayment(dbMode, getSavedGasUrl(), {
        order_id: activeOrder.order_id,
        metode_pembayaran: metodePembayaran,
        nama_pengirim: namaPengirim.trim(),
        referensi_pembayaran: referensiBayar.trim(),
        catatan_pembeli: catatanBayar.trim(),
      });
      setActiveOrder(res.order);
      setStep(3);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengirim konfirmasi pembayaran.');
    } finally {
      setBusy(false);
    }
  };

  const handleRefreshActiveOrder = async () => {
    if (!activeOrder) return;
    setBusy(true);
    try {
      const list = await lookupBuyerOrders(activeOrder.order_id, dbMode, getSavedGasUrl());
      const found = list.find((o) => o.order_id === activeOrder.order_id);
      if (found) {
        setActiveOrder(found);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSearchOrders = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupBusy(true);
    setHasSearched(true);
    try {
      const found = await lookupBuyerOrders(lookupQuery, dbMode, getSavedGasUrl());
      setLookupResults(found);
    } finally {
      setLookupBusy(false);
    }
  };

  const handleContinuePaymentFromLookup = (order: PurchaseOrder) => {
    setActiveOrder(order);
    setMetodePembayaran(order.metode_pembayaran);
    setNamaPengirim(order.nama_pengirim || order.nama_pembeli);
    setReferensiBayar(order.referensi_pembayaran || '');
    setCatatanBayar(order.catatan_pembeli || '');
    setSubView('buy');
    setStep(order.status === 'Menunggu Pembayaran' ? 2 : 3);
  };

  const resetNewOrder = () => {
    setActiveOrder(null);
    setReferensiBayar('');
    setCatatanBayar('');
    setErrorMsg('');
    setStep(1);
  };

  const renderStatusBadge = (status: PurchaseOrder['status']) => {
    if (status === 'Dikonfirmasi') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Dikonfirmasi Admin · Lisensi Aktif</span>
        </span>
      );
    }
    if (status === 'Menunggu Konfirmasi Admin') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">
          <Clock className="h-4 w-4 shrink-0" />
          <span>Menunggu Konfirmasi Admin</span>
        </span>
      );
    }
    if (status === 'Ditolak') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>Ditolak</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
        <Wallet className="h-4 w-4 shrink-0" />
        <span>Menunggu Pembayaran</span>
      </span>
    );
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
      <div className="rounded-2xl border border-emerald-900/15 bg-white/95 p-6 shadow-2xl backdrop-blur-xl sm:p-8 dark:border-emerald-800/60 dark:bg-[#062117]/95">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-emerald-900/60">
          <div>
            <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              Pembelian Lisensi Resmi AHA MATH LAB
            </p>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              Beli Lisensi &amp; Konfirmasi Pembayaran
            </h1>
            <p className="mt-1 text-xs text-slate-600 dark:text-emerald-100/75">
              Setiap pesanan tersimpan langsung ke database. Setelah pembayaran dikirim, Admin memverifikasi dan menerbitkan kode lisensi Anda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-emerald-950/5 p-1 dark:bg-emerald-950/80">
              <button
                type="button"
                onClick={() => setSubView('buy')}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  subView === 'buy'
                    ? 'bg-emerald-900 text-white shadow-xs dark:bg-emerald-700'
                    : 'text-slate-700 hover:text-slate-900 dark:text-emerald-200 dark:hover:text-white'
                }`}
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Beli Lisensi</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubView('status');
                  if (!hasSearched) {
                    setLookupBusy(true);
                    setHasSearched(true);
                    void lookupBuyerOrders('', dbMode, getSavedGasUrl()).then((res) => {
                      setLookupResults(res);
                      setLookupBusy(false);
                    });
                  }
                }}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  subView === 'status'
                    ? 'bg-emerald-900 text-white shadow-xs dark:bg-emerald-700'
                    : 'text-slate-700 hover:text-slate-900 dark:text-emerald-200 dark:hover:text-white'
                }`}
              >
                <Search className="h-3.5 w-3.5" />
                <span>Cek Status Pesanan</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onBackToLogin}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100 dark:hover:bg-emerald-900/60 whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{backLabel}</span>
            </button>
          </div>
        </div>

        {subView === 'buy' ? (
          <div className="mt-6 space-y-6">
            {/* Stepper Horizontal */}
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { num: 1, title: '01. Pilih Paket & Data Pembeli' },
                { num: 2, title: '02. Pembayaran & Bukti Bayar' },
                { num: 3, title: '03. Konfirmasi Admin & Lisensi' },
              ].map((s) => {
                const isCurrent = step === s.num;
                const isDone = step > s.num;
                return (
                  <div
                    key={s.num}
                    className={`rounded-xl border px-4 py-3 text-xs font-semibold transition-colors ${
                      isCurrent
                        ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-500 dark:bg-emerald-800'
                        : isDone
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200'
                        : 'border-slate-200 bg-slate-50/80 text-slate-500 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300/60'
                    }`}
                  >
                    {s.title}
                  </div>
                );
              })}
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200"
              >
                {errorMsg}
              </div>
            )}

            {step === 1 && (
              <form onSubmit={handleCreateOrder} className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-5 lg:col-span-7">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Pilih Pembelian Satuan atau Paket Bundling
                    </h2>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {activePackages.map((pkg) => {
                        const active = pkg.id === selectedPackageId;
                        return (
                          <button
                            key={pkg.id}
                            type="button"
                            onClick={() => handleSelectPackage(pkg.id)}
                            className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                              active
                                ? 'border-emerald-800 bg-emerald-50/90 ring-2 ring-emerald-800/20 dark:border-emerald-400 dark:bg-emerald-900/50'
                                : 'border-slate-200 bg-white hover:border-emerald-700/50 dark:border-emerald-900/60 dark:bg-emerald-950/40'
                            }`}
                          >
                            <div>
                              <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                                {pkg.audience}
                              </p>
                              <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                                {pkg.nama}
                              </p>
                              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-emerald-100/75">
                                {pkg.fiturUtama}
                              </p>
                            </div>
                            <div className="mt-3 border-t border-slate-200/80 pt-2.5 dark:border-emerald-800/60">
                              <div className="flex flex-wrap items-baseline gap-2">
                                <span className="font-mono text-sm font-bold tabular-nums text-emerald-900 dark:text-emerald-300">
                                  {formatRupiah(pkg.hargaBulanan)}
                                  {pkg.pricingMode === 'per_module' ? ' / modul / bln' : ' / bln'}
                                </span>
                                {pkg.hargaNormalBulanan && pkg.hargaNormalBulanan > pkg.hargaBulanan && (
                                  <span className="font-mono text-[11px] text-slate-400 line-through tabular-nums dark:text-emerald-200/45">
                                    {formatRupiah(pkg.hargaNormalBulanan)}/bln
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 font-mono text-[11px] font-medium tabular-nums text-slate-600 dark:text-emerald-200/75">
                                Pembelian per tahun: {formatRupiah(pkg.hargaTahunan)}
                                {pkg.pricingMode === 'per_module' ? ' / modul / thn' : ' / thn'}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Periode Pembelian (Wajib Per Tahun) */}
                  <div>
                    <span className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Periode Pembelian Lisensi (Wajib Per Tahun)
                    </span>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {([1, 2, 3] as const).map((yr) => (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => setSelectedYears(yr)}
                          className={`min-h-[42px] rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                            selectedYears === yr
                              ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-500 dark:bg-emerald-700'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                          }`}
                        >
                          {yr} Tahun ({yr * 12} Bln)
                        </button>
                      ))}
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500 dark:text-emerald-200/70">
                      Nominal dihitung per bulan, namun pembayaran dan pembelian wajib dilakukan per tahun (kelipatan 12 bulan).
                    </p>
                  </div>

                  {/* Pilihan Modul LAB */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-emerald-100">
                        Modul LAB Dipilih (
                        {selectedPackage.pricingMode === 'per_module'
                          ? `${selectedLabs.length} Modul Satuan`
                          : `${selectedLabs.length}/${selectedPackage.maxLabs}`}
                        )
                      </span>
                      {selectedPackage.maxLabs >= ALL_LAB_IDS.length ? (
                        <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                          Semua 9 Modul Aktif Otomatis
                        </span>
                      ) : selectedPackage.id === 'satuan_1' && selectedLabs.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => setSelectedLabs([selectedLabs[0]])}
                          className="text-[11px] font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                        >
                          Reset ke 1 Modul ({formatRupiah(selectedPackage.hargaBulanan)}/bln)
                        </button>
                      ) : null}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-emerald-200/70">
                      {selectedPackage.id === 'satuan_1'
                        ? `Pilih 1 modul (${formatRupiah(selectedPackage.hargaBulanan)}/bln × 12 = ${formatRupiah(selectedPackage.hargaTahunan)}/thn) atau klik modul lain untuk membeli beberapa satuan.`
                        : selectedPackage.maxLabs < ALL_LAB_IDS.length
                        ? `Pilih hingga ${selectedPackage.maxLabs} modul LAB yang ingin diaktifkan.`
                        : 'Seluruh 9 modul matematika interaktif langsung aktif pada kode lisensi ini.'}
                    </p>
                    <div className="mt-2 grid grid-cols-3 gap-1.5">
                      {LAB_CATALOG.map((lab) => {
                        const enabled = selectedLabs.includes(lab.id);
                        const lockedFull = selectedPackage.maxLabs >= ALL_LAB_IDS.length;
                        return (
                          <button
                            key={lab.id}
                            type="button"
                            disabled={lockedFull}
                            onClick={() => handleToggleLab(lab.id)}
                            className={`flex min-h-[36px] items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                              enabled
                                ? 'border-emerald-700 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-900/60 dark:text-emerald-100'
                                : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-400/60'
                            }`}
                          >
                            <span className="truncate">{lab.shortLabel} LAB</span>
                            {enabled ? (
                              <Check className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-300" />
                            ) : (
                              <Lock className="h-3 w-3 shrink-0 opacity-60" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {selectedPackage.id === 'satuan_1' && selectedLabs.length >= 3 && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-50/80 px-3 py-2 text-[11px] text-emerald-900 dark:border-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
                        <span>
                          {selectedLabs.length >= 5
                            ? 'Untuk 5 modul, Paket Bundling lebih hemat (Rp 150.000/bln).'
                            : 'Untuk 3 modul, Paket Pilihan lebih hemat (Rp 95.000/bln).'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleSelectPackage(selectedLabs.length >= 5 ? 'bundling_5' : 'starter_3')
                          }
                          className="font-bold underline"
                        >
                          Pakai Harga Paket
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Form Identitas Pembeli */}
                <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/75 p-5 lg:col-span-5 dark:border-emerald-900/60 dark:bg-[#041710]/80">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Data Pembeli &amp; Metode Pembayaran
                  </h2>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Nama Lengkap / Nama Sekolah *
                    </label>
                    <input
                      type="text"
                      required
                      value={namaPembeli}
                      onChange={(e) => setNamaPembeli(e.target.value)}
                      placeholder="Contoh: Budi Santoso / SMA Negeri 1"
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                        Email Aktif *
                      </label>
                      <input
                        type="email"
                        required
                        value={emailPembeli}
                        onChange={(e) => setEmailPembeli(e.target.value)}
                        placeholder="nama@email.com"
                        className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                        No. WhatsApp *
                      </label>
                      <input
                        type="tel"
                        required
                        value={noWhatsapp}
                        onChange={(e) => setNoWhatsapp(e.target.value)}
                        placeholder="0812xxxxxxxx"
                        className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Instansi / Sekolah (Opsional)
                    </label>
                    <input
                      type="text"
                      value={instansi}
                      onChange={(e) => setInstansi(e.target.value)}
                      placeholder="Contoh: SMA Negeri 3 Bandung"
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Metode Pembayaran
                    </label>
                    <select
                      value={metodePembayaran}
                      onChange={(e) => setMetodePembayaran(e.target.value as PaymentMethod)}
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                    >
                      {activePaymentMethods.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.id}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Catatan Pembeli (Opsional)
                    </label>
                    <input
                      type="text"
                      value={catatanPembeli}
                      onChange={(e) => setCatatanPembeli(e.target.value)}
                      placeholder="Catatan tambahan untuk admin..."
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                    />
                  </div>

                  <div className="space-y-1.5 border-t border-slate-200 pt-3 dark:border-emerald-900/60">
                    <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-emerald-200/75">
                      <span>Modul dipilih ({selectedLabs.length})</span>
                      <span className="font-mono font-semibold text-slate-800 dark:text-emerald-100">
                        {selectedLabLabels.join(', ')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-emerald-200/75">
                      <span>Hitungan per bulan</span>
                      <span className="font-mono tabular-nums">
                        {selectedPackage.pricingMode === 'per_module'
                          ? `${selectedLabs.length} × ${formatRupiah(selectedPackage.hargaBulanan)} = ${formatRupiah(monthlyRate)}/bln`
                          : `${formatRupiah(monthlyRate)}/bln`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-emerald-200/75">
                      <span>Pembelian tahunan</span>
                      <span className="font-mono tabular-nums">
                        {formatRupiah(monthlyRate)} × {selectedYears * 12} bulan ({selectedYears} Tahun)
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between pt-1">
                      <span className="text-xs font-semibold text-slate-600 dark:text-emerald-200/80">
                        Total Tagihan ({selectedYears} Tahun)
                      </span>
                      <span className="font-mono text-xl font-bold tabular-nums text-emerald-900 dark:text-emerald-300">
                        {formatRupiah(totalPrice)}
                      </span>
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="mt-3 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                    >
                      {busy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ArrowRight className="h-4 w-4" />
                      )}
                      <span>{busy ? 'Menyimpan Pesanan...' : 'Buat Pesanan & Lanjut Bayar'}</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {step === 2 && activeOrder && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-4 rounded-xl border border-emerald-900/15 bg-emerald-50/50 p-5 lg:col-span-6 dark:border-emerald-800/60 dark:bg-emerald-950/50">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                        ID Pesanan Anda
                      </p>
                      <p className="font-mono text-base font-bold text-slate-900 dark:text-white">
                        {activeOrder.order_id}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyText(activeOrder.order_id, 'oid')}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-emerald-300 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-900 dark:text-emerald-100"
                    >
                      {copiedId === 'oid' ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedId === 'oid' ? 'Tersalin' : 'Salin ID'}</span>
                    </button>
                  </div>

                  <dl className="space-y-2 border-y border-emerald-900/10 py-3 text-xs dark:border-emerald-800/60">
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-600 dark:text-emerald-200/70">Pembeli</dt>
                      <dd className="font-semibold text-slate-900 dark:text-white">
                        {activeOrder.nama_pembeli}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-600 dark:text-emerald-200/70">Paket</dt>
                      <dd className="font-semibold text-slate-900 dark:text-white">
                        {activeOrder.paket_nama} ({formatOrderDurationLabel(activeOrder.durasi_hari)})
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-600 dark:text-emerald-200/70">Modul LAB</dt>
                      <dd className="text-right font-mono font-semibold text-slate-900 dark:text-white">
                        {activeOrder.allowed_labs.join(', ')}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-600 dark:text-emerald-200/70">Total Bayar</dt>
                      <dd className="font-mono text-base font-bold tabular-nums text-emerald-900 dark:text-emerald-300">
                        {formatRupiah(activeOrder.total_harga)}
                      </dd>
                    </div>
                  </dl>

                  <div className="space-y-2 rounded-lg border border-emerald-800/20 bg-white p-4 text-xs dark:border-emerald-800 dark:bg-emerald-950/90">
                    <p className="font-bold text-emerald-900 dark:text-emerald-300">
                      Tujuan Pembayaran · {activePaymentInfo.id}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                        {activePaymentInfo.nomorTujuan}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyText(activePaymentInfo.nomorTujuan, 'rek')
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{copiedId === 'rek' ? 'Tersalin' : 'Salin'}</span>
                      </button>
                    </div>
                    <p className="text-slate-600 dark:text-emerald-100/80">
                      Atas Nama: <strong>{activePaymentInfo.atasNama}</strong>
                    </p>
                    <p className="text-[11px] leading-relaxed text-slate-500 dark:text-emerald-200/70">
                      {activePaymentInfo.instruksi}
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleSubmitPayment}
                  className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6 dark:border-emerald-900/60 dark:bg-[#041710]/90"
                >
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-emerald-800 dark:text-emerald-400" />
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Kirim Konfirmasi Pembayaran
                    </h2>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Metode Pembayaran yang Digunakan
                    </label>
                    <select
                      value={metodePembayaran}
                      onChange={(e) => setMetodePembayaran(e.target.value as PaymentMethod)}
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                    >
                      {activePaymentMethods.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.id}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Nama Pengirim / Pemilik Rekening *
                    </label>
                    <input
                      type="text"
                      required
                      value={namaPengirim}
                      onChange={(e) => setNamaPengirim(e.target.value)}
                      placeholder="Nama sesuai rekening / akun pengirim"
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Nomor Referensi / ID Transaksi / Jam Transfer *
                    </label>
                    <input
                      type="text"
                      required
                      value={referensiBayar}
                      onChange={(e) => setReferensiBayar(e.target.value)}
                      placeholder="Contoh: TRF-20261217-8812 / Jam 14:30 WIB"
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Catatan Pembayaran (Opsional)
                    </label>
                    <input
                      type="text"
                      value={catatanBayar}
                      onChange={(e) => setCatatanBayar(e.target.value)}
                      placeholder="Keterangan tambahan jika ada"
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={resetNewOrder}
                      className="min-h-[44px] rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:text-emerald-100 dark:hover:bg-emerald-900/60"
                    >
                      Buat Pesanan Baru
                    </button>
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-900 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                    >
                      {busy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      <span>
                        {busy
                          ? 'Menyimpan...'
                          : 'Saya Sudah Membayar · Kirim ke Admin'}
                      </span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {step === 3 && activeOrder && (
              <div className="rounded-xl border border-emerald-900/15 bg-emerald-50/50 p-6 dark:border-emerald-800/60 dark:bg-emerald-950/50">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    {renderStatusBadge(activeOrder.status)}
                    <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                      Pesanan {activeOrder.order_id}
                    </h2>
                    <p className="mt-1 text-xs text-slate-600 dark:text-emerald-100/80">
                      {activeOrder.status === 'Menunggu Konfirmasi Admin' &&
                        'Data pembayaran Anda sudah tersimpan di database. Admin akan memverifikasi pembayaran dan mengaktifkan lisensi Anda.'}
                      {activeOrder.status === 'Dikonfirmasi' &&
                        'Pembayaran Anda telah dikonfirmasi oleh Admin! Gunakan kode lisensi di bawah ini untuk aktivasi aplikasi.'}
                      {activeOrder.status === 'Ditolak' &&
                        'Pesanan Anda ditolak oleh Admin. Periksa catatan admin di bawah atau hubungi admin.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRefreshActiveOrder()}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-700/30 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-900 dark:text-emerald-100"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
                      <span>Cek Status Terbaru</span>
                    </button>
                    <button
                      type="button"
                      onClick={resetNewOrder}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-900 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-700"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span>Beli Lisensi Lain</span>
                    </button>
                  </div>
                </div>

                {activeOrder.status === 'Dikonfirmasi' && activeOrder.license_key && (
                  <div className="mt-5 rounded-xl border border-emerald-400 bg-white p-4 shadow-sm dark:border-emerald-600 dark:bg-emerald-900/60">
                    <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                      Kode Lisensi Aktif Anda (Maks. 2 Perangkat):
                    </p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                      <code className="font-mono text-lg font-bold tracking-wider text-emerald-950 dark:text-white">
                        {activeOrder.license_key}
                      </code>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyText(activeOrder.license_key, 'license_key')
                        }
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-600"
                      >
                        {copiedId === 'license_key' ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                        <span>
                          {copiedId === 'license_key' ? 'Tersalin' : 'Salin Kode Lisensi'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                <dl className="mt-5 grid gap-3 border-t border-emerald-900/10 pt-4 text-xs sm:grid-cols-2 lg:grid-cols-4 dark:border-emerald-800/60">
                  <div>
                    <dt className="text-slate-500 dark:text-emerald-200/70">Pembeli</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                      {activeOrder.nama_pembeli} ({activeOrder.email_pembeli})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-emerald-200/70">Paket &amp; Modul</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                      {activeOrder.paket_nama} ·{' '}
                      <span className="font-mono">{activeOrder.allowed_labs.join(', ')}</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-emerald-200/70">Metode &amp; Referensi</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white">
                      {activeOrder.metode_pembayaran} · {activeOrder.referensi_pembayaran || '-'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-emerald-200/70">Konfirmasi Admin</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                      {activeOrder.dikonfirmasi_oleh
                        ? `${activeOrder.dikonfirmasi_oleh} (${activeOrder.waktu_konfirmasi})`
                        : 'Menunggu verifikasi Admin'}
                    </dd>
                  </div>
                </dl>
                {activeOrder.catatan_admin && (
                  <p className="mt-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100">
                    <strong>Catatan Admin:</strong> {activeOrder.catatan_admin}
                  </p>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Tab Cek Status Pesanan */
          <div className="mt-6 space-y-5">
            <form onSubmit={handleSearchOrders} className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  placeholder="Cari berdasarkan Order ID (ORD-...), Email, atau No. WhatsApp..."
                  className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={lookupBusy}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-emerald-900 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 dark:bg-emerald-700 whitespace-nowrap"
              >
                {lookupBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                <span>Cari Pesanan</span>
              </button>
            </form>

            {lookupBusy ? (
              <div className="rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500 dark:border-emerald-900/60 dark:text-emerald-200/70">
                Memuat data pesanan dari database...
              </div>
            ) : lookupResults.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-8 text-center text-xs text-slate-600 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200/75">
                Belum ada pesanan yang cocok. Buat pesanan baru atau periksa kembali Order ID / Email Anda.
              </div>
            ) : (
              <div className="space-y-3">
                {lookupResults.map((ord) => (
                  <article
                    key={ord.order_id}
                    className="rounded-xl border border-slate-200 bg-white p-4 dark:border-emerald-900/60 dark:bg-[#041710]/90"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            {ord.order_id}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-slate-500 tabular-nums dark:text-emerald-200/70">
                            {ord.waktu_dibuat}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                          {ord.nama_pembeli} — {ord.paket_nama}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-600 dark:text-emerald-200/75">
                          Modul: {ord.allowed_labs.join(', ')}
                        </p>
                        <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-emerald-800 dark:text-emerald-300">
                          {formatRupiah(ord.total_harga)} · {ord.metode_pembayaran}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        {renderStatusBadge(ord.status)}
                        {ord.status === 'Menunggu Pembayaran' && (
                          <button
                            type="button"
                            onClick={() => handleContinuePaymentFromLookup(ord)}
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-emerald-900 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-700"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            <span>Lanjutkan Pembayaran</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {ord.status === 'Dikonfirmasi' && ord.license_key && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 dark:border-emerald-700 dark:bg-emerald-900/50">
                        <div className="flex items-center gap-2">
                          <KeyRound className="h-4 w-4 text-emerald-800 dark:text-emerald-300" />
                          <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-100">
                            Lisensi Aktif:
                          </span>
                          <code className="font-mono text-sm font-bold text-emerald-950 dark:text-white">
                            {ord.license_key}
                          </code>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopyText(ord.license_key, ord.order_id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-900 hover:underline dark:text-emerald-200"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>{copiedId === ord.order_id ? 'Disalin' : 'Salin'}</span>
                        </button>
                      </div>
                    )}
                    {ord.catatan_admin && (
                      <p className="mt-2 text-xs text-slate-600 dark:text-emerald-200/80">
                        <strong>Catatan Admin:</strong> {ord.catatan_admin}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
