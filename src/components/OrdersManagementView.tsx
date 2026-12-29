import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  CloudUpload,
  Copy,
  Download,
  FileImage,
  KeyRound,
  Loader2,
  Mail,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Wallet,
  Wand2,
  X,
  XCircle,
} from 'lucide-react';
import { formatDateTimeIndo } from '../services/dateFormat';
import {
  formatOrderDurationLabel,
  type OrderStatus,
  type PurchaseOrder,
} from '../types/license';
import {
  buildPersonalizedOrderExcelAttachments,
  downloadCombinedLicenseWorkbookVbsBuilder,
  downloadCombinedLicenseWorkbookXlsm,
  getActiveEntriesForLicense,
  type LicenseWorkbookMeta,
} from '../data/catalogSheetGenerator';
import { MODULE_CATALOG_GROUPS, getModuleByCode, getModulePrefix } from '../data/productCatalog';
import { addYearsToToday, generateLicenseKey, getSavedSession, toWhatsappWaMeNumber } from '../services/licenseApi';
import {
  extractGoogleDriveFolderId,
  isDirectServerFileUrl,
  isGoogleDriveFileUrl,
  isGoogleDriveFolderUrl,
  parseFileUrlsText,
  uploadFileToGoogleDrive,
  uploadFileToHostinger,
} from '../services/moduleUploadService';
import { useSiteConfig } from '../services/siteConfig';

