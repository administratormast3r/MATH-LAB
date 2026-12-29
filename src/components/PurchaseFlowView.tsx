import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  FileImage,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Minus,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react';
import {
  ADMIN_NOTIFY_EMAILS,
  buyerRedownloadByLicenseAndEmail,
  createPurchaseOrder,
  getSavedGasUrl,
  lookupBuyerOrders,
  lookupLicenseForRenewal,
  submitOrderPayment,
  type BuyerRedownloadResult,
  type LicenseLookupInfo,
} from '../services/licenseApi';
import { exportOrderReceiptPdf } from '../services/pdfExport';
import {
  OFFICIAL_ADMIN_EMAIL,
  OFFICIAL_BANK_BCA,
  PRICE_PER_MODULE_PER_YEAR,
  getLiveAllModules,
  getLiveSellableModules,
} from '../data/productCatalog';
import {
  calculateOrderPricingBreakdown,
  formatOrderDurationLabel,
  type LabId,
  type PurchaseOrder,
  type PurchasePackageId,
} from '../types/license';
import { compressImageFileToDataUrl, useSiteConfig } from '../services/siteConfig';

interface PurchaseFlowViewProps {
  dbMode: 'gas' | 'demo';
  onBackToLogin: () => void;
  initialPackageId?: PurchasePackageId;
  initialLabs?: LabId[];
  initialModuleCodes?: string[];
  initialSubView?: 'buy' | 'renew' | 'status' | 'portal';
  initialOrderQuery?: string;
  backLabel?: string;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

const MAX_PDF_BYTES = 900 * 1024; // ~900 KB raw PDF

export const PurchaseFlowView: React.FC<PurchaseFlowViewProps> = ({
  dbMode,
  onBackToLogin,
  initialLabs: _initialLabs,
  initialModuleCodes,
  initialSubView = 'buy',
  initialOrderQuery = '',
  backLabel = 'Kembali ke Beranda',
}) => {
  const siteConfig = useSiteConfig();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [subView, setSubView] = useState<'buy' | 'renew' | 'status' | 'portal'>(initialSubView);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  useEffect(() => {
    setSubView(initialSubView);
  }, [initialSubView]);

  const liveSellableModules = useMemo(
    () => getLiveSellableModules(siteConfig.catalogGroups),
    [siteConfig.catalogGroups]
  );
  const liveAllModules = useMemo(
    () => getLiveAllModules(siteConfig.catalogGroups),
    [siteConfig.catalogGroups]
  );
  const findLiveModule = (code: string) =>
    liveAllModules.find((m) => m.code === code || m.id.toUpperCase() === code.toUpperCase());

  const enabledPaymentMethods = useMemo(() => {
    const active = siteConfig.paymentMethods.filter((m) => m.enabled !== false);
    return active.length > 0
      ? active
      : [
          {
            id: 'Transfer Bank BCA' as const,
            tipe: 'Bank' as const,
            nomorTujuan: OFFICIAL_BANK_BCA.nomorTujuan,
            atasNama: OFFICIAL_BANK_BCA.atasNama,
            instruksi: OFFICIAL_BANK_BCA.instruksi,
            enabled: true,
          },
        ];
  }, [siteConfig.paymentMethods]);

  const [selectedPaymentId, setSelectedPaymentId] = useState<string>(
    () => enabledPaymentMethods[0]?.id || 'Transfer Bank BCA'
  );

  // Step 1: Modul & Durasi Tahun + Promo / Bundel
  const [selectedCodes, setSelectedCodes] = useState<string[]>(() => {
    const valid = (initialModuleCodes || []).filter((c) =>
      liveSellableModules.some((m) => m.code === c)
    );
    return valid.length > 0 ? valid : [liveSellableModules[0]?.code || 'AHA111'];
  });
  const [selectedYears, setSelectedYears] = useState<number>(1);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromoInput, setAppliedPromoInput] = useState('');
  const [namaPembeli, setNamaPembeli] = useState('');
  const [emailPembeli, setEmailPembeli] = useState('');
  const [noWhatsapp, setNoWhatsapp] = useState('');
  const [instansi, setInstansi] = useState('');
  const [catatanPembeli, setCatatanPembeli] = useState('');

  // Tab Perpanjang Masa Aktif (Self-Service)
  const [renewKeyInput, setRenewKeyInput] = useState('');
  const [renewLookupInfo, setRenewLookupInfo] = useState<LicenseLookupInfo | null>(null);
  const [renewLookupBusy, setRenewLookupBusy] = useState(false);
  const [renewLookupError, setRenewLookupError] = useState('');
  const [renewYears, setRenewYears] = useState<number>(1);

  // Step 2 & 3: Order aktif & pembayaran + bukti bayar
  const [activeOrder, setActiveOrder] = useState<PurchaseOrder | null>(null);
  const [namaPengirim, setNamaPengirim] = useState('');
  const [referensiBayar, setReferensiBayar] = useState('');
  const [catatanBayar, setCatatanBayar] = useState('');
  const [proofDataUrl, setProofDataUrl] = useState('');
  const [proofFileName, setProofFileName] = useState('');
  const [proofUploading, setProofUploading] = useState(false);

  // Status feedback
  const [lookupQuery, setLookupQuery] = useState(initialOrderQuery);
  const [lookupResults, setLookupResults] = useState<PurchaseOrder[]>([]);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Portal Pembeli: Unduh Ulang File Modul (Kode Lisensi + Email pembeli)
  const [portalKeyInput, setPortalKeyInput] = useState('');
  const [portalEmailInput, setPortalEmailInput] = useState('');
  const [portalBusy, setPortalBusy] = useState(false);
  const [portalError, setPortalError] = useState('');
  const [portalResult, setPortalResult] = useState<BuyerRedownloadResult | null>(null);

