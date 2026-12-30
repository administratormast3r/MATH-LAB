import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  HelpCircle,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  downloadCatalogSheetXlsm,
  downloadCombinedLicenseWorkbookXlsm,
  getActiveEntriesForLicense,
  type CatalogSheetEntry,
  type LicenseWorkbookMeta,
} from '../data/catalogSheetGenerator';
import { MODULE_CATALOG_GROUPS, OFFICIAL_ADMIN_EMAIL } from '../data/productCatalog';
import {
  buyerRedownloadByLicenseAndEmail,
  getSavedGasUrl,
  type BuyerRedownloadResult,
} from '../services/licenseApi';
import { formatDateIndo } from '../services/dateFormat';
import { DEFAULT_REDOWNLOAD_PORTAL, useSiteConfig } from '../services/siteConfig';

interface BuyerRedownloadPortalViewProps {
  dbMode: 'gas' | 'demo';
  embedded?: boolean;
  backLabel?: string;
  onBack?: () => void;
  onOpenRenew?: (licenseKey?: string) => void;
}

function isSafeDownloadUrl(raw?: string): boolean {
  const value = String(raw || '').trim();
  if (!value) return false;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:') return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export const BuyerRedownloadPortalView: React.FC<BuyerRedownloadPortalViewProps> = ({
  dbMode,
  embedded = false,
  backLabel = 'Kembali ke Beranda',
  onBack,
  onOpenRenew,
}) => {
  const siteConfig = useSiteConfig();
  const portalCfg = {
    ...DEFAULT_REDOWNLOAD_PORTAL,
    ...(siteConfig.redownloadPortal || {}),
  };
  const adminEmail = siteConfig.adminEmail || OFFICIAL_ADMIN_EMAIL;
  const gasUrl = getSavedGasUrl();

  const [licenseKeyInput, setLicenseKeyInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [result, setResult] = useState<BuyerRedownloadResult | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [autoDownloading, setAutoDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');
  const [downloadSuccess, setDownloadSuccess] = useState('');
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const autoDownloadRunRef = useRef(0);

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockoutSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutSeconds]);

  const liveGroups = useMemo(
    () =>
      Array.isArray(siteConfig.catalogGroups) && siteConfig.catalogGroups.length > 0
        ? siteConfig.catalogGroups
        : MODULE_CATALOG_GROUPS,
    [siteConfig.catalogGroups]
  );

  const prefixConfig = useMemo(
    () => ({
      groupPrefixes: siteConfig.groupPrefixes || {},
      moduleSegmentPrefixes: siteConfig.moduleSegmentPrefixes || {},
      subTopicPrefixes: siteConfig.subTopicPrefixes || {},
      modulePrefixes: siteConfig.modulePrefixes || {},
    }),
    [
      siteConfig.groupPrefixes,
      siteConfig.moduleSegmentPrefixes,
      siteConfig.subTopicPrefixes,
      siteConfig.modulePrefixes,
    ]
  );

  const verifiedActiveData = useMemo(() => {
    const lic = result?.license;
    if (!lic) return { moduleEntries: [], allEntries: [] };
    return getActiveEntriesForLicense(
      lic.kode_modul,
      lic.allowed_labs,
      liveGroups,
      prefixConfig
    );
  }, [result, liveGroups, prefixConfig]);

  const isLicenseExpiredDate = (exp?: string): boolean => {
    if (!exp || exp.toLowerCase() === 'selamanya') return false;
    const t = Date.parse(exp);
    return Number.isFinite(t) && t < Date.now() - 86400000;
  };

  const isLicenseUsableForDownload = (status?: string, expiredDate?: string): boolean => {
    const s = String(status || '').trim().toLowerCase();
    if (s === 'diblokir' || s === 'nonaktif' || s === 'blokir') return false;
    if (!portalCfg.allowExpiredDownload && isLicenseExpiredDate(expiredDate)) return false;
    return true;
  };

  const buildBuyerWorkbookMeta = (
    lic?: NonNullable<BuyerRedownloadResult['license']>
  ): LicenseWorkbookMeta => {
    const target = lic || result?.license;
    return {
      // Sengaja tidak mengisi licenseKey agar pembeli memasukkan kode lisensi sendiri di Gerbang_Akses
      clientName: target?.nama_klien || '',
      expiredDate: target?.expired_date || 'Selamanya',
      adminPassword: siteConfig.excelAdminPassword,
      adminDirectMode: false,
    };
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyError('');
    setDownloadError('');
    setDownloadSuccess('');
    setAutoDownloading(false);
    setResult(null);

    const cleanKey = licenseKeyInput.trim().toUpperCase();
    const cleanEmail = emailInput.trim().toLowerCase();
    if (!cleanKey || !cleanEmail) {
      setVerifyError('Kode Lisensi dan Email pembeli wajib diisi keduanya.');
      return;
    }

    const runId = ++autoDownloadRunRef.current;
    setVerifying(true);
    let verifiedRes: BuyerRedownloadResult | null = null;
    try {
      const res = await buyerRedownloadByLicenseAndEmail(cleanKey, cleanEmail, dbMode, gasUrl, {
        rateLimitEnabled: portalCfg.rateLimitEnabled,
        maxFailedAttempts: portalCfg.maxFailedAttempts,
        lockoutMinutes: portalCfg.lockoutMinutes,
        logRedownloads: portalCfg.logRedownloads,
      });
      if (runId !== autoDownloadRunRef.current) return;
      if (!res.success || !res.license) {
        if (res.rate_limited && res.retry_after_seconds && res.retry_after_seconds > 0) {
          setLockoutSeconds(Math.ceil(res.retry_after_seconds));
        }
        setVerifyError(res.message);
        return;
      }
      setLockoutSeconds(0);
      verifiedRes = res;
      setResult(res);
    } catch (err) {
      if (runId !== autoDownloadRunRef.current) return;
      setVerifyError(
        err instanceof Error ? err.message : 'Gagal memverifikasi lisensi. Coba beberapa saat lagi.'
      );
      return;
    } finally {
      if (runId === autoDownloadRunRef.current) setVerifying(false);
    }

    // Unduh otomatis file Excel (.xlsm) hanya jika diaktifkan admin, verifikasi ganda berhasil & lisensi layak unduh
    if (
      !portalCfg.autoDownloadAfterVerify ||
      !verifiedRes?.license ||
      !isLicenseUsableForDownload(verifiedRes.license.status, verifiedRes.license.expired_date)
    ) {
      return;
    }
    const activeData = getActiveEntriesForLicense(
      verifiedRes.license.kode_modul,
      verifiedRes.license.allowed_labs,
      liveGroups,
      prefixConfig
    );
    if (activeData.moduleEntries.length === 0) return;

    const meta = buildBuyerWorkbookMeta(verifiedRes.license);
    setAutoDownloading(true);
    try {
      if (activeData.moduleEntries.length === 1) {
        const singleEntry = activeData.moduleEntries[0];
        const subEntries = activeData.allEntries.filter(
          (item) => item.moduleCode === singleEntry.moduleCode && item.level === 'subtopic'
        );
        setDownloadingId(singleEntry.id);
        await downloadCatalogSheetXlsm(singleEntry, gasUrl, meta, subEntries);
        if (runId !== autoDownloadRunRef.current) return;
        setDownloadSuccess(
          `Verifikasi berhasil! File Excel "${singleEntry.canonicalName}.xlsm" sedang diunduh otomatis. Jika unduhan tidak berjalan di browser Anda, gunakan tombol di bawah ini.`
        );
      } else {
        setDownloadingId('__combined__');
        await downloadCombinedLicenseWorkbookXlsm(activeData.allEntries, gasUrl, meta);
        if (runId !== autoDownloadRunRef.current) return;
        setDownloadSuccess(
          'Verifikasi berhasil! File Excel gabungan (.xlsm) sedang diunduh otomatis. Jika unduhan tidak berjalan di browser Anda, gunakan tombol per modul di bawah ini.'
        );
      }
    } catch (err) {
      if (runId !== autoDownloadRunRef.current) return;
      setDownloadError(
        err instanceof Error
          ? `Verifikasi berhasil, tetapi unduhan otomatis gagal: ${err.message}. Silakan coba tombol unduh di bawah.`
          : 'Verifikasi berhasil, tetapi unduhan otomatis gagal. Silakan coba tombol unduh di bawah.'
      );
    } finally {
      if (runId === autoDownloadRunRef.current) {
        setDownloadingId(null);
        setAutoDownloading(false);
      }
    }
  };

  const handleReset = () => {
    autoDownloadRunRef.current += 1;
    setResult(null);
    setVerifyError('');
    setDownloadError('');
    setDownloadSuccess('');
    setAutoDownloading(false);
    setDownloadingId(null);
    setLicenseKeyInput('');
    setEmailInput('');
  };

  const handleCopyKey = async (keyText: string) => {
    try {
      await navigator.clipboard.writeText(keyText);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 1800);
    } catch {
      // Abaikan jika clipboard ditolak browser
    }
  };

  const handleDownloadModuleXlsm = async (
    entry: CatalogSheetEntry,
    subEntries: CatalogSheetEntry[]
  ) => {
    if (
      !result?.license ||
      !isLicenseUsableForDownload(result.license.status, result.license.expired_date)
    ) {
      return;
    }
    setDownloadError('');
    setDownloadSuccess('');
    setDownloadingId(entry.id);
    try {
      await downloadCatalogSheetXlsm(entry, gasUrl, buildBuyerWorkbookMeta(), subEntries);
      setDownloadSuccess(
        `File Excel "${entry.canonicalName}.xlsm" berhasil dibuat dan mulai diunduh.`
      );
    } catch (err) {
      setDownloadError(
        err instanceof Error
          ? `Gagal membuat file Excel (.xlsm): ${err.message}`
          : 'Gagal membuat file Excel (.xlsm).'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadCombinedXlsm = async () => {
    if (
      !result?.license ||
      !isLicenseUsableForDownload(result.license.status, result.license.expired_date)
    ) {
      return;
    }
    setDownloadError('');
    setDownloadSuccess('');
    setDownloadingId('__combined__');
    try {
      await downloadCombinedLicenseWorkbookXlsm(
        verifiedActiveData.allEntries,
        gasUrl,
        buildBuyerWorkbookMeta()
      );
      setDownloadSuccess('File Excel gabungan (.xlsm) berhasil dibuat dan mulai diunduh.');
    } catch (err) {
      setDownloadError(
        err instanceof Error
          ? `Gagal membuat file gabungan (.xlsm): ${err.message}`
          : 'Gagal membuat file gabungan (.xlsm).'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const safeArchiveDownloads = useMemo(
    () => (result?.downloads || []).filter((item) => isSafeDownloadUrl(item.url)),
    [result?.downloads]
  );

  const serverResmiDownloads = useMemo(
    () => safeArchiveDownloads.filter((item) => item.source === 'Server Resmi'),
    [safeArchiveDownloads]
  );

  const googleDriveDownloads = useMemo(
    () => safeArchiveDownloads.filter((item) => item.source === 'Google Drive'),
    [safeArchiveDownloads]
  );

  const isExpired = isLicenseExpiredDate(result?.license?.expired_date);
  const isBlockedStatus = (() => {
    const s = String(result?.license?.status || '').trim().toLowerCase();
    return s === 'diblokir' || s === 'nonaktif' || s === 'blokir';
  })();

  const canDirectDownload =
    Boolean(result?.license) &&
    isLicenseUsableForDownload(result?.license?.status, result?.license?.expired_date);

  if (!portalCfg.enabled) {
    const disabledBody = (
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-emerald-900/60">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white shadow-sm">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                Portal Mandiri Pembeli · {siteConfig.brandName}
              </p>
              <h1 className="mt-0.5 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                {portalCfg.portalTitle}
              </h1>
            </div>
          </div>
          {!embedded && onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100 whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{backLabel}</span>
            </button>
          )}
        </div>
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm leading-relaxed text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100">
          <p className="font-bold">Portal Sedang Dinonaktifkan Sementara</p>
          <p className="mt-1.5 text-xs leading-relaxed">{portalCfg.disabledMessage}</p>
          <p className="mt-3 text-xs">
            Kontak admin resmi: <strong className="break-all">{adminEmail}</strong>
          </p>
        </div>
      </div>
    );
    if (embedded) return disabledBody;
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
        <div className="rounded-2xl border border-emerald-900/15 bg-white/95 p-6 shadow-2xl backdrop-blur-xl sm:p-8 dark:border-emerald-800/60 dark:bg-[#062117]/95">
          {disabledBody}
        </div>
      </div>
    );
  }

  const body = (
    <div className="space-y-6">
      {/* Header khusus Portal Pembeli (tanpa distraksi harga/checkout) */}
      {!embedded && (
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5 dark:border-emerald-900/60">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#064E3B] text-white shadow-sm">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                Portal Mandiri Pembeli · {siteConfig.brandName}
              </p>
              <h1 className="mt-0.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                {portalCfg.portalTitle}
              </h1>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600 dark:text-emerald-100/75">
                {portalCfg.portalSubtitle}
              </p>
            </div>
          </div>

          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100 dark:hover:bg-emerald-900/60 whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{backLabel}</span>
            </button>
          )}
        </div>
      )}

      {portalCfg.buyerNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs leading-relaxed text-emerald-950 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-100">
          {portalCfg.buyerNotice}
        </div>
      )}

      {/* Form Verifikasi Ganda — file tidak ditampilkan sebelum email & kode lisensi terverifikasi */}
      {!(result?.success && result?.license) ? (
        <div className="grid gap-6 lg:grid-cols-5">
          <section className="rounded-xl border border-emerald-200 bg-[#F2F7F4] p-5 sm:p-6 lg:col-span-3 dark:border-emerald-800/70 dark:bg-[#031A12]">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              <span>Verifikasi Identitas Lisensi</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-emerald-100/75">
              Masukkan <strong>Kode Lisensi</strong> dan <strong>Email</strong> yang terdaftar pada lisensi aktif Anda.
            </p>

            <form onSubmit={(e) => void handleVerify(e)} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="buyer-portal-key"
                  className="block text-xs font-semibold text-slate-800 dark:text-emerald-100"
                >
                  Kode Lisensi *
                </label>
                <div className="relative mt-1.5">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="buyer-portal-key"
                    type="text"
                    required
                    autoComplete="off"
                    value={licenseKeyInput}
                    onChange={(e) => {
                      setLicenseKeyInput(e.target.value.toUpperCase());
                      setVerifyError('');
                      if (result) setResult(null);
                    }}
                    placeholder="Contoh: AHA111-XXXX-XXXX"
                    className="min-h-[46px] w-full rounded-lg border border-emerald-200 bg-white pl-10 pr-3.5 font-mono text-sm font-bold uppercase tracking-wide text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="buyer-portal-email"
                  className="block text-xs font-semibold text-slate-800 dark:text-emerald-100"
                >
                  Email Pembeli *
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="buyer-portal-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      setVerifyError('');
                      if (result) setResult(null);
                    }}
                    placeholder="email-pembeli@domain.com"
                    className="min-h-[46px] w-full rounded-lg border border-emerald-200 bg-white pl-10 pr-3.5 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-[#062117] dark:text-white"
                  />
                </div>
              </div>

              {verifyError && (
                <div className="flex items-start gap-2.5 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>{verifyError}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-emerald-200/70">
                  <Lock className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>Data pembeli lain tidak pernah ditampilkan.</span>
                </p>
                <button
                  type="submit"
                  disabled={verifying || lockoutSeconds > 0}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#064E3B] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-60 sm:w-auto whitespace-nowrap"
                >
                  {verifying ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : lockoutSeconds > 0 ? (
                    <Lock className="h-4 w-4" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  <span>
                    {verifying
                      ? 'Memverifikasi...'
                      : lockoutSeconds > 0
                        ? `Terkunci (${Math.floor(lockoutSeconds / 60)}:${String(lockoutSeconds % 60).padStart(2, '0')})`
                        : portalCfg.autoDownloadAfterVerify
                          ? 'Verifikasi & Unduh Otomatis'
                          : 'Verifikasi & Buka Unduhan'}
                  </span>
                </button>
              </div>
            </form>
          </section>

          <aside className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2 dark:border-emerald-800/60 dark:bg-[#062117]/80">
            <div>
              <h2 className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                <HelpCircle className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                <span>Panduan Singkat Unduh Ulang</span>
              </h2>
              <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-emerald-100/80">
                <li className="flex gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-900 dark:bg-emerald-900 dark:text-emerald-200">
                    1
                  </span>
                  <span>
                    Siapkan <strong>Kode Lisensi</strong> (misal dari email konfirmasi atau catatan Anda) dan <strong>Email</strong> saat memesan.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-900 dark:bg-emerald-900 dark:text-emerald-200">
                    2
                  </span>
                  <span>
                    {portalCfg.autoDownloadAfterVerify ? (
                      <>
                        Setelah terverifikasi, file <strong>Excel (.xlsm)</strong> terbaru akan <strong>diunduh otomatis</strong>.
                      </>
                    ) : (
                      <>
                        Setelah terverifikasi, tombol unduh file <strong>Excel (.xlsm)</strong> terbaru akan ditampilkan.
                      </>
                    )}
                    {portalCfg.showArchiveLinks && ' Tautan cadangan (Google Drive / Server Resmi) juga ditampilkan bila tersedia.'}
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-900 dark:bg-emerald-900 dark:text-emerald-200">
                    3
                  </span>
                  <span>
                    Sebelum membuka di Excel Windows, klik kanan file &rarr; <strong>Properties</strong> &rarr; centang <strong>Unblock</strong> &rarr; <strong>OK</strong>, lalu masukkan kode lisensi Anda secara manual.
                  </span>
                </li>
              </ol>
            </div>

            <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5 text-[11px] text-emerald-950 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-200">
              Butuh bantuan menemukan kode lisensi? Hubungi{' '}
              <strong className="break-all">{adminEmail}</strong>.
            </div>
          </aside>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Ringkasan Lisensi Terverifikasi */}
          <div className="rounded-xl border border-emerald-300 bg-white p-5 shadow-xs dark:border-emerald-700 dark:bg-[#062117]">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-emerald-100 pb-4 dark:border-emerald-900/70">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Lisensi &amp; Email Terverifikasi</span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <h2 className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                    {result.license.license_key}
                  </h2>
                  <button
                    type="button"
                    onClick={() => void handleCopyKey(result.license!.license_key)}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-[#031A12] dark:text-emerald-200"
                  >
                    {copiedKey ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedKey ? 'Tersalin' : 'Salin'}</span>
                  </button>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-emerald-100/80">
                  Pemilik: <strong>{result.license.nama_klien || '-'}</strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onOpenRenew && portalCfg.showRenewShortcut && (
                  <button
                    type="button"
                    onClick={() => onOpenRenew(result.license!.license_key)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-[#092C1F] dark:text-emerald-100 whitespace-nowrap"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Perpanjang Lisensi</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:bg-[#031A12] dark:text-emerald-100 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Cek Lisensi Lain</span>
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-emerald-200/80 bg-[#F2F7F4] px-3.5 py-2.5 dark:border-emerald-800/70 dark:bg-[#031A12]">
                <p className="text-[11px] font-medium text-slate-500 dark:text-emerald-200/70">
                  Status Lisensi
                </p>
                <p
                  className={`mt-0.5 text-sm font-bold ${
                    canDirectDownload && !isExpired
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {isExpired ? 'Kedaluwarsa' : result.license.status}
                </p>
              </div>
              <div className="rounded-lg border border-emerald-200/80 bg-[#F2F7F4] px-3.5 py-2.5 dark:border-emerald-800/70 dark:bg-[#031A12]">
                <p className="text-[11px] font-medium text-slate-500 dark:text-emerald-200/70">
                  Masa Berlaku Hingga
                </p>
                <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                  {result.license.expired_date ? formatDateIndo(result.license.expired_date) : 'Selamanya'}
                </p>
              </div>
              <div className="rounded-lg border border-emerald-200/80 bg-[#F2F7F4] px-3.5 py-2.5 dark:border-emerald-800/70 dark:bg-[#031A12]">
                <p className="text-[11px] font-medium text-slate-500 dark:text-emerald-200/70">
                  Slot Perangkat Terpakai
                </p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                  {result.license.used_slots} / {result.license.max_slots} Perangkat
                </p>
              </div>
            </div>
          </div>

          {isBlockedStatus && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>
                Lisensi Anda saat ini berstatus <strong>{result.license.status}</strong>, sehingga unduhan mandiri dinonaktifkan sementara. Silakan hubungi <strong>{adminEmail}</strong> untuk bantuan.
              </span>
            </div>
          )}

          {!isBlockedStatus && isExpired && !portalCfg.allowExpiredDownload && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                Masa aktif lisensi Anda telah berakhir pada <strong>{formatDateIndo(result.license.expired_date)}</strong>. Unduhan ulang untuk lisensi kedaluwarsa saat ini dinonaktifkan — silakan perpanjang masa aktif lisensi terlebih dahulu atau hubungi <strong>{adminEmail}</strong>.
              </span>
            </div>
          )}

          {canDirectDownload && isExpired && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                Masa aktif lisensi Anda telah berakhir pada <strong>{formatDateIndo(result.license.expired_date)}</strong>. Anda tetap dapat mengunduh file Excel, tetapi aktivasi di Excel memerlukan perpanjangan masa aktif terlebih dahulu.
              </span>
            </div>
          )}

          {autoDownloading && (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-100">
              <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-emerald-700 dark:text-emerald-300" />
              <span>
                Verifikasi berhasil! Sedang menyiapkan dan mengunduh file Excel VBA (<span className="font-mono">.xlsm</span>) Anda secara otomatis...
              </span>
            </div>
          )}

          {downloadError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{downloadError}</span>
            </div>
          )}

          {downloadSuccess && (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-100">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{downloadSuccess}</span>
            </div>
          )}

          {/* Bagian 1: Unduh Langsung File Excel VBA (.xlsm) */}
          {canDirectDownload && verifiedActiveData.moduleEntries.length > 0 && (
            <section className="rounded-xl border border-emerald-200 bg-[#F2F7F4] p-5 dark:border-emerald-800/80 dark:bg-[#031A12]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200/80 pb-3.5 dark:border-emerald-900/70">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <FileSpreadsheet className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                    <span>Unduh Langsung File Excel VBA (.xlsm)</span>
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-emerald-100/75">
                    File dibuat otomatis sesuai modul aktif lisensi Anda lengkap dengan sheet <strong>Panduan_Unblock</strong>. Kode lisensi tidak diisi otomatis — masukkan kode Anda secara manual di Excel.
                  </p>
                </div>

                {verifiedActiveData.moduleEntries.length > 1 && (
                  <button
                    type="button"
                    disabled={downloadingId !== null}
                    onClick={() => void handleDownloadCombinedXlsm()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                  >
                    {downloadingId === '__combined__' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Layers className="h-4 w-4" />
                    )}
                    <span>
                      {downloadingId === '__combined__'
                        ? 'Menyiapkan File...'
                        : 'Unduh Gabungan (.xlsm)'}
                    </span>
                  </button>
                )}
              </div>

              <div className="mt-4 divide-y divide-emerald-100 overflow-hidden rounded-xl border border-emerald-200 bg-white dark:divide-emerald-900/60 dark:border-emerald-800 dark:bg-[#062117]">
                {verifiedActiveData.moduleEntries.map((entry) => {
                  const subEntries = verifiedActiveData.allEntries.filter(
                    (e) => e.moduleCode === entry.moduleCode && e.level === 'subtopic'
                  );
                  const isBusy = downloadingId === entry.id;
                  return (
                    <div
                      key={entry.id}
                      className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {entry.moduleName}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-emerald-200/75">
                          {entry.groupName} · {entry.categoryName} · {subEntries.length} Sub Topik
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[10px] text-emerald-800 dark:text-emerald-300">
                          {entry.canonicalName}.xlsm
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={downloadingId !== null}
                        onClick={() => void handleDownloadModuleXlsm(entry, subEntries)}
                        className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#064E3B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                      >
                        {isBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Download className="h-4 w-4" />
                        )}
                        <span>{isBusy ? 'Menyiapkan...' : 'Unduh Excel (.xlsm)'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Bagian 2: Link Unduh dari Server Resmi */}
          {canDirectDownload && portalCfg.showArchiveLinks && (
            <section className="rounded-xl border border-emerald-200 bg-white p-5 dark:border-emerald-800/80 dark:bg-[#062117]">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Download className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                <span>
                  Link Unduh dari Server Resmi
                  {serverResmiDownloads.length > 0 ? ` (${serverResmiDownloads.length} file)` : ''}
                </span>
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-emerald-200/75">
                Tautan unduhan langsung yang tersimpan permanen di Server Resmi untuk modul aktif Anda.
              </p>
              {serverResmiDownloads.length > 0 ? (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {serverResmiDownloads.map((item, idx) => (
                    <div
                      key={`srv-${item.url}-${idx}`}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-200/80 bg-[#F2F7F4] p-4 dark:border-emerald-800 dark:bg-[#031A12]"
                    >
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                          Server Resmi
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
                        <span>Unduh dari Server Resmi</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:border-emerald-900/70 dark:bg-[#031A12] dark:text-emerald-200/75">
                  Tautan arsip Server Resmi belum terlampir untuk lisensi ini. Gunakan tombol{' '}
                  <strong>Unduh Excel (.xlsm)</strong> di atas untuk langsung mendapatkan file terbaru sesuai modul aktif Anda.
                </div>
              )}
            </section>
          )}

          {/* Bagian 3: Cadangan Google Drive (bila tersedia) */}
          {canDirectDownload && portalCfg.showArchiveLinks && googleDriveDownloads.length > 0 && (
            <section className="rounded-xl border border-emerald-200 bg-white p-5 dark:border-emerald-800/80 dark:bg-[#062117]">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Cadangan Google Drive ({googleDriveDownloads.length} file)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-emerald-200/75">
                Tautan cadangan tambahan dari Google Drive untuk lisensi Anda.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {googleDriveDownloads.map((item, idx) => (
                  <div
                    key={`drv-${item.url}-${idx}`}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-200/80 bg-[#F2F7F4] p-4 dark:border-emerald-800 dark:bg-[#031A12]"
                  >
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                        Google Drive
                      </p>
                      <p className="mt-1 break-all text-xs font-semibold text-slate-900 dark:text-white">
                        {item.filename}
                      </p>
                    </div>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-emerald-700 bg-white px-4 py-2 text-xs font-semibold text-[#064E3B] transition-colors hover:bg-emerald-50 dark:border-emerald-600 dark:bg-[#062117] dark:text-emerald-200 dark:hover:bg-emerald-900/50"
                    >
                      <Download className="h-4 w-4" />
                      <span>Unduh via Google Drive</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            </section>
          )}

          {canDirectDownload &&
            verifiedActiveData.moduleEntries.length === 0 &&
            (!portalCfg.showArchiveLinks || safeArchiveDownloads.length === 0) && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100">
                Lisensi terverifikasi, namun belum ada file modul aktif yang terhubung. Hubungi{' '}
                <strong>{adminEmail}</strong> dengan menyertakan kode lisensi{' '}
                <strong className="font-mono">{result.license.license_key}</strong>.
              </div>
            )}

          {/* Pengingat Unblock & Aktivasi Manual */}
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3.5 text-xs leading-relaxed text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-100">
            <strong>Langkah Membuka File Excel (.xlsm):</strong>{' '}
            (1) Klik kanan file yang sudah diunduh &rarr; pilih <strong>Properties</strong> &rarr; centang <strong>Unblock</strong> &rarr; klik <strong>OK</strong>.{' '}
            (2) Buka file di Microsoft Excel desktop dan klik <strong>Enable Content</strong>. Jika makro belum aktif, sheet <strong>Panduan_Unblock</strong> akan menuntun Anda.{' '}
            (3) Masukkan kode lisensi <strong className="font-mono">{result.license.license_key}</strong> secara manual pada sheet <strong>Gerbang_Akses</strong>.
          </div>
        </div>
      )}
    </div>
  );

  if (embedded) return body;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
      <div className="rounded-2xl border border-emerald-900/15 bg-white/95 p-6 shadow-2xl backdrop-blur-xl sm:p-8 dark:border-emerald-800/60 dark:bg-[#062117]/95">
        {body}
      </div>
    </div>
  );
};