interface OrdersManagementViewProps {
  orders: PurchaseOrder[];
  gasUrl: string;
  loading: boolean;
  canConfirmOrder: boolean;
  canRejectOrder?: boolean;
  canDeleteOrder?: boolean;
  canResendEmail?: boolean;
  onRefresh: () => Promise<void>;
  onConfirmOrderPaymentOnly: (order: PurchaseOrder, catatanAdmin: string) => Promise<void>;
  onConfirmOrder: (
    order: PurchaseOrder,
    catatanAdmin: string,
    customLicenseKey?: string,
    fileModulUrl?: string,
    expiredDate?: string,
    attachExcelVba?: boolean,
    deliveryMode?: 'attach' | 'drive' | 'hostinger',
    deliveryModes?: ('attach' | 'drive' | 'hostinger')[],
    driveModulUrl?: string,
    hostingerModulUrl?: string,
    driveModulFiles?: { filename: string; url: string }[],
    hostingerModulFiles?: { filename: string; url: string }[]
  ) => Promise<void>;
  onRejectOrder: (order: PurchaseOrder, catatanAdmin: string) => Promise<void>;
  onCancelOrderConfirm?: (
    order: PurchaseOrder,
    catatanAdmin: string,
    revokeLicense: boolean,
    notifyBuyer: boolean
  ) => Promise<void>;
  onDeleteOrder: (orderId: string, order?: PurchaseOrder) => Promise<void>;
  onResendOrderEmail?: (order: PurchaseOrder) => Promise<void>;
  onOpenDatabaseSettings?: () => void;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function isSafeProofDataUrl(url?: string): boolean {
  if (!url) return false;
  return (
    url.startsWith('data:image/') ||
    url.startsWith('data:application/pdf') ||
    url.startsWith('https://')
  );
}

export const OrdersManagementView: React.FC<OrdersManagementViewProps> = ({
  orders,
  gasUrl,
  loading,
  canConfirmOrder,
  canRejectOrder = canConfirmOrder,
  canDeleteOrder = true,
  canResendEmail = canConfirmOrder,
  onRefresh,
  onConfirmOrderPaymentOnly,
  onConfirmOrder,
  onRejectOrder,
  onCancelOrderConfirm,
  onDeleteOrder,
  onResendOrderEmail,
  onOpenDatabaseSettings,
}) => {
  const siteConfig = useSiteConfig();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const submittingActionRef = React.useRef(false);
  const [actionOrder, setActionOrder] = useState<{
    order: PurchaseOrder;
    type: 'validate' | 'confirm' | 'reject' | 'cancel_confirm';
  } | null>(null);
  const [previewProofOrder, setPreviewProofOrder] = useState<PurchaseOrder | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [customLicenseKey, setCustomLicenseKey] = useState('');
  const [licenseYears, setLicenseYears] = useState(1);
  const [expiredDate, setExpiredDate] = useState('');
  const [fileModulUrl, setFileModulUrl] = useState('');
  const [driveModulUrl, setDriveModulUrl] = useState('');
  const [hostingerModulUrl, setHostingerModulUrl] = useState('');
  const [driveModulFiles, setDriveModulFiles] = useState<{ filename: string; url: string }[]>([]);
  const [hostingerModulFiles, setHostingerModulFiles] = useState<{ filename: string; url: string }[]>([]);
  const [sendAttach, setSendAttach] = useState(true);
  const [sendDrive, setSendDrive] = useState(false);
  const [sendHostinger, setSendHostinger] = useState(false);
  const [deliveryValidationError, setDeliveryValidationError] = useState('');
  const [issueImmediatelyOnValidate, setIssueImmediatelyOnValidate] = useState(true);
  const [revokeLicenseOnCancel, setRevokeLicenseOnCancel] = useState(false);
  const [notifyBuyerOnCancel, setNotifyBuyerOnCancel] = useState(true);
  const [downloadingXlsmOrderId, setDownloadingXlsmOrderId] = useState<string | null>(null);
  const [uploadingOrderTarget, setUploadingOrderTarget] = useState<'drive' | 'hostinger' | null>(null);
  const [uploadOrderCloudFeedback, setUploadOrderCloudFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const liveGroups = useMemo(
    () =>
      Array.isArray(siteConfig.catalogGroups) && siteConfig.catalogGroups.length > 0
        ? siteConfig.catalogGroups
        : MODULE_CATALOG_GROUPS,
    [siteConfig.catalogGroups]
  );

  const hasSendMailPermissionError = useMemo(
    () =>
      orders.some(
        (o) =>
          o.email_sent === false &&
          (String(o.email_error || '').includes('script.send_mail') ||
            String(o.email_error || '').includes('MailApp.sendEmail'))
      ),
    [orders]
  );

  const counts = useMemo(() => {
    return {
      all: orders.length,
      waitingConfirm: orders.filter((o) => o.status === 'Menunggu Konfirmasi Admin').length,
      valid: orders.filter((o) => o.status === 'Pembayaran Valid').length,
      waitingPay: orders.filter((o) => o.status === 'Menunggu Pembayaran').length,
      confirmed: orders.filter((o) => o.status === 'Dikonfirmasi').length,
      rejected: orders.filter((o) => o.status === 'Ditolak').length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((ord) => {
      if (statusFilter !== 'all' && ord.status !== statusFilter) return false;
      if (!q) return true;
      return (
        ord.order_id.toLowerCase().includes(q) ||
        ord.nama_pembeli.toLowerCase().includes(q) ||
        ord.email_pembeli.toLowerCase().includes(q) ||
        ord.no_whatsapp.toLowerCase().includes(q) ||
        ord.referensi_pembayaran.toLowerCase().includes(q) ||
        ord.license_key.toLowerCase().includes(q) ||
        (ord.kode_modul || '').toLowerCase().includes(q) ||
        (ord.nama_modul || '').toLowerCase().includes(q)
      );
    });
  }, [orders, searchQuery, statusFilter]);

  const handleCopyKey = async (key: string) => {
    await navigator.clipboard.writeText(key);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleDownloadOrderVbs = (ord: PurchaseOrder, overrideKey?: string, overrideExp?: string) => {
    const entries = getActiveEntriesForLicense(ord.kode_modul, ord.allowed_labs, liveGroups, {
      groupPrefixes: siteConfig.groupPrefixes || {},
      moduleSegmentPrefixes: siteConfig.moduleSegmentPrefixes || {},
      subTopicPrefixes: siteConfig.subTopicPrefixes || {},
      modulePrefixes: siteConfig.modulePrefixes || {},
    }).allEntries;
    if (entries.length === 0) return;
    const meta: LicenseWorkbookMeta = {
      licenseKey: '',
      clientName: '',
      expiredDate: '',
      adminPassword: siteConfig.excelAdminPassword,
    };
    downloadCombinedLicenseWorkbookVbsBuilder(entries, gasUrl, meta);
  };

  const handleDownloadOrderXlsm = async (
    ord: PurchaseOrder,
    _overrideKey?: string,
    _overrideExp?: string
  ) => {
    const entries = getActiveEntriesForLicense(ord.kode_modul, ord.allowed_labs, liveGroups, {
      groupPrefixes: siteConfig.groupPrefixes || {},
      moduleSegmentPrefixes: siteConfig.moduleSegmentPrefixes || {},
      subTopicPrefixes: siteConfig.subTopicPrefixes || {},
      modulePrefixes: siteConfig.modulePrefixes || {},
    }).allEntries;
    if (entries.length === 0) return;
    setDownloadingXlsmOrderId(ord.order_id);
    try {
      const meta: LicenseWorkbookMeta = {
        licenseKey: '',
        clientName: '',
        expiredDate: '',
        adminPassword: siteConfig.excelAdminPassword,
      };
      await downloadCombinedLicenseWorkbookXlsm(entries, gasUrl, meta);
    } finally {
      setDownloadingXlsmOrderId(null);
    }
  };

  const handleAutoUploadOrderFile = async (
    ord: PurchaseOrder,
    mode: 'drive' | 'hostinger',
    _overrideKey?: string,
    _overrideExp?: string
  ) => {
    setUploadingOrderTarget(mode);
    setUploadOrderCloudFeedback(null);
    try {
      const meta: LicenseWorkbookMeta = {
        licenseKey: '',
        clientName: '',
        expiredDate: '',
        adminPassword: siteConfig.excelAdminPassword,
      };
      const built = await buildPersonalizedOrderExcelAttachments(
        ord.kode_modul,
        ord.allowed_labs,
        liveGroups,
        gasUrl,
        meta
      );
      if (built.length === 0) {
        setUploadOrderCloudFeedback({ ok: false, text: 'Tidak ada modul Excel yang dapat dibuat untuk pesanan ini.' });
        return;
      }

      if (mode === 'drive') {
        if (!gasUrl || !/^https:\/\//i.test(gasUrl)) {
          setUploadOrderCloudFeedback({ ok: false, text: 'URL Google Apps Script belum terhubung di menu Database.' });
          return;
        }
        const session = getSavedSession();
        const configuredFolderId = extractGoogleDriveFolderId(siteConfig.defaultModuleFileBaseUrl);
        const uploadedFiles: { filename: string; url: string }[] = [];
        const failedNames: string[] = [];
        let lastErr = '';

        for (const file of built) {
          const res = await uploadFileToGoogleDrive(
            gasUrl,
            session?.username || '',
            file,
            configuredFolderId
          );
          const url = (res.directDownloadUrl || res.fileUrl || '').trim();
          if (res.success && isGoogleDriveFileUrl(url)) {
            uploadedFiles.push({
              filename: res.filename || file.filename,
              url,
            });
          } else {
            failedNames.push(file.filename);
            lastErr = res.message || 'Link file langsung Google Drive tidak diterima.';
          }
        }

        if (uploadedFiles.length > 0) {
          setDriveModulFiles(uploadedFiles);
          setDriveModulUrl(uploadedFiles.map((f) => f.url).join('\n'));
          setFileModulUrl(uploadedFiles[0].url);
          setSendDrive(true);
          setDeliveryValidationError('');
          setUploadOrderCloudFeedback({
            ok: failedNames.length === 0,
            text:
              failedNames.length === 0
                ? `${uploadedFiles.length} file berhasil diunggah ke Google Drive (${uploadedFiles.map((f) => f.filename).join(', ')}). Link langsung ke file otomatis terisi.`
                : `${uploadedFiles.length} file terunggah ke Google Drive, tetapi gagal untuk: ${failedNames.join(', ')} (${lastErr}).`,
          });
        } else {
          setUploadOrderCloudFeedback({
            ok: false,
            text: lastErr || 'Gagal upload ke Google Drive Admin.',
          });
        }
      } else {
        const endpoint = String(siteConfig.hostingerUploadEndpointUrl || '').trim();
        const secret = String(siteConfig.hostingerUploadSecret || '').trim();
        if (!endpoint || !secret) {
          setUploadOrderCloudFeedback({
            ok: false,
            text: 'Koneksi Server Resmi belum diatur. Buka Pengaturan Lanjutan > Metode & Link Pengiriman untuk mengatur endpoint upload.',
          });
          return;
        }
        const uploadedFiles: { filename: string; url: string }[] = [];
        const failedNames: string[] = [];
        let lastErr = '';

        for (const file of built) {
          const res = await uploadFileToHostinger(endpoint, secret, file);
          const url = String(res.url || '').trim();
          if (res.success && isDirectServerFileUrl(url)) {
            uploadedFiles.push({
              filename: res.filename || file.filename,
              url,
            });
          } else {
            failedNames.push(file.filename);
            lastErr = res.message || 'Link file langsung Server Resmi tidak valid.';
          }
        }

        if (uploadedFiles.length > 0) {
          setHostingerModulFiles(uploadedFiles);
          setHostingerModulUrl(uploadedFiles.map((f) => f.url).join('\n'));
          if (!driveModulUrl) setFileModulUrl(uploadedFiles[0].url);
          setSendHostinger(true);
          setDeliveryValidationError('');
          setUploadOrderCloudFeedback({
            ok: failedNames.length === 0,
            text:
              failedNames.length === 0
                ? `${uploadedFiles.length} file berhasil diunggah ke Server Resmi (${uploadedFiles.map((f) => f.filename).join(', ')}). Link langsung ke file otomatis terisi.`
                : `${uploadedFiles.length} file terunggah ke Server Resmi, tetapi gagal untuk: ${failedNames.join(', ')} (${lastErr}).`,
          });
        } else {
          setUploadOrderCloudFeedback({
            ok: false,
            text: lastErr || 'Gagal upload ke Server Resmi.',
          });
        }
      }
    } catch (err) {
      setUploadOrderCloudFeedback({
        ok: false,
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setUploadingOrderTarget(null);
    }
  };

  const handleOpenIssueLicenseModal = (ord: PurchaseOrder) => {
    const firstCode = (ord.kode_modul || 'AHA111').split(',')[0].trim();
    const prefix = getModulePrefix(firstCode, siteConfig.modulePrefixes);
    const daysNum = Number(ord.durasi_hari);
    const yrs =
      Number.isFinite(daysNum) && daysNum > 0
        ? Math.max(1, Math.min(20, Math.round(daysNum / 365) || 1))
        : 0;
    const isRenewal = (ord.order_type === 'renewal' || ord.order_type === 'add_slot') && Boolean(ord.target_license_key);
    setActionOrder({ order: ord, type: 'confirm' });
    setIssueImmediatelyOnValidate(true);
    setAdminNote(
      isRenewal
        ? `Pembayaran VALID. Perpanjangan masa aktif lisensi ${ord.target_license_key} berhasil diaktifkan.`
        : 'Pemesanan dan bukti pembayaran Anda telah dikonfirmasi VALID. Kode lisensi serta file Excel VBA (.xlsm) dikirim ke email Anda.'
    );
    setCustomLicenseKey(
      isRenewal
        ? String(ord.target_license_key || '').toUpperCase()
        : ord.license_key || generateLicenseKey(firstCode, prefix)
    );
    setLicenseYears(Math.max(1, yrs));
    setExpiredDate(yrs > 0 ? addYearsToToday(yrs) : '');
    const existingUrl = String(ord.file_modul_url || '').trim();
    const hasExistingDriveFile = isGoogleDriveFileUrl(existingUrl);
    const hasExistingServerFile = isDirectServerFileUrl(existingUrl);
    const configuredDefaults: ('attach' | 'drive' | 'hostinger')[] =
      Array.isArray(siteConfig.defaultExcelDeliveryModes) && siteConfig.defaultExcelDeliveryModes.length > 0
        ? siteConfig.defaultExcelDeliveryModes
        : [siteConfig.defaultExcelDeliveryMode || 'attach'];

    if (hasExistingDriveFile || hasExistingServerFile) {
      setSendAttach(configuredDefaults.includes('attach'));
      setSendDrive(hasExistingDriveFile || configuredDefaults.includes('drive'));
      setSendHostinger(hasExistingServerFile || configuredDefaults.includes('hostinger'));
    } else {
      setSendAttach(configuredDefaults.includes('attach'));
      setSendDrive(configuredDefaults.includes('drive'));
      setSendHostinger(configuredDefaults.includes('hostinger'));
    }
    setDriveModulUrl(hasExistingDriveFile ? existingUrl : '');
    setHostingerModulUrl(hasExistingServerFile ? existingUrl : '');
    setDriveModulFiles([]);
    setHostingerModulFiles([]);
    setFileModulUrl(hasExistingDriveFile || hasExistingServerFile ? existingUrl : '');
    setDeliveryValidationError('');
    setUploadOrderCloudFeedback(null);
  };

  const handleOpenCancelConfirmModal = (ord: PurchaseOrder) => {
    const isRenewalOrSlot = ord.order_type === 'renewal' || ord.order_type === 'add_slot';
    setActionOrder({ order: ord, type: 'cancel_confirm' });
    setRevokeLicenseOnCancel(ord.status === 'Dikonfirmasi' && Boolean(ord.license_key) && !isRenewalOrSlot);
    setNotifyBuyerOnCancel(true);
    setAdminNote('');
    setDeliveryValidationError('');
  };

  const handleExecuteAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionOrder || submittingActionRef.current) return;
    const isIssuingLicense =
      actionOrder.type === 'confirm' ||
      (actionOrder.type === 'validate' && issueImmediatelyOnValidate);

    const selectedModes: ('attach' | 'drive' | 'hostinger')[] = [];
    if (sendAttach) selectedModes.push('attach');
    if (sendDrive) selectedModes.push('drive');
    if (sendHostinger) selectedModes.push('hostinger');

    const rawDriveText = sendDrive ? driveModulUrl.trim() : '';
    const rawHostingerText = sendHostinger ? hostingerModulUrl.trim() : '';
    const driveLines = rawDriveText ? rawDriveText.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean) : [];
    const hostingerLines = rawHostingerText
      ? rawHostingerText.split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean)
      : [];

    if (isIssuingLicense) {
      if (selectedModes.length === 0) {
        setDeliveryValidationError('Pilih minimal 1 metode pengiriman file (Excel langsung, Google Drive, atau Server Resmi).');
        return;
      }
      if (sendDrive && driveLines.length > 0) {
        const parsedDrive = parseFileUrlsText(rawDriveText);
        if (parsedDrive.length !== driveLines.length) {
          setDeliveryValidationError('Setiap baris Link Google Drive harus diawali https:// atau biarkan kosong untuk upload otomatis.');
          return;
        }
        const invalidDrive = parsedDrive.find((u) => isGoogleDriveFolderUrl(u) || !isGoogleDriveFileUrl(u));
        if (invalidDrive) {
          setDeliveryValidationError(
            isGoogleDriveFolderUrl(invalidDrive)
              ? 'Link folder Google Drive ditolak! Pembeli hanya boleh menerima link file (.xlsm) yang dibeli. Kosongkan kolom agar sistem mengunggah file otomatis.'
              : 'Link Google Drive harus mengarah langsung ke file (/file/d/... atau /uc?id=...), bukan folder atau tautan umum.'
          );
          return;
        }
      }
      if (sendHostinger && hostingerLines.length > 0) {
        const parsedHostinger = parseFileUrlsText(rawHostingerText);
        if (parsedHostinger.length !== hostingerLines.length) {
          setDeliveryValidationError('Setiap baris Link Server Resmi harus diawali https:// atau biarkan kosong untuk upload otomatis.');
          return;
        }
        const invalidHostinger = parsedHostinger.find((u) => !isDirectServerFileUrl(u));
        if (invalidHostinger) {
          setDeliveryValidationError(
            'Link Server Resmi tidak boleh berupa folder! Gunakan link langsung ke file (.xlsm / .xlsx / .zip), atau kosongkan kolom agar sistem mengunggah file otomatis.'
          );
          return;
        }
      }
      setDeliveryValidationError('');
    }

    const cleanDriveUrl = sendDrive && driveLines.length > 0 ? parseFileUrlsText(rawDriveText).join('\n') : '';
    const cleanHostingerUrl =
      sendHostinger && hostingerLines.length > 0 ? parseFileUrlsText(rawHostingerText).join('\n') : '';
    const cleanDriveFiles =
      sendDrive && driveModulFiles.length > 0 && cleanDriveUrl
        ? driveModulFiles.filter((f) => isGoogleDriveFileUrl(f.url))
        : undefined;
    const cleanHostingerFiles =
      sendHostinger && hostingerModulFiles.length > 0 && cleanHostingerUrl
        ? hostingerModulFiles.filter((f) => isDirectServerFileUrl(f.url))
        : undefined;
    const firstValidDrive = cleanDriveUrl ? parseFileUrlsText(cleanDriveUrl)[0] : '';
    const firstValidHostinger = cleanHostingerUrl ? parseFileUrlsText(cleanHostingerUrl)[0] : '';
    const primaryUrl = firstValidDrive || firstValidHostinger || undefined;
    const primaryMode: 'attach' | 'drive' | 'hostinger' = sendAttach
      ? 'attach'
      : sendDrive
      ? 'drive'
      : 'hostinger';

    submittingActionRef.current = true;
    setBusyOrderId(actionOrder.order.order_id);
    try {
      if (actionOrder.type === 'validate') {
        if (issueImmediatelyOnValidate) {
          await onConfirmOrder(
            actionOrder.order,
            adminNote.trim(),
            customLicenseKey.trim().toUpperCase() || undefined,
            primaryUrl,
            expiredDate.trim() || undefined,
            sendAttach,
            primaryMode,
            selectedModes,
            cleanDriveUrl || undefined,
            cleanHostingerUrl || undefined,
            cleanDriveFiles,
            cleanHostingerFiles
          );
        } else {
          await onConfirmOrderPaymentOnly(actionOrder.order, adminNote.trim());
        }
      } else if (actionOrder.type === 'confirm') {
        await onConfirmOrder(
          actionOrder.order,
          adminNote.trim(),
          customLicenseKey.trim().toUpperCase() || undefined,
          primaryUrl,
          expiredDate.trim() || undefined,
          sendAttach,
          primaryMode,
          selectedModes,
          cleanDriveUrl || undefined,
          cleanHostingerUrl || undefined,
          cleanDriveFiles,
          cleanHostingerFiles
        );
      } else if (actionOrder.type === 'cancel_confirm') {
        if (onCancelOrderConfirm) {
          await onCancelOrderConfirm(
            actionOrder.order,
            adminNote.trim(),
            revokeLicenseOnCancel,
            notifyBuyerOnCancel
          );
        }
      } else {
        await onRejectOrder(actionOrder.order, adminNote.trim());
      }
      setActionOrder(null);
      setAdminNote('');
      setCustomLicenseKey('');
      setFileModulUrl('');
      setDriveModulFiles([]);
      setHostingerModulFiles([]);
    } finally {
      submittingActionRef.current = false;
      setBusyOrderId(null);
    }
  };

  const renderStatus = (status: OrderStatus) => {
    if (status === 'Dikonfirmasi') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>Dikonfirmasi</span>
        </span>
      );
    }
    if (status === 'Pembayaran Valid') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-300">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span>Pembayaran Valid</span>
        </span>
      );
    }
    if (status === 'Menunggu Konfirmasi Admin') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">
          <Clock className="h-3.5 w-3.5 shrink-0" />
          <span>Menunggu Konfirmasi Admin</span>
        </span>
      );
    }
    if (status === 'Ditolak') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-300">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>Ditolak</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
        <Wallet className="h-3.5 w-3.5 shrink-0" />
        <span>Menunggu Pembayaran</span>
      </span>
    );
  };

  const getOrderCardToneClass = (status: OrderStatus): string => {
    if (status === 'Dikonfirmasi') {
      return 'border-emerald-200 border-l-4 border-l-emerald-600 bg-emerald-50/90 dark:border-emerald-700/75 dark:border-l-emerald-400 dark:bg-[#062E22]/95';
    }
    if (status === 'Pembayaran Valid') {
      return 'border-teal-200 border-l-4 border-l-teal-600 bg-teal-50/90 dark:border-teal-700/75 dark:border-l-teal-400 dark:bg-[#072B33]/95';
    }
    if (status === 'Menunggu Konfirmasi Admin') {
      return 'border-amber-300 border-l-4 border-l-amber-500 bg-amber-50/90 dark:border-amber-700/75 dark:border-l-amber-400 dark:bg-[#2F2107]/95';
    }
    if (status === 'Ditolak') {
      return 'border-rose-200 border-l-4 border-l-rose-600 bg-rose-50/90 dark:border-rose-800/80 dark:border-l-rose-400 dark:bg-[#31101B]/95';
    }
    return 'border-slate-300 border-l-4 border-l-slate-400 bg-slate-50/95 dark:border-slate-600/80 dark:border-l-slate-400 dark:bg-[#17202E]/95';
  };

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white/95 p-5 backdrop-blur-md dark:border-emerald-900/60 dark:bg-[#062117]/95">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-emerald-900/60">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-900 text-white dark:bg-emerald-700">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Konfirmasi Pesanan &amp; Penerbitan Lisensi Excel VBA
              </h2>
              <p className="text-xs text-slate-500 dark:text-emerald-200/75">
                Klik <strong>Konfirmasi &amp; Terbitkan Lisensi</strong> untuk memvalidasi pembayaran sekaligus menerbitkan kode lisensi &amp; mengirim file Excel VBA (<strong>.xlsm</strong>) ke email pembeli.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void onRefresh()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Pesanan</span>
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari Order ID (ORD.AHA-...), nama pembeli, email, WhatsApp, atau kode lisensi..."
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-emerald-950/90">
            {(
              [
                { id: 'all', label: `Semua (${counts.all})` },
                {
                  id: 'Menunggu Konfirmasi Admin',
                  label: `Perlu Konfirmasi (${counts.waitingConfirm})`,
                },
                {
                  id: 'Pembayaran Valid',
                  label: `Valid (${counts.valid})`,
                },
                { id: 'Menunggu Pembayaran', label: `Belum Bayar (${counts.waitingPay})` },
                { id: 'Dikonfirmasi', label: `Selesai (${counts.confirmed})` },
                { id: 'Ditolak', label: `Ditolak (${counts.rejected})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-emerald-900 text-white shadow-xs dark:bg-emerald-700'
                    : 'text-slate-600 hover:text-slate-900 dark:text-emerald-200/80 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {hasSendMailPermissionError && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/95 p-4 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="font-bold">
                Izin Google Apps Script <span className="font-mono">script.send_mail</span> Belum Diotorisasi
              </p>
              <p className="leading-relaxed opacity-90">
                Buka Google Sheets &rarr; <span className="font-mono font-semibold">Extensions &gt; Apps Script</span>, jalankan fungsi{' '}
                <span className="font-mono font-semibold">otorisasiEmail</span> (klik <em>Review permissions &gt; Allow</em> + centang izin kirim email), pastikan{' '}
                <strong>Execute as: Me</strong> &amp; <strong>Who has access: Anyone</strong>, lalu klik{' '}
                <span className="font-mono font-semibold">Deploy &gt; Manage deployments &gt; Edit &gt; New version</span>.
              </p>
            </div>
            {onOpenDatabaseSettings && (
              <button
                type="button"
                onClick={onOpenDatabaseSettings}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-amber-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-900 dark:bg-amber-700 dark:hover:bg-amber-600 whitespace-nowrap"
              >
                <span>Buka Pengaturan Code.gs &amp; Uji Email</span>
              </button>
            )}
          </div>
        </div>
      )}

      {filteredOrders.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white/95 p-10 text-center text-sm text-slate-600 backdrop-blur-md dark:border-emerald-900/60 dark:bg-[#062117]/95 dark:text-emerald-200/80">
          Belum ada pesanan pembelian yang sesuai dengan filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((ord) => {
            const isBusy = busyOrderId === ord.order_id;
            const needsAdminAction =
              ord.status === 'Menunggu Konfirmasi Admin' ||
              ord.status === 'Menunggu Pembayaran' ||
              ord.status === 'Pembayaran Valid';

            return (
              <article
                key={ord.order_id}
                className={`rounded-xl border p-5 backdrop-blur-md transition-colors ${getOrderCardToneClass(ord.status)}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/10 pb-4 dark:border-white/10">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {ord.order_id}
                      </span>
                      <span aria-hidden="true">·</span>
                      {renderStatus(ord.status)}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-500 tabular-nums dark:text-slate-300">
                        Dibuat {formatDateTimeIndo(ord.waktu_dibuat)}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                      {ord.nama_pembeli}
                      {ord.instansi ? ` (${ord.instansi})` : ''}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-200/90">
                      {ord.email_pembeli} · WA:{' '}
                      {(() => {
                        const waPhone = toWhatsappWaMeNumber(ord.no_whatsapp);
                        if (!waPhone) {
                          return <span className="font-mono">{ord.no_whatsapp || '-'}</span>;
                        }
                        const waMsg = `Halo ${ord.nama_pembeli}, kami dari AHA MATH LAB terkait pesanan ${ord.order_id} (${ord.paket_nama}).`;
                        return (
                          <a
                            href={`https://wa.me/${waPhone}?text=${encodeURIComponent(waMsg)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`Chat WhatsApp (${waPhone})`}
                            className="font-mono font-semibold text-emerald-700 underline decoration-emerald-400/70 underline-offset-2 transition-colors hover:text-emerald-800 dark:text-emerald-300 dark:hover:text-emerald-200"
                          >
                            {ord.no_whatsapp}
                          </a>
                        );
                      })()}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-300">
                      {ord.order_type === 'renewal'
                        ? '[Perpanjang] '
                        : ord.order_type === 'add_slot'
                        ? '[+Slot Perangkat] '
                        : ''}
                      {ord.paket_nama} ({formatOrderDurationLabel(ord.durasi_hari)})
                    </p>
                    <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-emerald-900 dark:text-white">
                      {formatRupiah(ord.total_harga)}
                    </p>
                    {(ord.promo_code || (ord.discount_amount && ord.discount_amount > 0)) && (
                      <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        {ord.promo_code ? `Promo ${ord.promo_code}` : 'Diskon Bundel'} · Hemat{' '}
                        {formatRupiah(ord.discount_amount || 0)}
                      </p>
                    )}
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-300">
                      {ord.metode_pembayaran}
                      {ord.extra_slots && ord.extra_slots > 0
                        ? ` · +${ord.extra_slots} Slot Perangkat`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 text-xs sm:grid-cols-3">
                  <div>
                    <p className="font-semibold text-slate-500 dark:text-slate-300">
                      Modul &amp; Prefix Lisensi
                    </p>
                    {ord.kode_modul || ord.nama_modul ? (
                      <div className="mt-1 space-y-1 text-slate-800 dark:text-slate-100">
                        <p className="font-semibold leading-snug">
                          {ord.nama_modul || getModuleByCode(ord.kode_modul || '')?.name || '-'}
                        </p>
                        {ord.kode_modul && (
                          <p className="font-mono text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                            Prefix Admin: {getModulePrefix(ord.kode_modul.split(',')[0], siteConfig.modulePrefixes)}-XXXX-XXXX
                          </p>
                        )}
                      </div>
                    ) : null}
                    <p className="mt-1 font-mono text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                      LAB: {ord.allowed_labs.join(', ') || 'Semua'}
                    </p>
                  </div>

                  <div>
                    <p className="font-semibold text-slate-500 dark:text-slate-300">
                      Detail Pembayaran Pengguna
                    </p>
                    {ord.nama_pengirim || ord.referensi_pembayaran || ord.bukti_bayar ? (
                      <div className="mt-1 space-y-1 text-slate-800 dark:text-slate-100">
                        <p>
                          Pengirim: <strong>{ord.nama_pengirim || '-'}</strong>
                        </p>
                        <p className="font-mono">
                          Ref: <strong>{ord.referensi_pembayaran || '-'}</strong>
                        </p>
                        {ord.waktu_bayar && (
                          <p className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-300">
                            Dikirim: {formatDateTimeIndo(ord.waktu_bayar)}
                          </p>
                        )}
                        {isSafeProofDataUrl(ord.bukti_bayar) && (
                          <button
                            type="button"
                            onClick={() => setPreviewProofOrder(ord)}
                            className="mt-1.5 inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-white/20 dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
                          >
                            <FileImage className="h-3.5 w-3.5" />
                            <span>Lihat Bukti Bayar</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <p className="mt-1 text-slate-400 dark:text-slate-300/70">
                        Belum mengirim bukti pembayaran
                      </p>
                    )}
                  </div>

                  <div>
                    <p className="font-semibold text-slate-500 dark:text-slate-300">
                      Status Lisensi &amp; Verifikasi Admin
                    </p>
                    {ord.license_key ? (
                      <div className="mt-1 flex items-center gap-2">
                        <KeyRound className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
                        <code className="font-mono font-bold text-emerald-900 dark:text-white">
                          {ord.license_key}
                        </code>
                        <button
                          type="button"
                          onClick={() => void handleCopyKey(ord.license_key)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
                        >
                          {copiedKey === ord.license_key ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          <span>{copiedKey === ord.license_key ? 'Disalin' : 'Salin'}</span>
                        </button>
                      </div>
                    ) : (
                      <p className="mt-1 text-slate-600 dark:text-slate-200/85">
                        {ord.dikonfirmasi_oleh
                          ? `${ord.dikonfirmasi_oleh} · ${formatDateTimeIndo(ord.waktu_konfirmasi)}`
                          : 'Menunggu tindakan Admin'}
                      </p>
                    )}
                    {ord.catatan_admin && (
                      <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                        Catatan: {ord.catatan_admin}
                      </p>
                    )}
                    {ord.email_sent === true && (
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <Mail className="h-3 w-3 shrink-0" />
                        <span>Email terkirim ke pembeli</span>
                      </p>
                    )}
                    {ord.email_sent === false && (
                      <p className="mt-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                        Email belum terkirim{ord.email_error ? `: ${ord.email_error}` : ''}
                      </p>
                    )}
                  </div>
                </div>

                {ord.catatan_pembeli && (
                  <p className="mt-3 rounded-lg border border-black/10 bg-white/70 px-3 py-2 text-xs text-slate-700 dark:border-white/10 dark:bg-black/25 dark:text-slate-100">
                    <strong>Catatan Pembeli:</strong> {ord.catatan_pembeli}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-black/10 pt-3 dark:border-white/10">
                  {ord.status === 'Dikonfirmasi' && ord.license_key && (
                    <>
                      <button
                        type="button"
                        disabled={downloadingXlsmOrderId === ord.order_id}
                        onClick={() => void handleDownloadOrderXlsm(ord)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-50"
                      >
                        {downloadingXlsmOrderId === ord.order_id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Download className="h-4 w-4" />
                        )}
                        <span>
                          {downloadingXlsmOrderId === ord.order_id
                            ? 'Membuat .XLSM...'
                            : 'Download Excel (.xlsm)'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadOrderVbs(ord)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200"
                      >
                        <Wand2 className="h-4 w-4" />
                        <span>Generator Excel VBA</span>
                      </button>
                    </>
                  )}

                  {canResendEmail && onResendOrderEmail && ord.email_pembeli && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        setBusyOrderId(ord.order_id);
                        try {
                          await onResendOrderEmail(ord);
                        } finally {
                          setBusyOrderId(null);
                        }
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100 dark:hover:bg-emerald-900/50"
                    >
                      {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Mail className="h-3.5 w-3.5" />}
                      <span>Kirim Ulang Email</span>
                    </button>
                  )}

                  {canConfirmOrder &&
                    onCancelOrderConfirm &&
                    (ord.status === 'Dikonfirmasi' || ord.status === 'Pembayaran Valid') && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleOpenCancelConfirmModal(ord)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-400 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-700/80 dark:bg-amber-950/60 dark:text-amber-200 dark:hover:bg-amber-900/50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Batalkan Konfirmasi Pembayaran</span>
                      </button>
                    )}

                  {canConfirmOrder && needsAdminAction && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleOpenIssueLicenseModal(ord)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-900 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 dark:bg-emerald-700 dark:hover:bg-emerald-600"
                      >
                        <KeyRound className="h-4 w-4" />
                        <span>Konfirmasi &amp; Terbitkan Lisensi</span>
                      </button>

                      {canRejectOrder && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setActionOrder({ order: ord, type: 'reject' });
                            setAdminNote('');
                          }}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-200"
                        >
                          <XCircle className="h-4 w-4" />
                          <span>Tolak</span>
                        </button>
                      )}
                    </>
                  )}

                  {canDeleteOrder &&
                    (confirmDeleteId !== ord.order_id ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmDeleteId(ord.order_id)}
                      aria-label={`Hapus pesanan ${ord.order_id}`}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-emerald-900 dark:text-emerald-200 dark:hover:bg-emerald-950"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setBusyOrderId(ord.order_id);
                          try {
                            await onDeleteOrder(ord.order_id, ord);
                            setConfirmDeleteId(null);
                          } finally {
                            setBusyOrderId(null);
                          }
                        }}
                        className="min-h-[40px] rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                      >
                        Konfirmasi Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[40px] rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 dark:border-emerald-800 dark:text-emerald-200"
                      >
                        Batal
                      </button>
                      {ord.license_key && (
                        <span
                          className={`w-full text-[11px] font-medium ${
                            ord.order_type === 'renewal' || ord.order_type === 'add_slot'
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {ord.order_type === 'renewal' || ord.order_type === 'add_slot'
                            ? `Pesanan perpanjangan: lisensi ${ord.license_key} tetap aman.`
                            : `Ikut menghapus lisensi ${ord.license_key} beserta Log Lisensi & Log Aktivitas terkait.`}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {actionOrder && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-emerald-800 dark:bg-[#062117] dark:text-white">
            <div className="border-b border-slate-200 px-6 py-4 dark:border-emerald-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {actionOrder.type === 'validate'
                  ? 'Konfirmasi Pesanan & Validasi Pembayaran'
                  : actionOrder.type === 'confirm'
                  ? 'Konfirmasi Pesanan & Terbitkan Lisensi'
                  : actionOrder.type === 'cancel_confirm'
                  ? 'Batalkan Konfirmasi Pembayaran Pesanan'
                  : 'Tolak Pesanan Pembelian'}
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-emerald-200/80">
                Pesanan <strong className="font-mono">{actionOrder.order.order_id}</strong> atas nama{' '}
                <strong>{actionOrder.order.nama_pembeli}</strong> ({formatRupiah(actionOrder.order.total_harga)}).
              </p>
            </div>

            <form onSubmit={handleExecuteAction} className="flex-1 space-y-4 overflow-y-auto p-6">
              {actionOrder.type === 'validate' && (
                <div className="space-y-3">
                  <div className="rounded-lg border border-teal-200 bg-teal-50/80 p-3.5 text-xs text-teal-950 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-100">
                    {issueImmediatelyOnValidate ? (
                      <>
                        Pembayaran dinyatakan <strong>VALID</strong> sekaligus <strong>menerbitkan kode lisensi &amp; melampirkan file Excel VBA (.xlsm)</strong> langsung ke email <strong>{actionOrder.order.email_pembeli}</strong>.
                      </>
                    ) : (
                      <>
                        Status pesanan akan diubah menjadi <strong>Pembayaran Valid</strong> dan email pemberitahuan otomatis dikirim ke <strong>{actionOrder.order.email_pembeli}</strong> bahwa pesanan dan pembayarannya sudah valid.
                      </>
                    )}
                  </div>

                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50/80 p-3.5 text-xs dark:border-emerald-700 dark:bg-emerald-950/60">
                    <input
                      type="checkbox"
                      checked={issueImmediatelyOnValidate}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setIssueImmediatelyOnValidate(checked);
                        setAdminNote(
                          checked
                            ? 'Pemesanan dan bukti pembayaran Anda telah dikonfirmasi VALID. Kode lisensi serta file Excel VBA (.xlsm) langsung dikirim ke email Anda.'
                            : 'Pemesanan dan bukti pembayaran Anda telah diverifikasi dan dinyatakan VALID. Kode lisensi serta file Excel VBA segera diterbitkan ke email Anda.'
                        );
                      }}
                      className="mt-0.5 h-4 w-4 rounded border-emerald-400 text-emerald-800 focus:ring-emerald-700"
                    />
                    <span>
                      <strong className="block text-emerald-950 dark:text-emerald-100">
                        Langsung kirim lisensi &amp; file Excel VBA (.xlsm) ke pembeli
                      </strong>
                      <span className="text-[11px] text-emerald-800/85 dark:text-emerald-200/75">
                        File .xlsm yang sudah di-generate otomatis terlampir &amp; terkirim ke email pembeli saat konfirmasi diklik.
                      </span>
                    </span>
                  </label>

                  {issueImmediatelyOnValidate && (
                    <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/80 p-3 text-xs dark:border-emerald-800 dark:bg-[#031A12]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-700 dark:text-emerald-100">
                          Kode Lisensi Otomatis:
                        </span>
                        <span className="font-mono font-bold text-emerald-800 dark:text-emerald-300">
                          {customLicenseKey}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-600 dark:text-emerald-200/80">
                          Masa Berlaku:
                        </span>
                        <span className="font-mono font-semibold text-slate-800 dark:text-white">
                          {expiredDate || 'Selamanya'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {actionOrder.type === 'confirm' && (
                <>
                  <div className="space-y-1 rounded-lg border border-emerald-200 bg-emerald-50/80 p-3 text-xs text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100">
                    <p>
                      <strong>Modul:</strong>{' '}
                      {actionOrder.order.nama_modul ||
                        getModuleByCode(actionOrder.order.kode_modul || '')?.name ||
                        actionOrder.order.paket_nama}
                    </p>
                    <p className="text-[11px] text-emerald-800/85 dark:text-emerald-200/75">
                      Kode lisensi, masa berlaku, dan file Excel VBA dikirim otomatis ke{' '}
                      <strong>{actionOrder.order.email_pembeli}</strong> melalui {siteConfig.adminEmail}.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                      Kode Lisensi (Kustom / Auto Admin) *
                    </label>
                    <div className="mt-1.5 flex gap-2">
                      <input
                        type="text"
                        required
                        value={customLicenseKey}
                        onChange={(e) => setCustomLicenseKey(e.target.value.toUpperCase())}
                        placeholder="Ketik kode lisensi kustom..."
                        className="min-h-[42px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-bold tracking-wider text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const firstCode = (actionOrder.order.kode_modul || 'AHA111').split(',')[0].trim();
                          const prefix = getModulePrefix(firstCode, siteConfig.modulePrefixes);
                          setCustomLicenseKey(generateLicenseKey(firstCode, prefix));
                        }}
                        className="inline-flex min-h-[42px] items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-emerald-800 dark:bg-emerald-900 dark:text-emerald-100"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Acak</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                        Siklus Masa Berlaku (Tahun)
                      </label>
                      <span className="font-mono text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                        {expiredDate ? `Exp: ${expiredDate}` : 'Selamanya'}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white dark:border-emerald-800 dark:bg-emerald-950">
                        <button
                          type="button"
                          onClick={() => {
                            const next = Math.max(1, licenseYears - 1);
                            setLicenseYears(next);
                            setExpiredDate(addYearsToToday(next));
                          }}
                          className="inline-flex h-9 w-9 items-center justify-center text-slate-600 hover:bg-slate-100 dark:text-emerald-200 dark:hover:bg-emerald-900"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={licenseYears}
                          onChange={(e) => {
                            const next = Math.max(1, Math.min(20, Number(e.target.value) || 1));
                            setLicenseYears(next);
                            setExpiredDate(addYearsToToday(next));
                          }}
                          className="h-9 w-12 bg-transparent text-center font-mono text-xs font-bold text-slate-900 focus:outline-none dark:text-white"
                        />
                        <span className="pr-2 text-[11px] font-semibold text-slate-500">Tahun</span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = Math.min(20, licenseYears + 1);
                            setLicenseYears(next);
                            setExpiredDate(addYearsToToday(next));
                          }}
                          className="inline-flex h-9 w-9 items-center justify-center text-slate-600 hover:bg-slate-100 dark:text-emerald-200 dark:hover:bg-emerald-900"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <input
                        type="date"
                        value={expiredDate}
                        onChange={(e) => setExpiredDate(e.target.value)}
                        className="min-h-[38px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-800 dark:bg-emerald-950/60">
                    <div>
                      <p className="text-xs font-bold text-emerald-950 dark:text-emerald-100">
                        Pilih Metode Pengiriman File Excel (.xlsm) ke Email Pembeli
                      </p>
                      <p className="mt-0.5 text-[11px] text-emerald-900/75 dark:text-emerald-200/75">
                        Bisa memilih lebih dari 1 opsi sekaligus (mis. Google Drive + Server Resmi, atau semua).
                      </p>
                      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <label
                          className={`flex cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-[11px] font-semibold transition ${
                            sendAttach
                              ? 'border-emerald-700 bg-emerald-800 text-white shadow-sm'
                              : 'border-emerald-200 bg-white text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-200'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={sendAttach}
                            onChange={(e) => {
                              setSendAttach(e.target.checked);
                              setDeliveryValidationError('');
                            }}
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded accent-emerald-500"
                          />
                          <span>
                            <span className="block">File Excel Langsung</span>
                            <span className={`block text-[10px] font-normal ${sendAttach ? 'text-emerald-100' : 'text-slate-500 dark:text-emerald-300/70'}`}>
                              Lampiran .xlsm di email
                            </span>
                          </span>
                        </label>

                        <label
                          className={`flex cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-[11px] font-semibold transition ${
                            sendDrive
                              ? 'border-emerald-700 bg-emerald-800 text-white shadow-sm'
                              : 'border-emerald-200 bg-white text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-200'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={sendDrive}
                            onChange={(e) => {
                              setSendDrive(e.target.checked);
                              setDeliveryValidationError('');
                            }}
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded accent-emerald-500"
                          />
                          <span>
                            <span className="block">Google Drive Admin</span>
                            <span className={`block text-[10px] font-normal ${sendDrive ? 'text-emerald-100' : 'text-slate-500 dark:text-emerald-300/70'}`}>
                              Aman dari blokir Gmail
                            </span>
                          </span>
                        </label>

                        <label
                          className={`flex cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-[11px] font-semibold transition ${
                            sendHostinger
                              ? 'border-emerald-700 bg-emerald-800 text-white shadow-sm'
                              : 'border-emerald-200 bg-white text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-200'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={sendHostinger}
                            onChange={(e) => {
                              setSendHostinger(e.target.checked);
                              setDeliveryValidationError('');
                            }}
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded accent-emerald-500"
                          />
                          <span>
                            <span className="block">Server Resmi</span>
                            <span className={`block text-[10px] font-normal ${sendHostinger ? 'text-emerald-100' : 'text-slate-500 dark:text-emerald-300/70'}`}>
                              Server milik sendiri
                            </span>
                          </span>
                        </label>
                      </div>
                    </div>

                    {sendAttach && (
                      <p className="rounded-lg border border-emerald-200 bg-white/80 px-2.5 py-1.5 text-[11px] text-emerald-900 dark:border-emerald-800 dark:bg-[#062117] dark:text-emerald-200">
                        Workbook <code className="font-mono">.xlsm</code> otomatis dibuat &amp; dilampirkan langsung ke email pembeli.
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      {sendDrive && (
                        <button
                          type="button"
                          disabled={uploadingOrderTarget !== null}
                          onClick={() =>
                            void handleAutoUploadOrderFile(
                              actionOrder.order,
                              'drive',
                              customLicenseKey.trim().toUpperCase(),
                              expiredDate
                            )
                          }
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
                        >
                          {uploadingOrderTarget === 'drive' ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CloudUpload className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {uploadingOrderTarget === 'drive'
                              ? 'Mengunggah Drive...'
                              : 'Upload Otomatis ke Google Drive'}
                          </span>
                        </button>
                      )}
                      {sendHostinger && (
                        <button
                          type="button"
                          disabled={uploadingOrderTarget !== null}
                          onClick={() =>
                            void handleAutoUploadOrderFile(
                              actionOrder.order,
                              'hostinger',
                              customLicenseKey.trim().toUpperCase(),
                              expiredDate
                            )
                          }
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-600 disabled:opacity-50"
                        >
                          {uploadingOrderTarget === 'hostinger' ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CloudUpload className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {uploadingOrderTarget === 'hostinger'
                              ? 'Mengunggah ke Server...'
                              : 'Upload Otomatis ke Server Resmi'}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={downloadingXlsmOrderId === actionOrder.order.order_id}
                        onClick={() =>
                          void handleDownloadOrderXlsm(
                            actionOrder.order,
                            customLicenseKey.trim().toUpperCase(),
                            expiredDate
                          )
                        }
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#064E3B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-50"
                      >
                        {downloadingXlsmOrderId === actionOrder.order.order_id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {downloadingXlsmOrderId === actionOrder.order.order_id
                            ? 'Membuat...'
                            : 'Download Excel (.xlsm)'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleDownloadOrderVbs(
                            actionOrder.order,
                            customLicenseKey.trim().toUpperCase(),
                            expiredDate
                          )
                        }
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-[#062117] dark:text-emerald-200"
                      >
                        <Wand2 className="h-3.5 w-3.5" />
                        <span>Generator Excel VBA</span>
                      </button>
                    </div>

                    {uploadOrderCloudFeedback && (
                      <p
                        className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${
                          uploadOrderCloudFeedback.ok
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200'
                            : 'border-red-300 bg-red-50 text-red-900 dark:border-red-700 dark:bg-red-950/60 dark:text-red-200'
                        }`}
                      >
                        {uploadOrderCloudFeedback.text}
                      </p>
                    )}

                    {deliveryValidationError && (
                      <p className="rounded-lg border border-red-300 bg-red-50 px-2.5 py-1.5 text-[11px] font-semibold text-red-800 dark:border-red-700 dark:bg-red-950/60 dark:text-red-200">
                        {deliveryValidationError}
                      </p>
                    )}
                  </div>

                  {sendDrive && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                        Link File Google Drive (Opsional — Khusus File yang Dibeli)
                      </label>
                      <textarea
                        rows={2}
                        value={driveModulUrl}
                        onChange={(e) => {
                          setDriveModulUrl(e.target.value);
                          setDriveModulFiles([]);
                          setDeliveryValidationError('');
                        }}
                        placeholder="https://drive.google.com/uc?export=download&id=... (1 baris per file)"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                      />
                      <p className="mt-1 text-[11px] text-slate-500 dark:text-emerald-200/75">
                        Hanya link file <code className="font-mono">.xlsm</code> yang dikirim ke pembeli (link folder otomatis ditolak). Biarkan kosong agar sistem otomatis mengunggah semua file pesanan saat konfirmasi.
                      </p>
                    </div>
                  )}

                  {sendHostinger && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                        Link File Server Resmi (Opsional — Khusus File yang Dibeli)
                      </label>
                      <textarea
                        rows={2}
                        value={hostingerModulUrl}
                        onChange={(e) => {
                          setHostingerModulUrl(e.target.value);
                          setHostingerModulFiles([]);
                          setDeliveryValidationError('');
                        }}
                        placeholder="https://domainanda.com/modul/nama-file.xlsm (1 baris per file)"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                      />
                      <p className="mt-1 text-[11px] text-slate-500 dark:text-emerald-200/75">
                        Hanya link langsung ke file (<code className="font-mono">.xlsm/.xlsx/.zip</code>), bukan folder. Biarkan kosong agar sistem otomatis mengunggah semua file pesanan saat konfirmasi.
                      </p>
                    </div>
                  )}
                </>
              )}

              {actionOrder.type === 'reject' && (
                <div className="space-y-3 rounded-xl border border-rose-200 bg-rose-50/80 p-3.5 text-xs text-rose-950 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-100">
                  <div className="flex items-start gap-2">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-300" />
                    <p className="leading-relaxed">
                      Saat Anda menekan <strong>Tolak Pesanan</strong>, sistem akan otomatis mengirim email pemberitahuan beserta alasan penolakan di bawah ini ke <strong>{actionOrder.order.email_pembeli}</strong>.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'Dana belum masuk ke rekening tujuan.',
                      'Nominal transfer tidak sesuai dengan total tagihan.',
                      'Bukti pembayaran buram atau tidak dapat diverifikasi.',
                      'Pesanan duplikat / diganti dengan pesanan baru.',
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAdminNote(preset)}
                        className="rounded-md border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-medium text-rose-800 transition hover:bg-rose-100 dark:border-rose-700 dark:bg-[#2a0f17] dark:text-rose-200 dark:hover:bg-rose-900/50"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {actionOrder.type === 'cancel_confirm' && (() => {
                const hasProof = Boolean(
                  String(actionOrder.order.referensi_pembayaran || '').trim() ||
                  String(actionOrder.order.waktu_bayar || '').trim() ||
                  String(actionOrder.order.bukti_bayar || '').trim()
                );
                const nextStatusLabel = hasProof ? 'Menunggu Konfirmasi Admin' : 'Menunggu Pembayaran';
                const isRenewalOrSlot =
                  actionOrder.order.order_type === 'renewal' ||
                  actionOrder.order.order_type === 'add_slot';
                return (
                  <div className="space-y-3">
                    <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50/90 p-3.5 text-xs text-amber-950 dark:border-amber-700/80 dark:bg-amber-950/50 dark:text-amber-100">
                      <p className="leading-relaxed">
                        Konfirmasi pembayaran pesanan <strong>{actionOrder.order.order_id}</strong> akan dibatalkan dan statusnya dikembalikan menjadi <strong>{nextStatusLabel}</strong> agar dapat diverifikasi ulang.
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          'Perlu verifikasi ulang mutasi rekening.',
                          'Salah klik konfirmasi pada pesanan ini.',
                          'Bukti transfer / nominal perlu dicek kembali.',
                          'Pembeli meminta penyesuaian modul atau durasi.',
                        ].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setAdminNote(preset)}
                            className="rounded-md border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-medium text-amber-900 transition hover:bg-amber-100 dark:border-amber-700 dark:bg-[#2a1d06] dark:text-amber-200 dark:hover:bg-amber-900/50"
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    {actionOrder.order.status === 'Dikonfirmasi' && actionOrder.order.license_key && (
                      <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/80 p-3 text-xs dark:border-rose-800/80 dark:bg-rose-950/40">
                        <input
                          type="checkbox"
                          checked={revokeLicenseOnCancel}
                          onChange={(e) => setRevokeLicenseOnCancel(e.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded border-rose-400 text-rose-700 focus:ring-rose-600"
                        />
                        <span>
                          <strong className="block text-rose-950 dark:text-rose-100">
                            Cabut &amp; hapus lisensi yang sudah terbit ({actionOrder.order.license_key})
                          </strong>
                          <span className="text-[11px] text-rose-900/80 dark:text-rose-200/75">
                            {isRenewalOrSlot
                              ? 'Tidak disarankan dicentang untuk perpanjangan agar lisensi lama pembeli tidak terhapus.'
                              : 'Disarankan dicentang agar kode lisensi pesanan baru tidak aktif sebelum pembayaran terverifikasi ulang.'}
                          </span>
                        </span>
                      </label>
                    )}

                    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-emerald-800 dark:bg-[#031A12]">
                      <input
                        type="checkbox"
                        checked={notifyBuyerOnCancel}
                        onChange={(e) => setNotifyBuyerOnCancel(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-400 text-amber-700 focus:ring-amber-600"
                      />
                      <span>
                        <strong className="block text-slate-900 dark:text-white">
                          Kirim email pemberitahuan ke pembeli ({actionOrder.order.email_pembeli})
                        </strong>
                        <span className="text-[11px] text-slate-600 dark:text-emerald-200/75">
                          Pembeli akan menerima alasan pembatalan konfirmasi dan tautan cek status pesanan.
                        </span>
                      </span>
                    </label>
                  </div>
                );
              })()}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-emerald-100">
                  {actionOrder.type === 'reject'
                    ? 'Alasan Penolakan (Wajib Diisi — Akan Dikirim ke Email Pembeli)'
                    : actionOrder.type === 'cancel_confirm'
                    ? 'Alasan Pembatalan Konfirmasi (Wajib Diisi)'
                    : 'Catatan untuk Pembeli (Opsional)'}
                </label>
                <textarea
                  rows={3}
                  required={actionOrder.type === 'reject' || actionOrder.type === 'cancel_confirm'}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder={
                    actionOrder.type === 'reject'
                      ? 'Jelaskan alasan penolakan (mis. nominal transfer tidak sesuai)...'
                      : actionOrder.type === 'cancel_confirm'
                      ? 'Jelaskan alasan pembatalan konfirmasi pembayaran...'
                      : 'Pesan untuk pembeli yang ikut tampil di email...'
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none dark:border-emerald-800 dark:bg-emerald-950 dark:text-white"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setActionOrder(null)}
                  className="min-h-[44px] flex-1 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-emerald-800 dark:text-emerald-100 dark:hover:bg-emerald-900/50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busyOrderId !== null}
                  className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg text-sm font-semibold text-white disabled:opacity-60 ${
                    actionOrder.type === 'reject'
                      ? 'bg-rose-700 hover:bg-rose-800'
                      : actionOrder.type === 'cancel_confirm'
                      ? 'bg-amber-700 hover:bg-amber-800'
                      : actionOrder.type === 'validate'
                      ? 'bg-teal-700 hover:bg-teal-800'
                      : 'bg-emerald-900 hover:bg-emerald-800 dark:bg-emerald-700'
                  }`}
                >
                  {busyOrderId !== null && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>
                    {actionOrder.type === 'validate'
                      ? issueImmediatelyOnValidate
                        ? 'Konfirmasi & Kirim .XLSM'
                        : 'Kirim Konfirmasi Valid'
                      : actionOrder.type === 'confirm'
                      ? 'Konfirmasi & Terbitkan Lisensi'
                      : actionOrder.type === 'cancel_confirm'
                      ? 'Ya, Batalkan Konfirmasi'
                      : 'Tolak Pesanan'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewProofOrder && isSafeProofDataUrl(previewProofOrder.bukti_bayar) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          onClick={() => setPreviewProofOrder(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-emerald-800 dark:bg-[#062117]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-emerald-800">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                  Bukti Pembayaran — {previewProofOrder.order_id}
                </h3>
                <p className="truncate text-xs text-slate-500 dark:text-emerald-200/75">
                  {previewProofOrder.nama_pembeli} ·{' '}
                  {previewProofOrder.bukti_bayar_nama || 'Lampiran Bukti Transfer'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={previewProofOrder.bukti_bayar}
                  download={
                    previewProofOrder.bukti_bayar_nama ||
                    `bukti-bayar-${previewProofOrder.order_id}`
                  }
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-200"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Unduh</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewProofOrder(null)}
                  aria-label="Tutup pratinjau"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-slate-100 p-4 dark:bg-[#031A12]">
              {previewProofOrder.bukti_bayar?.startsWith('data:application/pdf') ? (
                <iframe
                  title={`Bukti Pembayaran ${previewProofOrder.order_id}`}
                  src={previewProofOrder.bukti_bayar}
                  className="h-[65vh] w-full rounded-lg border border-slate-200 bg-white"
                />
              ) : (
                <img
                  src={previewProofOrder.bukti_bayar}
                  alt={`Bukti Pembayaran ${previewProofOrder.order_id}`}
                  className="mx-auto max-h-[70vh] w-auto rounded-lg object-contain shadow-sm"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