  useEffect(() => {
    const q = String(initialOrderQuery || '').trim();
    if (!q) return;
    setSubView('status');
    setLookupQuery(q);
    let active = true;
    setLookupBusy(true);
    setHasSearched(true);
    void lookupBuyerOrders(q, dbMode, getSavedGasUrl())
      .then((found) => {
        if (active) setLookupResults(found);
      })
      .finally(() => {
        if (active) setLookupBusy(false);
      });
    return () => {
      active = false;
    };
  }, [initialOrderQuery, dbMode]);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoNotice, setInfoNotice] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedPayment = useMemo(
    () =>
      enabledPaymentMethods.find((m) => m.id === selectedPaymentId) ||
      enabledPaymentMethods[0],
    [enabledPaymentMethods, selectedPaymentId]
  );

  const orderPaymentInfo = useMemo(() => {
    const targetId = activeOrder?.metode_pembayaran || selectedPayment.id;
    return (
      siteConfig.paymentMethods.find((m) => m.id === targetId) ||
      selectedPayment
    );
  }, [activeOrder?.metode_pembayaran, selectedPayment, siteConfig.paymentMethods]);

  const adminEmail = siteConfig.adminEmail || OFFICIAL_ADMIN_EMAIL;

  const selectedModules = useMemo(
    () =>
      selectedCodes
        .map((code) => liveAllModules.find((m) => m.code === code))
        .filter((m): m is NonNullable<typeof m> => Boolean(m)),
    [selectedCodes, liveAllModules]
  );

  const pricePerYear = useMemo(() => {
    const pkg = siteConfig.packages[0];
    return pkg?.hargaTahunan || PRICE_PER_MODULE_PER_YEAR;
  }, [siteConfig.packages]);

  const getModuleUnitPrice = (mod?: { pricePerYear?: number }) => {
    const raw = Number(mod?.pricePerYear || 0);
    return Number.isFinite(raw) && raw > 0 ? raw : pricePerYear;
  };

  const rawSubtotal = useMemo(
    () =>
      selectedModules.reduce(
        (sum, m) => sum + getModuleUnitPrice(m) * Math.max(1, selectedYears),
        0
      ) || pricePerYear * Math.max(1, selectedYears),
    [selectedModules, pricePerYear, selectedYears]
  );

  const displayedUnitPriceLabel = useMemo(() => {
    const pool = selectedModules.length > 0 ? selectedModules : liveSellableModules;
    const prices = Array.from(new Set(pool.map((m) => getModuleUnitPrice(m)))).sort((a, b) => a - b);
    if (prices.length === 0) return formatRupiah(pricePerYear);
    if (prices.length === 1) return formatRupiah(prices[0]);
    return `${formatRupiah(prices[0])} – ${formatRupiah(prices[prices.length - 1])}`;
  }, [selectedModules, liveSellableModules, pricePerYear]);

  const pricingBreakdown = useMemo(
    () =>
      calculateOrderPricingBreakdown({
        baseSubtotal: rawSubtotal,
        moduleCount: selectedModules.length,
        bundleTiers: siteConfig.bundleTiers,
        promoCodes: siteConfig.promoCodes,
        enteredPromoCode: appliedPromoInput,
        allowBundle: true,
      }),
    [rawSubtotal, selectedModules.length, siteConfig.bundleTiers, siteConfig.promoCodes, appliedPromoInput]
  );

  const totalPrice = pricingBreakdown.finalTotal;

  const renewSubtotal = useMemo(() => {
    const moduleCount = renewLookupInfo
      ? Math.max(1, (renewLookupInfo.kode_modul || '').split(',').filter(Boolean).length || renewLookupInfo.allowed_labs.length || 1)
      : 1;
    return Math.max(0, renewYears) * moduleCount * pricePerYear;
  }, [renewLookupInfo, renewYears, pricePerYear]);

  const renewPricingBreakdown = useMemo(
    () =>
      calculateOrderPricingBreakdown({
        baseSubtotal: renewSubtotal,
        moduleCount: 1,
        bundleTiers: [],
        promoCodes: siteConfig.promoCodes,
        enteredPromoCode: appliedPromoInput,
        allowBundle: false,
      }),
    [renewSubtotal, siteConfig.promoCodes, appliedPromoInput]
  );

  const combinedLabIds = useMemo<LabId[]>(() => {
    const set = new Set<LabId>();
    for (const m of selectedModules) {
      for (const lab of m.labMapping) set.add(lab);
    }
    return set.size > 0 ? Array.from(set) : ['FUNCTION_LAB'];
  }, [selectedModules]);

  const handleToggleModule = (code: string) => {
    const mod = findLiveModule(code);
    if (!mod || mod.status !== 'available') return;
    setErrorMsg('');
    setSelectedCodes((prev) => {
      if (prev.includes(code)) {
        if (prev.length <= 1) return prev;
        return prev.filter((c) => c !== code);
      }
      return [...prev, code];
    });
  };

  const handleCopyText = async (text: string, tag: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(tag);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Abaikan jika clipboard ditolak
    }
  };

  const handleProofFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setProofUploading(true);
    try {
      if (file.type === 'application/pdf') {
        if (file.size > MAX_PDF_BYTES) {
          throw new Error('Ukuran file PDF bukti bayar maksimal 900 KB.');
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Gagal membaca file PDF.'));
          reader.readAsDataURL(file);
        });
        setProofDataUrl(dataUrl);
        setProofFileName(file.name);
      } else if (file.type.startsWith('image/')) {
        const compressed = await compressImageFileToDataUrl(file, {
          maxDimension: 1200,
          quality: 0.72,
          preserveAlpha: false,
        });
        setProofDataUrl(compressed);
        setProofFileName(file.name);
      } else {
        throw new Error('Format bukti bayar harus gambar (JPG, PNG, WEBP) atau PDF.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memproses file bukti bayar.');
    } finally {
      setProofUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoNotice('');

    if (!namaPembeli.trim() || !emailPembeli.trim() || !noWhatsapp.trim()) {
      setErrorMsg('Nama lengkap, email aktif, dan nomor WhatsApp wajib diisi.');
      return;
    }
    if (selectedModules.length === 0) {
      setErrorMsg('Pilih minimal 1 modul yang tersedia.');
      return;
    }

    const kodeModulStr = selectedModules.map((m) => m.code).join(',');
    const namaModulStr = selectedModules.map((m) => m.legacyLabel).join('; ');
    const orderPackageName =
      selectedModules.length === 1
        ? `${selectedModules[0].name} (${selectedYears} Tahun)`
        : `${selectedModules.length} Modul (${selectedYears} Tahun)`;

    setBusy(true);
    try {
      const totalDiscount = pricingBreakdown.bundleDiscount + pricingBreakdown.promoDiscount;
      const res = await createPurchaseOrder(dbMode, getSavedGasUrl(), {
        nama_pembeli: namaPembeli.trim(),
        email_pembeli: emailPembeli.trim(),
        no_whatsapp: noWhatsapp.trim(),
        instansi: instansi.trim(),
        paket_id: 'satuan_1',
        paket_nama: orderPackageName,
        durasi_hari: String(selectedYears * 365),
        allowed_labs: combinedLabIds,
        kode_modul: kodeModulStr,
        nama_modul: namaModulStr,
        total_harga: totalPrice,
        subtotal_harga: pricingBreakdown.subtotal,
        discount_amount: totalDiscount,
        promo_code: pricingBreakdown.appliedPromoCode,
        order_type: 'new',
        metode_pembayaran: selectedPayment.id,
        catatan_pembeli: catatanPembeli.trim(),
      });
      setActiveOrder(res.order);
      setNamaPengirim(res.order.nama_pembeli);
      setCatatanBayar(res.order.catatan_pembeli);
      setProofDataUrl('');
      setProofFileName('');
      setInfoNotice(res.message);
      setStep(2);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat pesanan.');
    } finally {
      setBusy(false);
    }
  };

  const handleLookupRenewalLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    setRenewLookupError('');
    setRenewLookupInfo(null);
    const key = renewKeyInput.trim().toUpperCase();
    if (!key) {
      setRenewLookupError('Masukkan kode lisensi yang ingin diperpanjang atau ditambah perangkat.');
      return;
    }
    setRenewLookupBusy(true);
    try {
      const res = await lookupLicenseForRenewal(dbMode, getSavedGasUrl(), key);
      if (!res.success || !res.info) {
        setRenewLookupError(res.message || 'Kode lisensi tidak ditemukan.');
        return;
      }
      setRenewLookupInfo(res.info);
      if (!namaPembeli.trim() && res.info.nama_klien) {
        setNamaPembeli(res.info.nama_klien);
      }
    } catch (err) {
      setRenewLookupError(
        err instanceof Error ? err.message : 'Gagal memeriksa kode lisensi di server.'
      );
    } finally {
      setRenewLookupBusy(false);
    }
  };

  const handleCreateRenewalOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoNotice('');
    if (!renewLookupInfo) {
      setErrorMsg('Cari dan verifikasi kode lisensi Anda terlebih dahulu.');
      return;
    }
    if (renewYears <= 0) {
      setErrorMsg('Pilih perpanjangan masa aktif minimal 1 tahun.');
      return;
    }
    if (!namaPembeli.trim() || !emailPembeli.trim() || !noWhatsapp.trim()) {
      setErrorMsg('Nama lengkap, email aktif, dan nomor WhatsApp wajib diisi.');
      return;
    }

    const orderType = 'renewal' as const;
    const paketNama = `Perpanjang ${renewYears} Tahun (${renewLookupInfo.license_key})`;

    setBusy(true);
    try {
      const res = await createPurchaseOrder(dbMode, getSavedGasUrl(), {
        nama_pembeli: namaPembeli.trim(),
        email_pembeli: emailPembeli.trim(),
        no_whatsapp: noWhatsapp.trim(),
        instansi: instansi.trim(),
        paket_id: 'satuan_1',
        paket_nama: paketNama,
        durasi_hari: renewYears > 0 ? String(renewYears * 365) : '0',
        allowed_labs: renewLookupInfo.allowed_labs,
        kode_modul: renewLookupInfo.kode_modul || 'AHA111',
        nama_modul: paketNama,
        total_harga: renewPricingBreakdown.finalTotal,
        subtotal_harga: renewPricingBreakdown.subtotal,
        discount_amount: renewPricingBreakdown.promoDiscount,
        promo_code: renewPricingBreakdown.appliedPromoCode,
        order_type: orderType,
        target_license_key: renewLookupInfo.license_key,
        extra_slots: 0,
        metode_pembayaran: selectedPayment.id,
        catatan_pembeli: catatanPembeli.trim(),
      });
      setActiveOrder(res.order);
      setNamaPengirim(res.order.nama_pembeli);
      setCatatanBayar(res.order.catatan_pembeli);
      setProofDataUrl('');
      setProofFileName('');
      setInfoNotice(res.message);
      setSubView('buy');
      setStep(2);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal membuat pesanan perpanjangan.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    setErrorMsg('');
    setInfoNotice('');

    if (!namaPengirim.trim() || !referensiBayar.trim()) {
      setErrorMsg('Nama pengirim dan nomor referensi / jam transfer BCA wajib diisi.');
      return;
    }
    if (!proofDataUrl) {
      setErrorMsg('Mohon unggah bukti bayar transfer Bank BCA (gambar JPG/PNG/WEBP atau PDF).');
      return;
    }

    setBusy(true);
    try {
      const res = await submitOrderPayment(dbMode, getSavedGasUrl(), {
        order_id: activeOrder.order_id,
        metode_pembayaran: activeOrder.metode_pembayaran || selectedPayment.id,
        nama_pengirim: namaPengirim.trim(),
        referensi_pembayaran: referensiBayar.trim(),
        bukti_bayar: proofDataUrl,
        bukti_bayar_nama: proofFileName || 'bukti_bayar',
        catatan_pembeli: catatanBayar.trim(),
      });
      setActiveOrder(res.order);
      setInfoNotice(res.message);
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
      if (found) setActiveOrder(found);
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

  const handlePortalVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setPortalError('');
    setPortalResult(null);
    const cleanKey = portalKeyInput.trim().toUpperCase();
    const cleanEmail = portalEmailInput.trim().toLowerCase();
    if (!cleanKey || !cleanEmail) {
      setPortalError('Masukkan Kode Lisensi dan Email pembeli yang digunakan saat pemesanan.');
      return;
    }
    setPortalBusy(true);
    try {
      const res = await buyerRedownloadByLicenseAndEmail(cleanKey, cleanEmail, dbMode, getSavedGasUrl());
      if (!res.success) {
        setPortalError(res.message);
      } else {
        setPortalResult(res);
      }
    } catch (err) {
      setPortalError(
        err instanceof Error ? err.message : 'Gagal memverifikasi lisensi. Coba beberapa saat lagi.'
      );
    } finally {
      setPortalBusy(false);
    }
  };

  const handleContinuePaymentFromLookup = (order: PurchaseOrder) => {
    setActiveOrder(order);
    setNamaPengirim(order.nama_pengirim || order.nama_pembeli);
    setReferensiBayar(order.referensi_pembayaran || '');
    setCatatanBayar(order.catatan_pembeli || '');
    setProofDataUrl(order.bukti_bayar || '');
    setProofFileName(order.bukti_bayar_nama || '');
    setInfoNotice('');
    setErrorMsg('');
    setSubView('buy');
    setStep(order.status === 'Menunggu Pembayaran' ? 2 : 3);
  };

  const resetNewOrder = () => {
    setActiveOrder(null);
    setReferensiBayar('');
    setCatatanBayar('');
    setProofDataUrl('');
    setProofFileName('');
    setInfoNotice('');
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
    if (status === 'Pembayaran Valid') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Pesanan &amp; Pembayaran Valid · Lisensi Diproses</span>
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

  const upcomingModules = useMemo(
    () => liveAllModules.filter((m) => m.status === 'coming_soon').slice(0, 6),
    [liveAllModules]
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
      <div className="rounded-2xl border border-emerald-900/15 bg-white/95 p-6 shadow-2xl backdrop-blur-xl sm:p-8 dark:border-emerald-800/60 dark:bg-[#062117]/95">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-emerald-900/60">
          <div>
            <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              Pemesanan Lisensi Resmi · {siteConfig.brandName}
            </p>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
              Pesan Lisensi &amp; Upload Bukti Bayar
            </h1>
            <p className="mt-1 text-xs text-slate-600 dark:text-emerald-100/75">
              Harga <strong>{displayedUnitPriceLabel}</strong> per modul per tahun · Pembayaran hanya melalui <strong>BANK BCA</strong> · Email konfirmasi dari <strong>{adminEmail}</strong>.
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
                <span>Pesan Lisensi</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setInfoNotice('');
                  setSubView('renew');
                }}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  subView === 'renew'
                    ? 'bg-emerald-900 text-white shadow-xs dark:bg-emerald-700'
                    : 'text-slate-700 hover:text-slate-900 dark:text-emerald-200 dark:hover:text-white'
                }`}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Perpanjang Masa Aktif</span>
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
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setInfoNotice('');
                  setPortalError('');
                  setSubView('portal');
                }}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  subView === 'portal'
                    ? 'bg-emerald-900 text-white shadow-xs dark:bg-emerald-700'
                    : 'text-slate-700 hover:text-slate-900 dark:text-emerald-200 dark:hover:text-white'
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh Ulang Modul</span>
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
                { num: 1, title: '01. Pilih Modul & Durasi Tahun' },
                { num: 2, title: '02. Transfer BCA & Upload Bukti' },
                { num: 3, title: '03. Konfirmasi Email & Lisensi' },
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

            {infoNotice && !errorMsg && (
              <div
                className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium ${
                  activeOrder?.email_sent === false
                    ? 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200'
                }`}
              >
                {activeOrder?.email_sent === false ? (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
                ) : (
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                )}
                <span>{infoNotice}</span>
              </div>
            )}

            {step === 1 && (
              <form onSubmit={handleCreateOrder} className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-5 lg:col-span-7">
                  {/* Pilihan Modul yang Tersedia */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                        Pilih Modul yang Tersedia (GEO LAB → Function Lab)
                      </h2>
                      <span className="font-mono text-xs font-bold text-[#064E3B] dark:text-emerald-300">
                        {displayedUnitPriceLabel} / modul / tahun
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-emerald-200/70">
                      {siteConfig.deliveryNoticeText}
                    </p>
                    {(siteConfig.bundleTiers || []).some((b) => b.enabled && b.discountPercent > 0) && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-emerald-900 dark:text-emerald-300">
                          Diskon Bundel Otomatis:
                        </span>
                        {(siteConfig.bundleTiers || [])
                          .filter((b) => b.enabled && b.discountPercent > 0)
                          .sort((a, b) => a.minModules - b.minModules)
                          .map((tier) => (
                            <span
                              key={tier.id}
                              className="rounded-md border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-900 dark:border-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-200"
                            >
                              {tier.label} (Min. {tier.minModules} Modul · -{tier.discountPercent}%)
                            </span>
                          ))}
                      </div>
                    )}

                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {liveSellableModules.map((mod) => {
                        const checked = selectedCodes.includes(mod.code);
                        return (
                          <button
                            key={mod.id}
                            type="button"
                            onClick={() => handleToggleModule(mod.code)}
                            className={`flex flex-col rounded-xl border p-4 text-left transition-all ${
                              checked
                                ? 'border-emerald-800 bg-emerald-50/90 ring-2 ring-emerald-800/20 dark:border-emerald-400 dark:bg-emerald-900/50'
                                : 'border-slate-200 bg-white hover:border-emerald-700/50 dark:border-emerald-900/60 dark:bg-emerald-950/40'
                            }`}
                          >
                            <div className="flex w-full items-start justify-between gap-2">
                              <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#065F46] dark:text-emerald-300">
                                  {mod.groupName} → {mod.categoryName}
                                </span>
                                <h3 className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                                  {mod.name}
                                </h3>
                              </div>
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                  checked
                                    ? 'border-[#064E3B] bg-[#064E3B] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-emerald-950'
                                    : 'border-slate-300 bg-white dark:border-emerald-700 dark:bg-transparent'
                                }`}
                              >
                                {checked && <Check className="h-3.5 w-3.5" />}
                              </span>
                            </div>

                            {mod.contents.length > 0 && (
                              <ul className="mt-2.5 space-y-1 border-t border-slate-200/70 pt-2 text-[11px] text-slate-600 dark:border-emerald-800/60 dark:text-emerald-100/80">
                                {mod.contents.map((c) => (
                                  <li key={c.id}>• {c.label}</li>
                                ))}
                              </ul>
                            )}

                            <p className="mt-3 font-mono text-xs font-bold tabular-nums text-[#064E3B] dark:text-emerald-300">
                              {formatRupiah(getModuleUnitPrice(mod))} / tahun
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    {/* Pratinjau Modul dalam Pengembangan */}
                    <div className="mt-3">
                      <p className="mb-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                        Modul lain ({siteConfig.catalogComingSoonText}):
                      </p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {upcomingModules.map((mod) => (
                          <div
                            key={mod.id}
                            className="relative flex flex-col justify-between overflow-hidden rounded-lg border border-amber-300/90 bg-amber-50/90 px-2.5 py-2 text-[11px] dark:border-amber-700/80 dark:bg-amber-950/50"
                          >
                            <div className="flex items-center justify-between gap-1 text-slate-700 dark:text-amber-100">
                              <span className="truncate font-semibold">{mod.name}</span>
                              <Lock className="h-3 w-3 shrink-0 text-amber-700 dark:text-amber-300" />
                            </div>
                            <span className="mt-1 text-[9px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                              {siteConfig.catalogComingSoonText}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Pilihan Jumlah Tahun Aktivasi */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/75 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/40">
                    <span className="block text-xs font-bold text-slate-800 dark:text-emerald-100">
                      Pilih Durasi Aktivasi Lisensi (Berapa Tahun?)
                    </span>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {(siteConfig.yearOptions?.length ? siteConfig.yearOptions : [1, 2, 3, 4, 5]).map((yr) => (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => setSelectedYears(yr)}
                          className={`min-h-[38px] rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            selectedYears === yr
                              ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-500 dark:bg-emerald-700'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
                          }`}
                        >
                          {yr} Tahun
                        </button>
                      ))}
                      <div className="ml-auto inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-1.5 py-1 dark:border-emerald-800 dark:bg-emerald-950">
                        <button
                          type="button"
                          aria-label="Kurangi tahun"
                          onClick={() => setSelectedYears((y) => Math.max(1, y - 1))}
                          className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-700 hover:bg-slate-100 dark:text-emerald-200 dark:hover:bg-emerald-900"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          aria-label="Jumlah tahun aktivasi"
                          value={selectedYears}
                          onChange={(e) =>
                            setSelectedYears(Math.max(1, Math.min(20, Number(e.target.value) || 1)))
                          }
                          className="w-10 bg-transparent text-center font-mono text-xs font-bold text-slate-900 focus:outline-none dark:text-white"
                        />
                        <button
                          type="button"
                          aria-label="Tambah tahun"
                          onClick={() => setSelectedYears((y) => Math.min(20, y + 1))}
                          className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-700 hover:bg-slate-100 dark:text-emerald-200 dark:hover:bg-emerald-900"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 font-mono text-[11px] text-slate-600 dark:text-emerald-200/75">
                      Subtotal ({selectedModules.length} modul × {selectedYears} tahun) ={' '}
                      <strong className="text-slate-900 dark:text-white">
                        {formatRupiah(rawSubtotal)}
                      </strong>
                      {(pricingBreakdown.bundleDiscount > 0 || pricingBreakdown.promoDiscount > 0) && (
                        <>
                          {' '}· Total setelah diskon:{' '}
                          <strong className="text-[#064E3B] dark:text-emerald-300">
                            {formatRupiah(totalPrice)}
                          </strong>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {/* Form Data Pembeli */}
                <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/75 p-5 lg:col-span-5 dark:border-emerald-900/60 dark:bg-[#041710]/80">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Data Pembeli &amp; Ringkasan Tagihan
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
                        Email Aktif (Penerima Lisensi) *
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

                  <div className="rounded-lg border border-emerald-700/25 bg-emerald-50/75 p-3 text-xs dark:border-emerald-800 dark:bg-emerald-950/60">
                    <p className="font-bold text-[#064E3B] dark:text-emerald-300">
                      {enabledPaymentMethods.length === 1
                        ? `Metode Pembayaran · ${selectedPayment.id}`
                        : 'Pilih Metode Pembayaran'}
                    </p>
                    {enabledPaymentMethods.length > 1 && (
                      <div className="mt-2 grid gap-1.5">
                        {enabledPaymentMethods.map((pm) => {
                          const active = pm.id === selectedPayment.id;
                          return (
                            <button
                              key={pm.id}
                              type="button"
                              onClick={() => setSelectedPaymentId(pm.id)}
                              className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-[11px] font-semibold transition-colors ${
                                active
                                  ? 'border-[#064E3B] bg-white text-[#064E3B] shadow-xs dark:border-emerald-400 dark:bg-emerald-900 dark:text-white'
                                  : 'border-slate-200 bg-white/70 text-slate-700 hover:border-emerald-400 dark:border-emerald-800 dark:bg-[#041C14] dark:text-emerald-200'
                              }`}
                            >
                              <span>{pm.id}</span>
                              <span className="text-[10px] opacity-75">{pm.tipe || 'Bank'}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <p className="mt-2 font-mono text-sm font-bold text-slate-900 dark:text-white">
                      {selectedPayment.nomorTujuan || '-'}
                    </p>
                    <p className="text-[11px] text-slate-700 dark:text-emerald-100/80">
                      a/n <strong>{selectedPayment.atasNama}</strong>
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Kode Promo / Diskon (Opsional)
                    </label>
                    <div className="mt-1 flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                        placeholder="Contoh: AHASEKOLAH15"
                        className="min-h-[38px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs font-bold uppercase text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                      />
                      {appliedPromoInput ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedPromoInput('');
                            setPromoInput('');
                          }}
                          className="min-h-[38px] rounded-lg border border-rose-300 bg-rose-50 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
                        >
                          Hapus
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setAppliedPromoInput(promoInput.trim().toUpperCase())}
                          className="min-h-[38px] rounded-lg border border-emerald-700 bg-emerald-50 px-3 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-600 dark:bg-emerald-900/60 dark:text-emerald-100"
                        >
                          Terapkan
                        </button>
                      )}
                    </div>
                    {pricingBreakdown.promoError && (
                      <p className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-300">
                        {pricingBreakdown.promoError}
                      </p>
                    )}
                    {pricingBreakdown.appliedPromoCode && (
                      <p className="mt-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        Promo {pricingBreakdown.appliedPromoCode} aktif: {pricingBreakdown.appliedPromoLabel}
                      </p>
                    )}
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
                    <div className="flex items-start justify-between gap-2 text-[11px] text-slate-600 dark:text-emerald-200/75">
                      <span>Modul Dipilih ({selectedModules.length})</span>
                      <span className="text-right font-semibold text-slate-800 dark:text-emerald-100">
                        {selectedModules.map((m) => m.name).join(', ')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-emerald-200/75">
                      <span>Durasi Aktivasi</span>
                      <span className="font-semibold text-slate-800 dark:text-emerald-100">
                        {selectedYears} Tahun ({selectedYears * 12} Bulan)
                      </span>
                    </div>
                    {(pricingBreakdown.bundleDiscount > 0 || pricingBreakdown.promoDiscount > 0) && (
                      <>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-emerald-200/70">
                          <span>Subtotal Normal</span>
                          <span className="font-mono line-through">
                            {formatRupiah(pricingBreakdown.subtotal)}
                          </span>
                        </div>
                        {pricingBreakdown.bundleDiscount > 0 && (
                          <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                            <span>{pricingBreakdown.appliedBundleLabel}</span>
                            <span className="font-mono">-{formatRupiah(pricingBreakdown.bundleDiscount)}</span>
                          </div>
                        )}
                        {pricingBreakdown.promoDiscount > 0 && (
                          <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                            <span>Promo {pricingBreakdown.appliedPromoCode}</span>
                            <span className="font-mono">-{formatRupiah(pricingBreakdown.promoDiscount)}</span>
                          </div>
                        )}
                      </>
                    )}
                    <div className="flex items-baseline justify-between pt-1">
                      <span className="text-xs font-semibold text-slate-600 dark:text-emerald-200/80">
                        Total Tagihan
                      </span>
                      <span className="font-mono text-xl font-bold tabular-nums text-emerald-900 dark:text-emerald-300">
                        {formatRupiah(totalPrice)}
                      </span>
                    </div>
                    <p className="text-[10px] leading-relaxed text-slate-500 dark:text-emerald-200/60">
                      Konfirmasi pesanan otomatis dikirim ke email Anda dari <strong>{adminEmail}</strong>.
                    </p>
                    <button
                      type="submit"
                      disabled={busy}
                      className="mt-2 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60 dark:bg-emerald-700 dark:hover:bg-emerald-600"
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
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                        Bukti Hasil Pemesanan Resmi
                      </p>
                      <p className="mt-0.5 font-mono text-base font-bold text-slate-900 dark:text-white">
                        {activeOrder.order_id}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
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
                      <button
                        type="button"
                        onClick={() => exportOrderReceiptPdf(activeOrder, orderPaymentInfo)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-md bg-[#064E3B] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#065F46]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Unduh Bukti (PDF)</span>
                      </button>
                    </div>
                  </div>
                  {activeOrder.email_sent === false ? (
                    <div className="rounded-lg border border-amber-300 bg-amber-50/90 px-3 py-2 text-[11px] text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                      <p className="font-semibold">
                        Pesanan tercatat. Silakan unduh Bukti PDF di atas karena pengiriman email otomatis belum berhasil.
                      </p>
                      {activeOrder.email_error && (
                        <p className="mt-0.5 opacity-90">Keterangan: {activeOrder.email_error}</p>
                      )}
                    </div>
                  ) : (
                    <p className="rounded-lg border border-emerald-200 bg-white/80 px-3 py-2 text-[11px] text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200">
                      Bukti hasil pemesanan telah dikirim ke email Anda (<strong>{activeOrder.email_pembeli}</strong>)
                      {activeOrder.admin_notified !== false
                        ? ` dan notifikasi telah diteruskan ke ${ADMIN_NOTIFY_EMAILS.join(' & ')}.`
                        : '.'}
                    </p>
                  )}

                  <dl className="space-y-2 border-y border-emerald-900/10 py-3 text-xs dark:border-emerald-800/60">
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-600 dark:text-emerald-200/70">Pembeli</dt>
                      <dd className="text-right font-semibold text-slate-900 dark:text-white">
                        {activeOrder.nama_pembeli}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-600 dark:text-emerald-200/70">Email Konfirmasi</dt>
                      <dd className="text-right font-mono text-[11px] font-semibold text-slate-900 dark:text-white">
                        {activeOrder.email_pembeli}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-600 dark:text-emerald-200/70">Modul Dipesan</dt>
                      <dd className="text-right font-semibold text-slate-900 dark:text-white">
                        <div>{activeOrder.nama_modul || activeOrder.paket_nama}</div>
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-600 dark:text-emerald-200/70">Durasi</dt>
                      <dd className="font-semibold text-slate-900 dark:text-white">
                        {formatOrderDurationLabel(activeOrder.durasi_hari)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-600 dark:text-emerald-200/70">Total Bayar</dt>
                      <dd className="font-mono text-base font-bold tabular-nums text-emerald-900 dark:text-emerald-300">
                        {formatRupiah(activeOrder.total_harga)}
                      </dd>
                    </div>
                  </dl>

                  <div className="space-y-2 rounded-lg border-2 border-[#064E3B]/30 bg-white p-4 text-xs dark:border-emerald-600/60 dark:bg-emerald-950/90">
                    <p className="font-bold text-emerald-900 dark:text-emerald-300">
                      Tujuan Pembayaran Resmi · {orderPaymentInfo.id}
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-lg font-extrabold tracking-wide text-slate-900 dark:text-white">
                        {orderPaymentInfo.nomorTujuan || '-'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyText(
                            (orderPaymentInfo.nomorTujuan || '').replace(/\s+/g, ''),
                            'rek'
                          )
                        }
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-emerald-700/30 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-900 dark:text-emerald-100"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{copiedId === 'rek' ? 'Tersalin' : 'Salin Nomor'}</span>
                      </button>
                    </div>
                    <p className="text-slate-700 dark:text-emerald-100/90">
                      Atas Nama: <strong>{orderPaymentInfo.atasNama}</strong>
                    </p>
                    <p className="text-[11px] leading-relaxed text-slate-500 dark:text-emerald-200/70">
                      {orderPaymentInfo.instruksi}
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
                      Konfirmasi Pembayaran &amp; Upload Bukti Bayar
                    </h2>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Nama Pengirim / Pemilik Rekening BCA *
                    </label>
                    <input
                      type="text"
                      required
                      value={namaPengirim}
                      onChange={(e) => setNamaPengirim(e.target.value)}
                      placeholder="Nama sesuai rekening pengirim"
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      No. Rekening penerima / Nomor Referensi / Jam Transfer *
                    </label>
                    <input
                      type="text"
                      required
                      value={referensiBayar}
                      onChange={(e) => setReferensiBayar(e.target.value)}
                      placeholder="Contoh: BCA-20261222-8812 / Jam 14:30 WIB"
                      className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                    />
                  </div>

                  {/* Upload Bukti Bayar */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Upload Bukti Bayar (JPG / PNG / WEBP / PDF) *
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={(e) => void handleProofFileChange(e)}
                      className="hidden"
                    />

                    {!proofDataUrl ? (
                      <button
                        type="button"
                        disabled={proofUploading}
                        onClick={() => fileInputRef.current?.click()}
                        className="mt-1.5 flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-emerald-700/40 bg-emerald-50/40 px-4 py-6 text-center transition-colors hover:border-emerald-700 hover:bg-emerald-50 dark:border-emerald-700/70 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/40"
                      >
                        {proofUploading ? (
                          <Loader2 className="h-6 w-6 animate-spin text-emerald-700 dark:text-emerald-300" />
                        ) : (
                          <Upload className="h-6 w-6 text-emerald-800 dark:text-emerald-300" />
                        )}
                        <span className="text-xs font-semibold text-slate-800 dark:text-emerald-100">
                          {proofUploading ? 'Memproses file...' : 'Klik untuk pilih foto struk / tangkapan layar m-BCA'}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-emerald-200/60">
                          Gambar otomatis dikompresi · PDF maks. 900 KB
                        </span>
                      </button>
                    ) : (
                      <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-emerald-300 bg-emerald-50/70 p-3 dark:border-emerald-700 dark:bg-emerald-950/60">
                        {proofDataUrl.startsWith('data:image/') ? (
                          <img
                            src={proofDataUrl}
                            alt="Pratinjau bukti bayar"
                            className="h-16 w-16 shrink-0 rounded-lg border border-emerald-200 object-cover dark:border-emerald-700"
                          />
                        ) : (
                          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-emerald-300 bg-white text-emerald-800 dark:border-emerald-700 dark:bg-emerald-900 dark:text-emerald-200">
                            <FileImage className="h-7 w-7" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1 text-xs">
                          <p className="truncate font-bold text-slate-900 dark:text-white">
                            {proofFileName || 'bukti_bayar'}
                          </p>
                          <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                            Bukti bayar siap dikirim
                          </p>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="mt-1 text-[11px] font-semibold text-[#064E3B] hover:underline dark:text-emerald-300"
                          >
                            Ganti file
                          </button>
                        </div>
                        <button
                          type="button"
                          aria-label="Hapus bukti bayar"
                          onClick={() => {
                            setProofDataUrl('');
                            setProofFileName('');
                          }}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/60"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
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

                  <p className="text-[10px] leading-relaxed text-slate-500 dark:text-emerald-200/65">
                    Setelah dikirim, email konfirmasi dikirim ke <strong>{activeOrder.email_pembeli}</strong> dan pemberitahuan + lampiran bukti bayar dikirim ke <strong>{ADMIN_NOTIFY_EMAILS.join(' & ')}</strong>.
                  </p>

                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={resetNewOrder}
                      className="min-h-[44px] rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:text-emerald-100 dark:hover:bg-emerald-900/60"
                    >
                      Buat Pesanan Baru
                    </button>
                    <button
                      type="submit"
                      disabled={busy || proofUploading}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-900 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                    >
                      {busy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      <span>{busy ? 'Mengirim...' : 'Kirim Konfirmasi Pembayaran'}</span>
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
                        (activeOrder.email_sent === false
                          ? `Konfirmasi pembayaran & bukti bayar tersimpan untuk verifikasi admin (email notifikasi tertunda: ${activeOrder.email_error || 'periksa izin MailApp'}).`
                          : `Konfirmasi pembayaran & lampiran bukti bayar Anda telah dikirim ke ${ADMIN_NOTIFY_EMAILS.join(' & ')}.`)}
                      {activeOrder.status === 'Pembayaran Valid' &&
                        'Pesanan & pembayaran Anda telah dinyatakan VALID oleh Admin. Kode lisensi & file Excel VBA (.xlsm) sedang diterbitkan.'}
                      {activeOrder.status === 'Dikonfirmasi' &&
                        (activeOrder.email_sent === false
                          ? 'Pembayaran Anda telah dikonfirmasi! Salin kode lisensi di bawah (pengiriman email tertunda, hubungi admin jika memerlukan lampiran .xlsm).'
                          : 'Pembayaran Anda telah dikonfirmasi! Kode lisensi dan file Excel VBA (.xlsm) telah dikirim ke email Anda.')}
                      {activeOrder.status === 'Ditolak' &&
                        `Pesanan ditolak oleh Admin. Periksa catatan admin di bawah atau hubungi ${adminEmail}.`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => exportOrderReceiptPdf(activeOrder, orderPaymentInfo)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-700/30 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-900 dark:text-emerald-100"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Bukti Pemesanan (PDF)</span>
                    </button>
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
                      <span>Pesan Modul Lain</span>
                    </button>
                  </div>
                </div>

                {activeOrder.status === 'Dikonfirmasi' && activeOrder.license_key && (
                  <div className="mt-5 space-y-3 rounded-xl border border-emerald-400 bg-white p-4 shadow-sm dark:border-emerald-600 dark:bg-emerald-900/60">
                    <div>
                      <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                        Kode Lisensi Aktif ({activeOrder.nama_modul || activeOrder.paket_nama}):
                      </p>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                        <code className="font-mono text-lg font-bold tracking-wider text-emerald-950 dark:text-white">
                          {activeOrder.license_key}
                        </code>
                        <button
                          type="button"
                          onClick={() => void handleCopyText(activeOrder.license_key, 'license_key')}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 dark:bg-emerald-600"
                        >
                          {copiedId === 'license_key' ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                          <span>{copiedId === 'license_key' ? 'Tersalin' : 'Salin Kode Lisensi'}</span>
                        </button>
                      </div>
                    </div>
                    {activeOrder.file_modul_url && /^https?:\/\//i.test(activeOrder.file_modul_url.trim()) && (
                      <a
                        href={activeOrder.file_modul_url.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-600 bg-emerald-50 px-4 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-400 dark:bg-emerald-950 dark:text-emerald-200"
                      >
                        <Download className="h-4 w-4" />
                        <span>Download File Modul</span>
                      </a>
                    )}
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
                    <dt className="text-slate-500 dark:text-emerald-200/70">Modul &amp; Durasi</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900 dark:text-white">
                      {activeOrder.nama_modul || activeOrder.paket_nama}
                      <div className="text-[11px] text-[#065F46] dark:text-emerald-300">
                        {formatOrderDurationLabel(activeOrder.durasi_hari)}
                      </div>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-emerald-200/70">Transfer &amp; Bukti Bayar</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white">
                      BANK BCA · {activeOrder.referensi_pembayaran || '-'}
                      {activeOrder.bukti_bayar && (
                        <div className="mt-0.5 font-sans text-[11px] text-emerald-700 dark:text-emerald-300">
                          Lampiran: {activeOrder.bukti_bayar_nama || 'bukti_bayar'}
                        </div>
                      )}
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
                  activeOrder.status === 'Ditolak' ? (
                    <div className="mt-3 rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100">
                      <p className="font-bold uppercase tracking-wide text-[11px] text-rose-700 dark:text-rose-300">
                        Alasan Penolakan dari Admin
                      </p>
                      <p className="mt-1 leading-relaxed">{activeOrder.catatan_admin}</p>
                    </div>
                  ) : (
                    <p className="mt-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100">
                      <strong>Catatan Admin:</strong> {activeOrder.catatan_admin}
                    </p>
                  )
                )}
              </div>
            )}
          </div>
        ) : subView === 'renew' ? (
          /* Tab Perpanjang Masa Aktif Mandiri */
          <div className="mt-6 space-y-6">
            <div className="rounded-xl border border-emerald-900/15 bg-emerald-50/50 p-5 dark:border-emerald-800/60 dark:bg-emerald-950/40">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                01. Cek Kode Lisensi Aktif Anda
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-emerald-200/75">
                Masukkan kode lisensi yang sudah dimiliki untuk memperpanjang masa aktif (1–3 tahun).
              </p>

              <form onSubmit={handleLookupRenewalLicense} className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="text"
                  value={renewKeyInput}
                  onChange={(e) => setRenewKeyInput(e.target.value.toUpperCase())}
                  placeholder="Contoh: AHA111-K92M-X4LP"
                  className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm font-bold uppercase tracking-wider text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={renewLookupBusy}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-emerald-900 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 dark:bg-emerald-700"
                >
                  {renewLookupBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                  <span>{renewLookupBusy ? 'Memeriksa...' : 'Cek Lisensi'}</span>
                </button>
              </form>

              {renewLookupError && (
                <p className="mt-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-200">
                  {renewLookupError}
                </p>
              )}

              {renewLookupInfo && (
                <div className="mt-4 grid gap-3 rounded-xl border border-emerald-300 bg-white p-4 text-xs sm:grid-cols-4 dark:border-emerald-700 dark:bg-[#041710]">
                  <div>
                    <span className="text-slate-500 dark:text-emerald-200/70">Kode Lisensi</span>
                    <p className="mt-0.5 font-mono font-bold text-emerald-900 dark:text-emerald-300">
                      {renewLookupInfo.license_key}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-emerald-200/70">Pemilik / Klien</span>
                    <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
                      {renewLookupInfo.nama_klien || '-'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-emerald-200/70">Masa Aktif Saat Ini</span>
                    <p className="mt-0.5 font-mono font-bold text-slate-900 dark:text-white">
                      {renewLookupInfo.expired_date || 'Selamanya'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-emerald-200/70">Kuota Perangkat</span>
                    <p className="mt-0.5 font-mono font-bold text-slate-900 dark:text-white">
                      {renewLookupInfo.used_slots} / {renewLookupInfo.max_slots} Perangkat
                    </p>
                  </div>
                </div>
              )}
            </div>

            {renewLookupInfo && (
              <form onSubmit={handleCreateRenewalOrder} className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/75 p-5 lg:col-span-6 dark:border-emerald-900/60 dark:bg-emerald-950/40">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    02. Pilih Tambahan Durasi Perpanjangan
                  </h3>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Perpanjang Masa Aktif
                    </label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {[1, 2, 3].map((yr) => (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => setRenewYears(yr)}
                          className={`min-h-[38px] rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            renewYears === yr
                              ? 'border-emerald-800 bg-emerald-900 text-white dark:border-emerald-500 dark:bg-emerald-700'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
                          }`}
                        >
                          +{yr} Tahun
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Kode Promo (Opsional)
                    </label>
                    <div className="mt-1 flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                        placeholder="Contoh: AHASEKOLAH15"
                        className="min-h-[38px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs font-bold uppercase text-slate-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                      />
                      {appliedPromoInput ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedPromoInput('');
                            setPromoInput('');
                          }}
                          className="min-h-[38px] rounded-lg border border-rose-300 bg-rose-50 px-3 text-xs font-semibold text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
                        >
                          Hapus
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setAppliedPromoInput(promoInput.trim().toUpperCase())}
                          className="min-h-[38px] rounded-lg border border-emerald-700 bg-emerald-50 px-3 text-xs font-semibold text-emerald-900 dark:border-emerald-600 dark:bg-emerald-900/60 dark:text-emerald-100"
                        >
                          Terapkan
                        </button>
                      )}
                    </div>
                    {renewPricingBreakdown.promoError && (
                      <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-300">
                        {renewPricingBreakdown.promoError}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-3.5 rounded-xl border border-slate-200 bg-slate-50/75 p-5 lg:col-span-6 dark:border-emerald-900/60 dark:bg-[#041710]/80">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    03. Konfirmasi Kontak &amp; Tagihan Pembaruan
                  </h3>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Nama Pembeli / Klien *
                    </label>
                    <input
                      type="text"
                      required
                      value={namaPembeli}
                      onChange={(e) => setNamaPembeli(e.target.value)}
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                        Email Konfirmasi *
                      </label>
                      <input
                        type="email"
                        required
                        value={emailPembeli}
                        onChange={(e) => setEmailPembeli(e.target.value)}
                        placeholder="nama@email.com"
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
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
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                      />
                    </div>
                  </div>

                  {errorMsg && (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-200">
                      {errorMsg}
                    </div>
                  )}

                  <div className="space-y-1 border-t border-slate-200 pt-3 dark:border-emerald-900/60">
                    {renewPricingBreakdown.promoDiscount > 0 && (
                      <div className="flex justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        <span>Promo {renewPricingBreakdown.appliedPromoCode}</span>
                        <span className="font-mono">-{formatRupiah(renewPricingBreakdown.promoDiscount)}</span>
                      </div>
                    )}
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs font-semibold text-slate-600 dark:text-emerald-200/80">
                        Total Pembayaran
                      </span>
                      <span className="font-mono text-xl font-bold tabular-nums text-emerald-900 dark:text-emerald-300">
                        {formatRupiah(renewPricingBreakdown.finalTotal)}
                      </span>
                    </div>
                    <button
                      type="submit"
                      disabled={busy || renewYears <= 0}
                      className="mt-2 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 dark:bg-emerald-700"
                    >
                      {busy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ArrowRight className="h-4 w-4" />
                      )}
                      <span>{busy ? 'Memproses...' : 'Buat Order Pembaruan & Lanjut Bayar'}</span>
                    </button>
                  </div>
                </div>
              </form>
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
                  placeholder="Cari berdasarkan Order ID (ORD.AHA-...), Email, atau No. WhatsApp..."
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
                          {ord.nama_pembeli} — {ord.nama_modul || ord.paket_nama}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-600 dark:text-emerald-200/75">
                          Durasi: {formatOrderDurationLabel(ord.durasi_hari)}
                        </p>
                        <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-emerald-800 dark:text-emerald-300">
                          {formatRupiah(ord.total_harga)} · BANK BCA {ord.bukti_bayar ? '· Bukti terlampir' : ''}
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
                            <span>Upload Bukti Bayar</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {ord.status === 'Dikonfirmasi' && ord.license_key && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 dark:border-emerald-700 dark:bg-emerald-900/50">
                        <div className="flex flex-wrap items-center gap-2">
                          <KeyRound className="h-4 w-4 text-emerald-800 dark:text-emerald-300" />
                          <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-100">
                            Lisensi Aktif:
                          </span>
                          <code className="font-mono text-sm font-bold text-emerald-950 dark:text-white">
                            {ord.license_key}
                          </code>
                        </div>
                        <div className="flex items-center gap-3">
                          {ord.file_modul_url && /^https?:\/\//i.test(ord.file_modul_url.trim()) && (
                            <a
                              href={ord.file_modul_url.trim()}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-bold text-[#064E3B] hover:underline dark:text-emerald-300"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>File Modul</span>
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleCopyText(ord.license_key, ord.order_id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-900 hover:underline dark:text-emerald-200"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            <span>{copiedId === ord.order_id ? 'Disalin' : 'Salin'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                    {ord.catatan_admin && (
                      ord.status === 'Ditolak' ? (
                        <div className="mt-2 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100">
                          <strong>Alasan Penolakan:</strong> {ord.catatan_admin}
                        </div>
                      ) : (
                        <p className="mt-2 text-xs text-slate-600 dark:text-emerald-200/80">
                          <strong>Catatan Admin:</strong> {ord.catatan_admin}
                        </p>
                      )
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {subView === 'portal' && (
          <div className="mt-6 space-y-6">
            <div className="rounded-xl border border-emerald-200 bg-[#F2F7F4] p-5 dark:border-emerald-800/70 dark:bg-[#031A12]">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#064E3B] text-white">
                  <Download className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Portal Pembeli — Unduh Ulang File Modul
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-emerald-100/75">
                    Masukkan <strong>Kode Lisensi</strong> dan <strong>Email pembeli</strong> yang digunakan saat pemesanan untuk membuka kembali tautan unduhan file Excel VBA (<span className="font-mono">.xlsm</span>) Anda.
                  </p>
                </div>
              </div>

              <form onSubmit={(e) => void handlePortalVerify(e)} className="mt-5 grid gap-4 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="portal-license-key"
                    className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
                  >
                    Kode Lisensi *
                  </label>
                  <div className="relative mt-1.5">
                    <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="portal-license-key"
                      type="text"
                      required
                      value={portalKeyInput}
                      onChange={(e) => {
                        setPortalKeyInput(e.target.value.toUpperCase());
                        setPortalError('');
                      }}
                      placeholder="Contoh: AHA111-XXXX-XXXX"
                      className="min-h-[44px] w-full rounded-lg border border-emerald-200 bg-white pl-9 pr-3.5 font-mono text-sm font-semibold uppercase text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="portal-buyer-email"
                    className="block text-xs font-semibold text-slate-700 dark:text-emerald-100"
                  >
                    Email Pembeli *
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="portal-buyer-email"
                      type="email"
                      required
                      value={portalEmailInput}
                      onChange={(e) => {
                        setPortalEmailInput(e.target.value);
                        setPortalError('');
                      }}
                      placeholder="nama@email.com"
                      className="min-h-[44px] w-full rounded-lg border border-emerald-200 bg-white pl-9 pr-3.5 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-2">
                  <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-emerald-200/70">
                    <Lock className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                    <span>Data dilindungi verifikasi ganda Kode Lisensi &amp; Email pembeli.</span>
                  </p>
                  <button
                    type="submit"
                    disabled={portalBusy}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#064E3B] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60 whitespace-nowrap"
                  >
                    {portalBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                    <span>
                      {portalBusy ? 'Memverifikasi...' : 'Verifikasi & Tampilkan Link Unduhan'}
                    </span>
                  </button>
                </div>
              </form>
            </div>

            {portalError && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>{portalError}</span>
              </div>
            )}

            {portalResult && portalResult.license && (
              <div className="space-y-4 rounded-xl border border-emerald-300 bg-white p-5 shadow-sm dark:border-emerald-700 dark:bg-[#062117]">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-emerald-100 pb-4 dark:border-emerald-900/70">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Lisensi Terverifikasi</span>
                    </div>
                    <h3 className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white">
                      {portalResult.license.license_key}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-emerald-100/80">
                      Pemilik: <strong>{portalResult.license.nama_klien || '-'}</strong>
                      {portalResult.order_id ? ` · Pesanan: ${portalResult.order_id}` : ''}
                    </p>
                  </div>

                  <div className="text-left text-xs sm:text-right">
                    <p className="font-semibold text-slate-800 dark:text-emerald-100">
                      Status:{' '}
                      <span
                        className={
                          portalResult.license.status === 'Aktif'
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-amber-700 dark:text-amber-300'
                        }
                      >
                        {portalResult.license.status}
                      </span>
                    </p>
                    <p className="mt-0.5 text-slate-600 dark:text-emerald-200/75">
                      Masa Berlaku:{' '}
                      <strong>{portalResult.license.expired_date || 'Selamanya'}</strong>
                    </p>
                    <p className="mt-0.5 text-slate-600 dark:text-emerald-200/75">
                      Slot Perangkat:{' '}
                      <strong>
                        {portalResult.license.used_slots}/{portalResult.license.max_slots}
                      </strong>
                    </p>
                  </div>
                </div>

                {portalResult.downloads.length > 0 ? (
                  <div className="space-y-3">
                    <p className="text-xs font-bold text-slate-800 dark:text-emerald-100">
                      Tautan Unduhan Resmi ({portalResult.downloads.length} file):
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {portalResult.downloads.map((item, idx) => (
                        <div
                          key={`${item.url}-${idx}`}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-200 bg-[#F2F7F4] p-4 dark:border-emerald-800 dark:bg-[#031A12]"
                        >
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                              {item.source}
                            </p>
                            <p className="mt-1 break-all text-xs font-semibold text-slate-900 dark:text-white">
                              {item.filename}
                            </p>
                          </div>
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46]"
                          >
                            <Download className="h-4 w-4" />
                            <span>Unduh via {item.source}</span>
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100">
                    {portalResult.message} Hubungi <strong>{adminEmail}</strong> bila membutuhkan tautan baru.
                  </div>
                )}

                <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-4 py-3 text-[11px] leading-relaxed text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-100">
                  <strong>Catatan Pembukaan File:</strong> Setelah mengunduh file <span className="font-mono">.xlsm</span>, klik kanan file &rarr; <strong>Properties</strong> &rarr; centang <strong>Unblock</strong> &rarr; <strong>OK</strong>. Jika makro belum diaktifkan, sheet <strong>Panduan_Unblock</strong> di dalam Excel akan membantu langkah demi langkah.
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
